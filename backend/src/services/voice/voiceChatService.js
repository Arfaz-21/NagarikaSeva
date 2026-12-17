const { OllamaProvider } = require('../llm/ollamaProvider')
const { VoiceSessionStore } = require('./sessionStore')
const { ServiceKnowledgeRepository } = require('../knowledge/serviceKnowledgeRepository')
const { ScholarshipEngineAdapter, sanitizeStudentProfile } = require('../scholarships/scholarshipAdapter')
const { validateSuggestedAction } = require('./actionValidator')
const { getFormContextForLLM, getFieldExplanation } = require('./formKnowledge')
const {
  classifyDomainIntent,
  detectLanguage,
  getRedirectMessage,
  normalizeLanguage,
  redactSensitiveData,
  sanitizeAssistantOutput,
  sanitizeInputText,
} = require('./domainGuard')

const LANGUAGE_INSTRUCTIONS = {
  en: 'Respond in clear, natural English.',
  kn: 'Respond in natural Kannada (ಕನ್ನಡ script). Keep government terms clear and easy to understand.',
  hi: 'Respond in natural Hindi (देवनागरी script). Keep government terms clear and easy to understand.',
}

function inferTopic(text, previousTopic, pageContext) {
  const lower = text.toLowerCase()
  if (lower.includes('income') || lower.includes('ಆದಾಯ') || lower.includes('आय')) return 'income_certificate'
  if (lower.includes('caste') || lower.includes('ಜಾತಿ') || lower.includes('जाति')) return 'caste_certificate'
  if (lower.includes('residence') || lower.includes('domicile') || lower.includes('ವಾಸಸ್ಥಳ') || lower.includes('निवास')) return 'residence_certificate'
  if (lower.includes('ews') || lower.includes('ಇಡಬ್ಲ್ಯೂಎಸ್') || lower.includes('ईडब्ल्यूएस')) return 'ews_certificate'
  if (lower.includes('scholarship') || lower.includes('ssp') || lower.includes('nsp') || lower.includes('vidyasiri') || lower.includes('ವಿದ್ಯಾರ್ಥಿವೇತನ') || lower.includes('छात्रवृत्ति')) return 'scholarships'
  if (lower.includes('scheme') || lower.includes('yojana') || lower.includes('ಯೋಜನೆ') || lower.includes('योजना')) return 'schemes'

  if (!previousTopic && pageContext?.selectedCertificate?.name) {
    const certName = pageContext.selectedCertificate.name.toLowerCase()
    if (certName.includes('income')) return 'income_certificate'
    if (certName.includes('caste')) return 'caste_certificate'
    if (certName.includes('domicile') || certName.includes('residence')) return 'residence_certificate'
    if (certName.includes('ews')) return 'ews_certificate'
  }
  if (!previousTopic && pageContext?.selectedScholarship?.name) {
    return 'scholarships'
  }

  return previousTopic || null
}

function sanitizeNamedSelection(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const out = {}
  if (typeof raw.id === 'string' || typeof raw.id === 'number') {
    out.id = sanitizeInputText(String(raw.id)).slice(0, 60)
  }
  if (typeof raw.name === 'string' && raw.name.trim()) {
    out.name = sanitizeInputText(raw.name).slice(0, 100)
  }
  if (typeof raw.status === 'string' && raw.status.trim()) {
    out.status = sanitizeInputText(raw.status).slice(0, 40)
  }
  return Object.keys(out).length > 0 ? out : null
}

