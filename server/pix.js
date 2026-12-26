require('dotenv').config();
const express = require('express');
const crypto = require('crypto');
const db = require('./db');
const router = express.Router();

const { MercadoPagoConfig, Payment } = require('mercadopago');

const mp = new MercadoPagoConfig({
  accessToken: process.env.MP_ACCESS_TOKEN
});

const payment = new Payment(mp);

const PLANS = {
  weekly:   { price: 30,  label: 'Spoofer Semanal' },
  monthly:  { price: 80,  label: 'Spoofer Mensal' },
  lifetime: { price: 250, label: 'Spoofer Vitalício' }
};

function generateKey() {
  return crypto.randomBytes(16).toString('hex').toUpperCase().match(/.{1,4}/g).join('-');
}

router.post('/pix/create', async (req, res) => {
  try {
    const { plan, contact } = req.body;
    if (!PLANS[plan]) return res.status(400).json({ error: 'Plano inválido' });

    const p = PLANS[plan];

    const result = await payment.create({
      body: {
        transaction_amount: p.price,
        description: p.label,
        payment_method_id: 'pix',
        payer: {
          email: contact && contact.includes('@') ? contact : 'cliente@fivemmarket.com',
          first_name: 'Cliente'
        },
        external_reference: `${plan}|${contact || ''}|${Date.now()}`
      }
    });

    const qr = result.point_of_interaction?.transaction_data;

    res.json({
      id: result.id,
      status: result.status,
      qr_code: qr?.qr_code,
      qr_code_base64: qr?.qr_code_base64,
      ticket_url: qr?.ticket_url
    });
  } catch (err) {
    console.error('Pix create error:', err);
    res.status(500).json({ error: err.message });
  }
});

router.post('/webhook/mercadopago', async (req, res) => {
  try {
    const { data } = req.body || {};
    if (!data?.id) return res.sendStatus(200);

    const paymentInfo = await payment.get({ id: data.id });

    if (paymentInfo.status === 'approved') {
      const ref = paymentInfo.external_reference || '';
      const [plan, contact] = ref.split('|');

      db.get(`SELECT key FROM payments WHERE mp_id = ?`, [String(paymentInfo.id)], (err, row) => {
        if (row) return;

        const key = generateKey();
        const durationDays = plan === 'weekly' ? 7 : (plan === 'monthly' ? 30 : null);
        const expiresAt = durationDays
          ? new Date(Date.now() + durationDays * 86400000).toISOString()
          : null;

        db.run(
          `INSERT INTO keys (key, type, duration_days, expires_at) VALUES (?, ?, ?, ?)`,
          [key, plan, durationDays, expiresAt]
        );

        db.run(
          `INSERT INTO payments (mp_id, plan, contact, key, created_at) VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)`,
          [String(paymentInfo.id), plan, contact, key]
        );
      });
    }

    res.sendStatus(200);
  } catch (err) {
    console.error('Webhook error:', err);
    res.sendStatus(200);
  }
});

router.get('/pix/status/:mpId', (req, res) => {
  const mpId = req.params.mpId;
  db.get(`SELECT key FROM payments WHERE mp_id = ?`, [mpId], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.json({ ready: false });
    res.json({ ready: true, key: row.key });
  });
});

router.get('/pix/status-by-plan/:plan', (req, res) => {
  const plan = req.params.plan;
  const since = new Date(Date.now() - 15 * 60 * 1000).toISOString();

  db.get(
    `SELECT key FROM payments WHERE plan = ? AND created_at >= ? ORDER BY id DESC LIMIT 1`,
    [plan, since],
    (err, row) => {
      if (err) return res.status(500).json({ error: err.message });
      if (!row) return res.json({ ready: false });
      res.json({ ready: true, key: row.key });
    }
  );
});

module.exports = router;