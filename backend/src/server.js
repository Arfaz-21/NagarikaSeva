require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { certificateRoutes } = require('../certificates');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'citizen-services-backend' });
});

// Mount certificates module routes
app.use('/api', certificateRoutes);

app.listen(PORT, () => {
  console.log(`Backend server running on http://localhost:${PORT}`);
});