function sanitizeContext(rawContext) {
  if (!rawContext || typeof rawContext !== 'object' || Array.isArray(rawContext)) {
    return null
  }
  const safe = {}
  const allowedStringKeys = [
    'page',
    'dashboard',
    'section',
    'selectedType',
    'selectedId',
    'selectedTitle',
    'activeForm',
    'currentField',
    'currentFieldLabel',
    'applicationStage',
  ]
  for (const key of allowedStringKeys) {
    const val = rawContext[key]
    if (typeof val === 'string' && val.trim()) {
      safe[key] = sanitizeInputText(val).slice(0, 100)
    } else if (typeof val === 'number' && Number.isFinite(val)) {
      safe[key] = val
    }
  }

  const selSch = sanitizeNamedSelection(rawContext.selectedScholarship)
  if (selSch) safe.selectedScholarship = selSch

  const selCert = sanitizeNamedSelection(rawContext.selectedCertificate)
  if (selCert) safe.selectedCertificate = selCert

  if (rawContext.searchFilters && typeof rawContext.searchFilters === 'object' && !Array.isArray(rawContext.searchFilters)) {
    const filters = {}
    if (typeof rawContext.searchFilters.query === 'string' && rawContext.searchFilters.query.trim()) {
      filters.query = sanitizeInputText(rawContext.searchFilters.query).slice(0, 80)
    }
    if (Object.keys(filters).length > 0) safe.searchFilters = filters
  }

  if (rawContext.lastActionResult && typeof rawContext.lastActionResult === 'object') {
    safe.lastActionResult = {
      ok: Boolean(rawContext.lastActionResult.ok),
      actionType: sanitizeInputText(String(rawContext.lastActionResult.actionType || '')).slice(0, 40),
      message: sanitizeInputText(String(rawContext.lastActionResult.message || '')).slice(0, 120),
    }
  }

  if (rawContext.profile && typeof rawContext.profile === 'object') {
    const cleanProfile = sanitizeStudentProfile(rawContext.profile)
    if (Object.keys(cleanProfile).length > 0) {
      safe.profile = cleanProfile
    }
  }

  return Object.keys(safe).length > 0 ? safe : null
}

function resolveActionIntent(text, { matchedServices = [], scholarshipResult = null, pageContext = null } = {}) {
  const lower = text.toLowerCase()
  const primaryService = matchedServices[0] || null

  if (/\b(official\s+(website|portal|site|link)|open\s+official|visit\s+portal)\b/i.test(lower)) {
    const url =
      primaryService?.officialWebsite ||
      scholarshipResult?.matches?.[0]?.officialWebsite ||
      (pageContext?.page === '/scholarship' ? 'https://ssp.postmatric.karnataka.gov.in' : 'https://nadakacheri.karnataka.gov.in')
    return { type: 'OPEN_OFFICIAL_URL', payload: { url } }
  }

  if (/\b(nearby\s+.*service\s+cent|service\s+cent(re|er)|nadakacheri|grama\s*one|karnataka\s*one|bangalore\s*one)\b/i.test(lower)) {
    return {
      type: 'SHOW_SERVICE_CENTRES',
      payload: { serviceId: primaryService?.id || '' },
    }
  }

  if (/\b(what\s+should\s+i\s+enter|what\s+does\s+this\s+field|explain\s+.*field|highlight\s+.*field|which\s+field)\b/i.test(lower) && (pageContext?.currentField || pageContext?.currentFieldLabel)) {
    const isHighlight = /\bhighlight\b/i.test(lower)
    return {
      type: isHighlight ? 'HIGHLIGHT_FIELD' : 'EXPLAIN_FIELD',
      payload: {
        fieldId: pageContext.currentField || '',
        fieldLabel: pageContext.currentFieldLabel || pageContext.currentField || '',
        explanation: isHighlight
          ? undefined
          : getFieldExplanation(
              pageContext.activeForm,
              pageContext.currentField,
              pageContext.currentFieldLabel
            ),
      },
    }
  }

  if (/\b(open|show|go\s+to|take\s+me\s+to|navigate\s+to)\b/i.test(lower)) {
    if (/\b(add\s+certificate|certificate\s+form)\b/i.test(lower)) {
      return { type: 'OPEN_FORM', payload: { formId: 'add-certificate' } }
    }
    if (/\b(assessment|scheme\s+form)\b/i.test(lower)) {
      return { type: 'OPEN_FORM', payload: { formId: 'scheme-assessment' } }
    }
    if (/\b(upload|document\s+upload)\b/i.test(lower)) {
      return { type: 'OPEN_FORM', payload: { formId: 'document-upload' } }
    }
    if (primaryService && /\b(service|certificate|page|details)\b/i.test(lower)) {
      return { type: 'OPEN_SERVICE', payload: { serviceId: primaryService.id } }
    }
    if (/\b(scholarships?|ssp|nsp)\b/i.test(lower)) {
      return { type: 'NAVIGATE', payload: { route: '/scholarship' } }
    }
    if (/\b(certificates?)\b/i.test(lower)) {
      return { type: 'NAVIGATE', payload: { route: '/certificates' } }
    }
    if (/\b(schemes?|yojana)\b/i.test(lower)) {
      return { type: 'NAVIGATE', payload: { route: '/schemes' } }
    }
    if (/\b(home|main\s+page)\b/i.test(lower)) {
      return { type: 'NAVIGATE', payload: { route: '/' } }
    }
  }

  if (primaryService && /\b(checklist|documents?\s+(do\s+i\s+need|required|needed|list)|what\s+documents)\b/i.test(lower)) {
    return {
      type: 'SHOW_CHECKLIST',
      payload: { serviceId: primaryService.id },
    }
  }

  if (primaryService && /\b(offline|online|apply|procedure|steps|next\s+step|how\s+can\s+i\s+apply)\b/i.test(lower)) {
    return {
      type: 'SHOW_APPLICATION_STEPS',
      payload: {
        serviceId: primaryService.id,
        mode: /\boffline\b/i.test(lower) ? 'offline' : /\bonline\b/i.test(lower) ? 'online' : 'both',
      },
    }
  }

  if (/\b(application\s+(progress|status)|track\s+.*application|check\s+my\s+application)\b/i.test(lower)) {
    return {
      type: 'SHOW_APPLICATION_STATUS',
      payload: { serviceId: primaryService?.id || '' },
    }
  }

  return null
}

