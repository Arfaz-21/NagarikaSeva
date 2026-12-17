const express = require('express')
const cors = require('cors')
const config = require('./config/env')
const { createVoiceRouter } = require('./routes/voiceRoutes')
const schemesRoutes = require('./routes/schemesRoutes')
const { certificateRoutes } = require('../certificates')
const { ScholarshipEngineAdapter } = require('./services/scholarships/scholarshipAdapter')
const { VoiceChatService } = require('./services/voice/voiceChatService')
const { matchSchemes } = require('./engine/matchSchemes')
const schemesData = require('./data/schemes.json')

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

  const scholarshipAdapter = options.scholarshipAdapter || new ScholarshipEngineAdapter()
  if (!options.scholarshipAdapter && typeof matchSchemes === 'function' && Array.isArray(schemesData)) {
    scholarshipAdapter.setEngine(async ({ studentProfile = {} } = {}) => {
      const profile = {
        state: 'KA',
        category: studentProfile.category ? studentProfile.category.toLowerCase() : undefined,
        annualIncome: studentProfile.annualIncome,
        isStudent: true,
      }
      const scored = matchSchemes(schemesData, profile)
      const eduMatches = scored
        .filter((s) => s.category === 'education' || /scholarship|vidyasiri|ssp|nsp|student/i.test(`${s.name_en} ${s.tags?.join(' ')}`))
        .slice(0, 4)
        .map((s) => ({
          id: s.id,
          name: s.name_en,
          provider: s.level === 'state' ? 'Government of Karnataka' : 'Government of India',
          eligible: s.status !== 'not_eligible',
          matchReasons: s.matched?.map((m) => m.criterion) || [],
          blockers: s.failed?.map((f) => f.criterion) || [],
          requiredDocuments: s.documents || ['Aadhaar Card', 'Income Certificate', 'Marks Card'],
          officialWebsite: s.officialUrl || 'https://ssp.postmatric.karnataka.gov.in',
          deadlineNote: 'Verify active academic-year deadline on the official portal.',
          isMockData: false,
          verificationStatus: 'schemes_dataset_80',
        }))

      const missingProfileFields = ['educationLevel', 'category', 'annualIncome', 'marksPercentage'].filter(
        (f) => studentProfile[f] === undefined
      )

      return {
        mode: 'connected_engine',
        isMockData: false,
        disclaimer: 'Matched using the integrated 80-scheme Karnataka/Central engine. Verify active deadlines on official portals.',
        missingProfileFields,
        matches: eduMatches,
      }
    })
  }

  const voiceOptions = {
    ...options,
    voiceChatService:
      options.voiceChatService ||
      new VoiceChatService({
        llmProvider: options.llmProvider,
        scholarshipAdapter,
      }),
  }

  app.use('/api/schemes', schemesRoutes)
  app.use('/api/voice', createVoiceRouter(voiceOptions))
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
