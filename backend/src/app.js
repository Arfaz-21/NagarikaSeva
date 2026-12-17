const express = require('express')
const cors = require('cors')
const config = require('./config/env')
const { createVoiceRouter } = require('./routes/voiceRoutes')
const schemesRoutes = require('./routes/schemesRoutes')
const { certificateRoutes } = require('../certificates')

function createApp(options = {}) {
  const app = express()

  const allowedOrigins = new Set([
    config.frontendOrigin,
    'http://localhost:5173',
    'http://127.0.0.1:5173',
  ])

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.has(origin)) {
          return callback(null, true)
        }
        return callback(new Error('Origin not allowed by CORS'))
      },
      methods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    })
  )

  app.use(express.json({ limit: '64kb' }))

  app.get('/api/health', (_req, res) => {
    res.status(200).json({
      status: 'ok',
      service: 'jan-setu-backend',
      llmProvider: config.llmProvider,
      llmModel: config.ollamaModel,
    })
  })

  app.use('/api/schemes', schemesRoutes)
  app.use('/api/voice', createVoiceRouter(options))
  app.use('/api', certificateRoutes)

  app.use((err, _req, res, _next) => {
    if (err?.type === 'entity.parse.failed') {
      return res.status(400).json({
        error: 'Invalid JSON request body.',
        code: 'INVALID_JSON',
        retryable: false,
      })
    }
    return res.status(500).json({
      error: 'Internal server error.',
      code: 'INTERNAL_ERROR',
      retryable: true,
    })
  })

  return app
}

module.exports = {
  createApp,
}