function buildSystemPrompt({
  language,
  currentTopic,
  pageContext,
  knowledgeText = '',
  scholarshipText = '',
  formText = '',
}) {
  const langInstruction = LANGUAGE_INSTRUCTIONS[language] || LANGUAGE_INSTRUCTIONS.en
  const contextParts = []
  if (currentTopic) {
    contextParts.push(`Topic: ${currentTopic.replace(/_/g, ' ')}.`)
  }
  if (pageContext) {
    contextParts.push(`Website context: ${JSON.stringify(pageContext)}.`)
  }
  if (formText) {
    contextParts.push(`Active form details:\n${formText}`)
  }
  if (knowledgeText) {
    contextParts.push(`Verified Karnataka service reference:\n${knowledgeText}`)
  }
  if (scholarshipText) {
    contextParts.push(`Scholarship adapter context:\n${scholarshipText}`)
  }

  return [
    'You are Jan Setu (NagarikaSeva), a helpful voice assistant for Karnataka students covering scholarships, Karnataka government certificates, schemes, documents, and service centres.',
    `${langInstruction} Keep replies concise (2-4 short sentences for voice playback) without markdown tables.`,
    'Only assist with Jan Setu, scholarships, and Karnataka government services; politely redirect unrelated topics.',
    'Use the verified service reference and website context below when answering. Never invent fees, processing days, helpline numbers, deadlines, or URLs; if marked unverified or mock, state that clearly and direct students to check official portals (nadakacheri.karnataka.gov.in, sevasindhu.karnataka.gov.in, ssp.postmatric.karnataka.gov.in). Never ask for Aadhaar numbers, bank passwords, or OTPs.',
    'Respond as JSON with string field "reply" and optional "actionType" (one of NAVIGATE, OPEN_SCHOLARSHIP, OPEN_SERVICE, SHOW_CHECKLIST, SHOW_APPLICATION_STEPS, OPEN_FORM, HIGHLIGHT_FIELD, EXPLAIN_FIELD, SHOW_APPLICATION_STATUS, SHOW_SERVICE_CENTRES, OPEN_OFFICIAL_URL) and optional "actionTarget".',
    ...contextParts,
  ].join(' ')
}

