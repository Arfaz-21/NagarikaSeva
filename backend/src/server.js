/**
 * Express Server for NagarikaSeva Backend (Schemes)
 */

const express = require('express')
const cors = require('cors')
const dotenv = require('dotenv')
const schemesRoutes = require('./routes/schemesRoutes')

dotenv.config()

const app = express()
const PORT = process.env.PORT || 5000

app.use(cors())
app.use(express.json())

// API Routes
app.use('/api/schemes', schemesRoutes)

app.get('/', (req, res) => {
  res.json({ message: 'NagarikaSeva Backend API is running successfully' })
})

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`)
})

module.exports = app
