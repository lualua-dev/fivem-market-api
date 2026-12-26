require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const authRoutes = require('./auth');
const pixRoutes = require('./pix');

const app = express();
app.use(cors());
app.use(express.json());

app.use('/api', authRoutes);
app.use('/api', pixRoutes);

app.use(express.static(path.join(__dirname, '..', 'public')));
app.use('/modules', express.static(path.join(__dirname, '..', 'modules')));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});