const express = require('express');
const crypto = require('crypto');
const db = require('./db');
const router = express.Router();

function generateKey() {
  return crypto.randomBytes(16).toString('hex').toUpperCase().match(/.{1,4}/g).join('-');
}

router.post('/keys/generate', (req, res) => {
  const { type, duration_days } = req.body;
  const key = generateKey();

  let expiresAt = null;
  if (type !== 'lifetime') {
    const days = duration_days || (type === 'weekly' ? 7 : 30);
    expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
  }

  db.run(
    `INSERT INTO keys (key, type, duration_days, expires_at) VALUES (?, ?, ?, ?)`,
    [key, type, duration_days || null, expiresAt],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ key, type, expires_at: expiresAt });
    }
  );
});

router.post('/keys/validate', (req, res) => {
  const { key, hwid } = req.body;

  db.get(`SELECT * FROM keys WHERE key = ?`, [key], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.status(404).json({ error: 'Key not found' });
    if (!row.active) return res.status(403).json({ error: 'Key revoked' });

    if (row.expires_at && new Date(row.expires_at) < new Date()) {
      return res.status(403).json({ error: 'Key expired' });
    }

    if (!row.hwid) {
      db.run(`UPDATE keys SET hwid = ? WHERE id = ?`, [hwid, row.id]);
      return res.json({ valid: true, locked: true });
    }

    if (row.hwid !== hwid) {
      return res.status(403).json({ error: 'HWID mismatch' });
    }

    res.json({ valid: true });
  });
});

router.get('/keys/list', (req, res) => {
  db.all(`SELECT * FROM keys ORDER BY id DESC`, [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});
router.post('/keys/revoke', (req, res) => {
  const { id } = req.body;
  db.run(`UPDATE keys SET active = 0 WHERE id = ?`, [id], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ revoked: true });
  });
});
module.exports = router;