const express = require('express');
const cors = require('cors');
const path = require('path');
const authRoutes = require('./auth');

const app = express();
app.use(cors());
app.use(express.json());

app.use('/api', authRoutes);
app.use(express.static(path.join(__dirname, '..', 'public')));
app.use('/modules', express.static(path.join(__dirname, '..', 'modules')));

app.get('/', (req, res) => {
  res.json({ status: 'ok', message: 'fivem-market API' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});