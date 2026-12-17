require('dotenv').config()
const express = require('express')
const cors = require('cors')
const schemesRoutes = require('./routes/schemesRoutes')
const { certificateRoutes } = require('../certificates')

const app = express()
const PORT = process.env.PORT || 3000

app.use(cors())
app.use(express.json())

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'citizen-services-backend' })
})

// API Routes
app.use('/api/schemes', schemesRoutes)
app.use('/api', certificateRoutes)

app.get('/', (req, res) => {
  res.json({ message: 'NagarikaSeva Backend API is running successfully' })
})

app.listen(PORT, () => {
  console.log(`Backend server running on http://localhost:${PORT}`)
})

module.exports = app
