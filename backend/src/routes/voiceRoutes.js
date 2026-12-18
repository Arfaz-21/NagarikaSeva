const express = require('express')
const { createRateLimiter } = require('../middleware/rateLimiter')
const { LLMProviderError, OllamaProvider } = require('../services/llm/ollamaProvider')
const { VoiceChatService } = require('../services/voice/voiceChatService')
const {
  evaluateDocumentChecklist,
  getApplicationTrackerSummary,
  findServiceCentres,
} = require('../services/voice/featureAdapters')
const { buildConsentAutofillPreview } = require('../services/voice/formKnowledge')

function createVoiceRouter({
  llmProvider = new OllamaProvider(),
  voiceChatService,
} = {}) {
  const router = express.Router()
  const chatService = voiceChatService || new VoiceChatService({ llmProvider })
  const limiter = createRateLimiter()

  router.post('/speak', createRateLimiter(), async (req, res) => {
    const { text, language } = req.body || {}
    if (!['kn', 'hi'].includes(language) || typeof text !== 'string' ||
        !text.trim() || text.length > 2000 || text.includes('\0')) {
      return res.status(400).json({ error: 'Expected Kannada or Hindi text (1–2000 characters).' })
    }
    try {
      // Run locally in an isolated WASM filesystem. Never send speech to a cloud service.
      const { default: synthesize } = await import('espeak-ng')
      const engine = await synthesize({
        arguments: ['-w', 'voice.wav', '-s', '145', '-v', language, '--', text],
      })
      const wav = engine.FS.readFile('voice.wav')
      if (wav.length <= 44) throw new Error('Empty audio')
      return res.set('Cache-Control', 'no-store').type('audio/wav').send(Buffer.from(wav))
    } catch {
      return res.status(503).json({ error: 'Local speech synthesis unavailable.' })
    }
  })

  router.get('/health', async (_req, res) => {
    const health = await llmProvider.checkHealth()
    return res.status(health.ok ? 200 : 503).json(health)
  })

  router.post('/chat', limiter, async (req, res) => {
    const controller = new AbortController()
    let clientClosed = false

    res.on('close', () => {
      if (!res.writableEnded) {
        clientClosed = true
        controller.abort()
      }
    })

    try {
      const { message, question, sessionId, language, context } = req.body || {}
      const userMessage = typeof message === 'string' ? message : question

      const result = await chatService.handleChat(
        {
          message: userMessage,
          sessionId,
          language,
          context,
        },
        { signal: controller.signal }
      )

      return res.status(200).json(result)
    } catch (err) {
      if (clientClosed || err?.code === 'REQUEST_ABORTED') {
        if (!res.headersSent) {
          return res.status(499).json({
            error: 'Request cancelled.',
            code: 'REQUEST_ABORTED',
            retryable: true,
          })
        }
        return undefined
      }

      if (err instanceof LLMProviderError) {
        return res.status(err.statusCode).json({
          error: err.userMessage,
          code: err.code,
          retryable: err.retryable,
        })
      }

      if (err?.statusCode === 400) {
        return res.status(400).json({
          error: err.message,
          code: err.code || 'BAD_REQUEST',
          retryable: false,
        })
      }

      return res.status(500).json({
        error: 'Unable to process your voice request right now. Please try again.',
        code: 'VOICE_CHAT_ERROR',
        retryable: true,
      })
    }
  })

  router.delete('/session/:sessionId', (req, res) => {
    const deleted = chatService.sessionStore.delete(req.params.sessionId)
    return res.status(200).json({ cleared: deleted })
  })

  router.get('/knowledge/services', (_req, res) => {
    return res.status(200).json({
      services: chatService.serviceKnowledge.listServices(),
    })
  })

  router.get('/knowledge/services/:id', (req, res) => {
    const service = chatService.serviceKnowledge.getServiceById(req.params.id)
    if (!service) {
      return res.status(404).json({
        error: 'Government service record not found.',
        code: 'SERVICE_NOT_FOUND',
      })
    }
    return res.status(200).json({ service })
  })

  router.get('/knowledge/scholarships', (_req, res) => {
    return res.status(200).json({
      mode: chatService.scholarshipAdapter.getMode(),
      isMockData: chatService.scholarshipAdapter.getMode() === 'mock_development',
      scholarships: chatService.scholarshipAdapter.listScholarships(),
    })
  })

  router.post('/checklist', (req, res) => {
    const { serviceId, uploadedDocuments } = req.body || {}
    const service = chatService.serviceKnowledge.getServiceById(serviceId)
    if (!service) {
      return res.status(404).json({ error: 'Service not found.', code: 'SERVICE_NOT_FOUND' })
    }
    const items = evaluateDocumentChecklist(service.requiredDocuments, uploadedDocuments)
    return res.status(200).json({
      serviceId: service.id,
      serviceName: service.serviceName,
      items,
    })
  })

  router.post('/applications', (req, res) => {
    const { records } = req.body || {}
    return res.status(200).json(getApplicationTrackerSummary(records))
  })

  router.post('/centres', (req, res) => {
    const { serviceId, district, taluk, hasCoordinates } = req.body || {}
    return res.status(200).json(findServiceCentres({ serviceId, district, taluk, hasCoordinates }))
  })

  router.post('/autofill-preview', (req, res) => {
    const { formId, profile } = req.body || {}
    return res.status(200).json(buildConsentAutofillPreview(formId, profile))
  })

  return router
}

module.exports = {
  createVoiceRouter,
}