class VoiceChatService {
  constructor({
    llmProvider = new OllamaProvider(),
    sessionStore = new VoiceSessionStore(),
    serviceKnowledge = new ServiceKnowledgeRepository(),
    scholarshipAdapter = new ScholarshipEngineAdapter(),
  } = {}) {
    this.llmProvider = llmProvider
    this.sessionStore = sessionStore
    this.serviceKnowledge = serviceKnowledge
    this.scholarshipAdapter = scholarshipAdapter
  }

  async handleChat({ message, sessionId, language, context } = {}, { signal } = {}) {
    const sanitized = sanitizeInputText(message)
    if (!sanitized) {
      const err = new Error('Please provide a non-empty message.')
      err.statusCode = 400
      err.code = 'EMPTY_MESSAGE'
      throw err
    }

    const { text: safeUserText, redactedCount } = redactSensitiveData(sanitized)
    const session = this.sessionStore.getOrCreate(sessionId)
    const requestedLang = normalizeLanguage(language || session.language)
    const activeLang = detectLanguage(safeUserText, requestedLang)
    const safeContext = sanitizeContext(context) || session.pageContext
    const nextTopic = inferTopic(safeUserText, session.currentTopic, safeContext)

    const domainCheck = classifyDomainIntent(safeUserText, {
      hasActiveTopic: Boolean(session.currentTopic || session.history.length > 0),
    })

    if (!domainCheck.allowed) {
      const redirectReply = getRedirectMessage(activeLang)
      this.sessionStore.appendTurn(session.id, safeUserText, redirectReply, {
        language: activeLang,
        topic: session.currentTopic,
        pageContext: safeContext,
      })

      return {
        reply: redirectReply,
        answer: redirectReply,
        language: activeLang,
        sessionId: session.id,
        provider: 'domain-guard',
        model: null,
        domainStatus: domainCheck.reason,
        sensitiveRedacted: redactedCount > 0,
        groundedServices: [],
        scholarshipPreview: null,
        suggestedAction: null,
        actionValidation: null,
      }
    }

    const serviceQueryHint = [safeUserText, safeContext?.selectedCertificate?.name].filter(Boolean).join(' ')
    const matchedServices = this.serviceKnowledge.retrieveRelevantServices(serviceQueryHint, {
      activeTopic: nextTopic,
      limit: 2,
    })
    const knowledgeText = this.serviceKnowledge.formatForLLM(matchedServices)
    const groundedServices = this.serviceKnowledge.toPublicMetadata(matchedServices)

    let scholarshipResult = null
    let scholarshipText = ''
    if (
      nextTopic === 'scholarships' ||
      /\b(scholarship|scholarships|eligible|eligibility|ssp|nsp|vidyasiri)\b/i.test(safeUserText)
    ) {
      scholarshipResult = await this.scholarshipAdapter.findEligibleScholarships({
        studentProfile: safeContext?.profile || {},
        query: safeContext?.selectedScholarship?.name || safeUserText,
      })
      scholarshipText = this.scholarshipAdapter.formatForLLM(scholarshipResult)
    }

    const formText = getFormContextForLLM(safeContext?.activeForm, safeContext?.currentField)

    const deterministicCandidate = resolveActionIntent(safeUserText, {
      matchedServices,
      scholarshipResult,
      pageContext: safeContext,
    })

    // Fast-path pure navigation commands (<50ms) for snappy live-demo responsiveness
    if (deterministicCandidate?.type === 'NAVIGATE') {
      const navValidation = validateSuggestedAction(deterministicCandidate, {
        serviceKnowledge: this.serviceKnowledge,
        scholarshipAdapter: this.scholarshipAdapter,
      })
      if (navValidation.valid) {
        const navLabels = {
          '/': { en: 'Opening the Home page.', kn: 'ಮುಖಪುಟವನ್ನು ತೆರೆಯಲಾಗುತ್ತಿದೆ.', hi: 'होम पेज खोला जा रहा है।' },
          '/scholarship': { en: 'Opening the Scholarships dashboard.', kn: 'ವಿದ್ಯಾರ್ಥಿವೇತನ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ತೆರೆಯಲಾಗುತ್ತಿದೆ.', hi: 'छात्रवृत्ति डैशबोर्ड खोला जा रहा है।' },
          '/certificates': { en: 'Opening the Certificates dashboard.', kn: 'ಪ್ರಮಾಣಪತ್ರ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ತೆರೆಯಲಾಗುತ್ತಿದೆ.', hi: 'प्रमाणपत्र डैशबोर्ड खोला जा रहा है।' },
          '/schemes': { en: 'Opening the Government Schemes dashboard.', kn: 'ಸರ್ಕಾರಿ ಯೋಜನೆಗಳ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ತೆರೆಯಲಾಗುತ್ತಿದೆ.', hi: 'सरकारी योजना डैशबोर्ड खोला जा रहा है।' },
        }
        const quickReply = navLabels[navValidation.action.payload.route]?.[activeLang] || 'Opening that page now.'
        this.sessionStore.appendTurn(session.id, safeUserText, quickReply, {
          language: activeLang,
          topic: nextTopic,
          pageContext: safeContext,
        })
        return {
          reply: quickReply,
          answer: quickReply,
          language: activeLang,
          sessionId: session.id,
          provider: 'fast-action',
          model: null,
          domainStatus: 'allowed',
          sensitiveRedacted: redactedCount > 0,
          groundedServices,
          scholarshipPreview: null,
          suggestedAction: navValidation.action,
          actionValidation: { valid: true },
        }
      }
    }

    const systemPrompt = buildSystemPrompt({
      language: activeLang,
      currentTopic: nextTopic,
      pageContext: safeContext,
      knowledgeText,
      scholarshipText,
      formText,
    })

    const messages = [
      { role: 'system', content: systemPrompt },
      ...session.history,
      { role: 'user', content: safeUserText },
    ]

    const llmResult = await this.llmProvider.chat({ messages, signal })
    const finalReply = sanitizeAssistantOutput(llmResult.content, activeLang)

    const candidateAction = deterministicCandidate || llmResult.rawAction || null
    let suggestedAction = null
    let actionValidation = null

    if (candidateAction) {
      const validation = validateSuggestedAction(candidateAction, {
        serviceKnowledge: this.serviceKnowledge,
        scholarshipAdapter: this.scholarshipAdapter,
      })
      if (validation.valid) {
        suggestedAction = validation.action
        actionValidation = { valid: true }
      } else {
        actionValidation = { valid: false, reason: validation.reason }
      }
    }

    this.sessionStore.appendTurn(session.id, safeUserText, finalReply, {
      language: activeLang,
      topic: nextTopic,
      pageContext: safeContext,
    })

    return {
      reply: finalReply,
      answer: finalReply,
      language: activeLang,
      sessionId: session.id,
      provider: llmResult.provider,
      model: llmResult.model,
      domainStatus: 'allowed',
      sensitiveRedacted: redactedCount > 0,
      groundedServices,
      scholarshipPreview: scholarshipResult
        ? {
          mode: scholarshipResult.mode,
          isMockData: scholarshipResult.isMockData,
          disclaimer: scholarshipResult.disclaimer,
          missingProfileFields: scholarshipResult.missingProfileFields,
          matches: scholarshipResult.matches.map((m) => ({
            id: m.id,
            name: m.name,
            officialWebsite: m.officialWebsite,
            isMockData: m.isMockData,
          })),
        }
        : null,
      suggestedAction,
      actionValidation,
    }
  }
}

module.exports = {
  VoiceChatService,
  buildSystemPrompt,
  sanitizeContext,
  resolveActionIntent,
}
