const { OllamaProvider } = require('../llm/ollamaProvider')
const { VoiceSessionStore } = require('./sessionStore')
const { ServiceKnowledgeRepository } = require('../knowledge/serviceKnowledgeRepository')
const { ScholarshipEngineAdapter, sanitizeStudentProfile } = require('../scholarships/scholarshipAdapter')
const { validateSuggestedAction } = require('./actionValidator')
const { getFormContextForLLM, getFieldExplanation, buildConsentAutofillPreview, extractFormFieldsFromText } = require('./formKnowledge')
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
  en: 'Respond strictly in clear, natural English.',
  kn: 'Respond strictly in natural Kannada (ಕನ್ನಡ script ONLY — do not reply in English). Keep government terms clear.',
  hi: 'Respond strictly in natural Hindi (देवनागरी script ONLY — do not reply in English). Keep government terms clear.',
}

function buildServiceGuidanceTables(service) {
  if (!service) return null
  const toRows = (steps = []) =>
    steps.map((detail, idx) => {
      const colonIdx = detail.indexOf(':')
      const shortTitle =
        colonIdx > 0 && colonIdx < 45
          ? detail.slice(0, colonIdx).trim()
          : detail.split(/[.,]/)[0].trim().slice(0, 42)
      return {
        step: idx + 1,
        action: shortTitle || `Step ${idx + 1}`,
        details: detail,
      }
    })

  return {
    id: service.id,
    serviceName: service.serviceName,
    responsibleDepartment: service.responsibleDepartment,
    officialWebsite: service.officialWebsite,
    alternatePortal: service.alternatePortal,
    requiredDocuments: service.requiredDocuments || [],
    onlineSteps: toRows(service.onlineProcedure || []),
    offlineSteps: toRows(service.offlineProcedure || []),
    feesNote: service.applicableFees?.summary || 'Verify current fee on the official portal.',
    processingNote: service.processingTime?.summary || 'Verify current processing time on the official portal.',
  }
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

  const hasPortalOpenVerb =
    /\b(open|visit|launch|go\s+to|show|kholo|dikhao)\b/i.test(lower) ||
    /(खोलो|दिखाओ|ತೆರೆಯಿರಿ|ತೋರಿಸಿ)/.test(text)

  if (
    hasPortalOpenVerb &&
    (/\b(seva\s*sindhu|sevasindhu)\b/i.test(lower) || /(सेवा\s*सिंधु|ಸೇವಾ\s*ಸಿಂಧು)/.test(text))
  ) {
    return {
      type: 'OPEN_OFFICIAL_URL',
      label: 'Open Seva Sindhu',
      payload: { url: 'https://sevasindhu.karnataka.gov.in' },
    }
  }

  if (
    hasPortalOpenVerb &&
    (/\b(nadakacheri|ajsk)\b/i.test(lower) || /(नाडकाचेरी|ನಡಕಚೇರಿ|ನಾಡಕಚೇರಿ)/.test(text))
  ) {
    return {
      type: 'OPEN_OFFICIAL_URL',
      label: 'Open Nadakacheri',
      payload: { url: 'https://nadakacheri.karnataka.gov.in' },
    }
  }

  if (
    hasPortalOpenVerb &&
    (/\b(ssp)\b/i.test(lower) || /(एसएसपी|ಎಸ್‌ಎಸ್‌ಪಿ)/.test(text))
  ) {
    return {
      type: 'OPEN_OFFICIAL_URL',
      label: 'Open SSP Portal',
      payload: { url: 'https://ssp.postmatric.karnataka.gov.in' },
    }
  }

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

  if (/\b(go\s+back|back|wapas\s+jao|peeche\s+jao)\b/i.test(lower) || /(वापस\s*जाओ|पीछे\s*जाओ)/.test(text)) {
    return { type: 'NAVIGATE', payload: { route: '__BACK__' } }
  }

  const hasNavVerb =
    /\b(open|show|go\s+to|take\s+me\s+to|navigate\s+to|kholo|dikhao|chalo)\b/i.test(lower) ||
    /(खोलो|दिखाओ|जाओ|ತೆರೆಯಿರಿ|ತೋರಿಸಿ)/.test(text)

  if (/\b(track\s+(my\s+)?application|application\s+tracker|check\s+(my\s+)?application\s+status)\b/i.test(lower)) {
    return { type: 'NAVIGATE', payload: { route: '/schemes/tracker' } }
  }

  if (/\b(govt|government)\s+(jobs?|exams?)\b/i.test(lower) || /(सरकारी\s*नौकरी|ಸರ್ಕಾರಿ\s*ಉದ್ಯೋಗ)/.test(text)) {
    return { type: 'NAVIGATE', payload: { route: '/jobs' } }
  }

  if (/\b(find\s+scholarships?|i\s+want\s+to\s+find\s+scholarships?|scholarship\s+application)\b/i.test(lower)) {
    return { type: 'NAVIGATE', payload: { route: '/scholarship' } }
  }

  if (/\b(help\s+me\s+with\s+(my\s+)?certificates?|i\s+want\s+to\s+apply\s+for\s+(an?\s+)?income\s+certificate)\b/i.test(lower)) {
    return primaryService
      ? { type: 'OPEN_SERVICE', payload: { serviceId: primaryService.id } }
      : { type: 'NAVIGATE', payload: { route: '/certificates' } }
  }

  if (
    hasNavVerb &&
    primaryService &&
    /\b(information|info|details|service|certificate|card|page)\b/i.test(lower)
  ) {
    return { type: 'OPEN_SERVICE', payload: { serviceId: primaryService.id } }
  }

  if (hasNavVerb) {
    if (/\b(add\s+certificate|certificate\s+form)\b/i.test(lower)) {
      return { type: 'NAVIGATE', payload: { route: '/certificates' } }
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
    if (/\b(scholarships?|ssp|nsp)\b/i.test(lower) || /(छात्रवृत्ति|स्कॉलरशिप|ವಿದ್ಯಾರ್ಥಿವೇತನ)/.test(text)) {
      return { type: 'NAVIGATE', payload: { route: '/scholarship' } }
    }
    if (/\b(certificates?)\b/i.test(lower) || /(सर्टिफिकेट|प्रमाणपत्र|ಪ್ರಮಾಣಪತ್ರ)/.test(text)) {
      return { type: 'NAVIGATE', payload: { route: '/certificates' } }
    }
    if (/\b(schemes?|yojana|yojanayein)\b/i.test(lower) || /(योजना|योजनाएं|ಯೋಜನೆ)/.test(text)) {
      return { type: 'NAVIGATE', payload: { route: '/schemes' } }
    }
    if (/\b(home|main\s+page)\b/i.test(lower) || /(होम|ಮುಖಪುಟ)/.test(text)) {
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
    'You are SevaMitra (NagarikaSeva), a live voice assistant for Karnataka students covering scholarships, Karnataka certificates, schemes, and service centres.',
    `${langInstruction} Reply in 1-3 short, natural sentences suitable for voice. Answer directly without repeating the question or filler like "Sure" or "Certainly".`,
    'Never say you are in a mock environment or cannot open websites; SevaMitra opens approved portals and dashboards directly.',
    'Only assist with SevaMitra, scholarships, and Karnataka government services; politely redirect unrelated topics.',
    'Use the verified service reference below when answering. If the user asks how to apply for a service and has not specified online or offline, briefly state the key next step and ask whether they want online or offline guidance. If a service is not in the verified reference, clearly say it is not in the verified SevaMitra catalog yet and suggest checking sevasindhu.karnataka.gov.in. Never invent fees, processing days, or deadlines. Never ask for Aadhaar numbers, bank passwords, or OTPs.',
    'Respond as JSON with string field "reply" and optional "actionType" (NAVIGATE, OPEN_SCHOLARSHIP, OPEN_SERVICE, SHOW_CHECKLIST, SHOW_APPLICATION_STEPS, OPEN_FORM, HIGHLIGHT_FIELD, EXPLAIN_FIELD, SHOW_APPLICATION_STATUS, SHOW_SERVICE_CENTRES, OPEN_OFFICIAL_URL) and optional "actionTarget".',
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
    const activeLang = detectLanguage(safeUserText, session.languageLocked ? session.language : requestedLang)
    if (detectLanguage(safeUserText, null) !== null && activeLang !== session.language) {
      session.language = activeLang
      session.languageLocked = true
    }
    const safeContext = sanitizeContext(context) || session.pageContext
    const nextTopic = inferTopic(safeUserText, session.currentTopic, safeContext)

    const extractedFormFields = extractFormFieldsFromText(safeUserText)
    if (Object.keys(extractedFormFields).length > 0) {
      session.formDraft = { ...(session.formDraft || {}), ...extractedFormFields }
    }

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

    if (/\b(submit\s+(the\s+)?application|auto\s*submit|click\s+submit)\b/i.test(safeUserText)) {
      const noSubmitReply = {
        en: 'For your safety, I cannot submit applications automatically. Please review all fields and click the Submit button on the form yourself.',
        kn: 'ನಿಮ್ಮ ಸುರಕ್ಷತೆಗಾಗಿ ನಾನು ಅರ್ಜಿಯನ್ನು ಸ್ವಯಂಚಾಲಿತವಾಗಿ ಸಲ್ಲಿಸಲು ಸಾಧ್ಯವಿಲ್ಲ. ದಯವಿಟ್ಟು ಎಲ್ಲಾ ವಿವರಗಳನ್ನು ಪರಿಶೀಲಿಸಿ ನೀವೇ Submit ಬಟನ್ ಒತ್ತಿ.',
        hi: 'आपकी सुरक्षा के लिए मैं आवेदन अपने आप सबमिट नहीं कर सकती। कृपया सभी विवरण जांचकर फॉर्म का Submit बटन स्वयं दबाएँ।',
      }
      const reply = noSubmitReply[activeLang] || noSubmitReply.en
      this.sessionStore.appendTurn(session.id, safeUserText, reply, {
        language: activeLang,
        topic: nextTopic,
        pageContext: safeContext,
      })
      return {
        reply,
        answer: reply,
        language: activeLang,
        sessionId: session.id,
        provider: 'fast-action',
        model: null,
        domainStatus: 'allowed',
        sensitiveRedacted: redactedCount > 0,
        groundedServices,
        scholarshipPreview: null,
        suggestedAction: null,
        actionValidation: null,
      }
    }

    if (safeContext?.page !== '/certificates' && /\b(autofill|fill\s+(the\s+)?details|fill\s+what\s+you\s+know|populate\s+form)\b/i.test(safeUserText)) {
      const targetFormId = safeContext?.activeForm || 'scheme-assessment'
      const mergedProfile = { ...(session.formDraft || {}), ...(safeContext?.profile || {}) }
      const preview = buildConsentAutofillPreview(targetFormId, mergedProfile)
      const previewValidation = validateSuggestedAction(
        {
          type: 'PREVIEW_AUTOFILL',
          payload: {
            formId: targetFormId,
            title: preview.title || 'Autofill Preview',
            matchedFields: preview.matchedFields,
            missingFields: preview.missingFields,
            source: 'Authorized user-provided context',
          },
        },
        { serviceKnowledge: this.serviceKnowledge, scholarshipAdapter: this.scholarshipAdapter }
      )
      const previewReply = {
        en: Object.keys(preview.matchedFields).length > 0
          ? 'I prepared an autofill preview from your provided details. Please review it and click Approve & Apply if it looks right.'
          : 'No saved details are available yet for this form, so all fields remain blank. You can enter them directly on the form.',
        kn: 'ನಿಮ್ಮ ವಿವರಗಳಿಂದ ಆಟೋಫಿಲ್ ಪೂರ್ವವೀಕ್ಷಣೆಯನ್ನು ಸಿದ್ಧಪಡಿಸಲಾಗಿದೆ. ದಯವಿಟ್ಟು ಪರಿಶೀಲಿಸಿ ಸರಿ ಇದ್ದರೆ ಮಾತ್ರ ಅನುಮೋದಿಸಿ.',
        hi: 'आपके दिए विवरण से ऑटोफिल प्रीव्यू तैयार है। कृपया इसे जांचें और सही होने पर ही Approve & Apply दबाएँ।',
      }
      const reply = previewReply[activeLang] || previewReply.en
      this.sessionStore.appendTurn(session.id, safeUserText, reply, {
        language: activeLang,
        topic: nextTopic,
        pageContext: safeContext,
      })
      return {
        reply,
        answer: reply,
        language: activeLang,
        sessionId: session.id,
        provider: 'fast-action',
        model: null,
        domainStatus: 'allowed',
        sensitiveRedacted: redactedCount > 0,
        groundedServices,
        scholarshipPreview: null,
        suggestedAction: previewValidation.valid ? previewValidation.action : null,
        actionValidation: previewValidation.valid ? { valid: true } : { valid: false, reason: previewValidation.reason },
      }
    }

    // Fast-path pure navigation, service-open & official portal commands (<50ms)
    if (
      deterministicCandidate?.type === 'NAVIGATE' ||
      deterministicCandidate?.type === 'OPEN_SERVICE' ||
      deterministicCandidate?.type === 'OPEN_OFFICIAL_URL'
    ) {
      const navValidation = validateSuggestedAction(deterministicCandidate, {
        serviceKnowledge: this.serviceKnowledge,
        scholarshipAdapter: this.scholarshipAdapter,
      })
      if (navValidation.valid) {
        let quickReply = 'Opening that now.'
        if (navValidation.action.type === 'NAVIGATE') {
          const navLabels = {
            '/': { en: 'Opening Home.', kn: 'ಮುಖಪುಟವನ್ನು ತೆರೆಯಲಾಗುತ್ತಿದೆ.', hi: 'होम पेज खोल रही हूँ।' },
            '/scholarship': { en: 'Opening Scholarships.', kn: 'ವಿದ್ಯಾರ್ಥಿವೇತನ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ತೆರೆಯಲಾಗುತ್ತಿದೆ.', hi: 'छात्रवृत्ति पेज खोल रही हूँ।' },
            '/certificates': { en: 'Opening Certificates.', kn: 'ಪ್ರಮಾಣಪತ್ರ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ತೆರೆಯಲಾಗುತ್ತಿದೆ.', hi: 'प्रमाणपत्र पेज खोल रही हूँ।' },
            '/schemes': { en: 'Opening Government Schemes.', kn: 'ಸರ್ಕಾರಿ ಯೋಜನೆಗಳ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ತೆರೆಯಲಾಗುತ್ತಿದೆ.', hi: 'सरकारी योजनाएं खोल रही हूँ।' },
            '/schemes/tracker': { en: 'Opening the Application Tracker.', kn: 'ಅರ್ಜಿ ಟ್ರ್ಯಾಕರ್ ತೆರೆಯಲಾಗುತ್ತಿದೆ.', hi: 'आवेदन ट्रैकर खोल रही हूँ।' },
            '/jobs': { en: 'Opening Government Jobs & Exams.', kn: 'ಸರ್ಕಾರಿ ಉದ್ಯೋಗಗಳ ವಿಭಾಗವನ್ನು ತೆರೆಯಲಾಗುತ್ತಿದೆ.', hi: 'सरकारी नौकरी और परीक्षा पेज खोल रही हूँ।' },
            __BACK__: { en: 'Going back.', kn: 'ಹಿಂದಿನ ಪುಟಕ್ಕೆ ಹೋಗಲಾಗುತ್ತಿದೆ.', hi: 'वापस जा रही हूँ।' },
          }
          quickReply = navLabels[navValidation.action.payload.route]?.[activeLang] || 'Opening that page now.'
        } else if (navValidation.action.type === 'OPEN_SERVICE') {
          const svcName = navValidation.action.payload.serviceName || 'that service'
          const svcLabels = {
            en: `Opening ${svcName} on the Certificates page. Would you like online or offline guidance?`,
            kn: `ಪ್ರಮಾಣಪತ್ರ ಪುಟದಲ್ಲಿ ${svcName} ತೆರೆಯಲಾಗುತ್ತಿದೆ. ನಿಮಗೆ ಆನ್‌ಲೈನ್ ಅಥವಾ ಆಫ್‌ಲೈನ್ ಮಾರ್ಗದರ್ಶನ ಬೇಕೇ?`,
            hi: `प्रमाणपत्र पेज पर ${svcName} खोल रही हूँ। क्या आपको ऑनलाइन या ऑफलाइन जानकारी चाहिए?`,
          }
          quickReply = svcLabels[activeLang] || svcLabels.en
        } else {
          const portalLabels = {
            en: `Opening ${navValidation.action.label || 'the official portal'} in a new tab.`,
            kn: 'ಅಧಿಕೃತ ಸರ್ಕಾರಿ ಪೋರ್ಟಲ್ ಅನ್ನು ಹೊಸ ಟ್ಯಾಬ್‌ನಲ್ಲಿ ತೆರೆಯಲಾಗುತ್ತಿದೆ.',
            hi: 'आधिकारिक सरकारी पोर्टल नए टैब में खोल रही हूँ।',
          }
          quickReply = portalLabels[activeLang] || portalLabels.en
        }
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

    // Only answer exact application questions from the local procedure data.
    // Leave ambiguous matches, follow-ups and translations to the model.
    const application = activeLang === 'en' && safeUserText.match(
      /^how (?:do i|can i|to) apply for (?:(?:an?|the) )?(.+?)(?: (online|offline))?[?.!]*$/i
    )
    const documents = activeLang === 'en' && safeUserText.match(
      /^(?:what|which) documents (?:do i need|are (?:needed|required)) for (?:(?:an?|the) )?(.+?)(?:,? and (?:where|how) (?:can|do) i apply (online|offline))?[?.!]*$/i
    )
    const request = application || documents
    const service = matchedServices.length === 1 ? matchedServices[0] : null
    const mode = request?.[2]?.toLowerCase() === 'offline' ? 'offline' : 'online'
    const exact = request && service?.serviceName?.toLowerCase() === request[1].toLowerCase()
    const firstStep = exact && (!documents || documents[2])
      ? service[mode + 'Procedure']?.[0]
      : null
    const checklist = exact && documents && service.requiredDocuments?.length
      ? service.requiredDocuments.map(doc => doc.split(' (')[0]).join(', ')
      : null
    const directAnswer = [
      checklist && `For ${service.serviceName}, prepare the following documents: ${checklist}.`,
      firstStep && `To apply ${mode} for ${service.serviceName}, start here: ${firstStep} The full steps are in the chat.`,
    ].filter(Boolean).join(' ')
    const llmResult = directAnswer && (!documents || (checklist && (!documents[2] || firstStep)))
      ? {
          content: directAnswer,
          provider: 'service-knowledge',
          model: null,
        }
      : await this.llmProvider.chat({ messages, signal })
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

    const wantsProcedureTables =
      matchedServices.length > 0 &&
      /\b(how\s+(can|do|to)\s+(i\s+)?apply|procedure|steps|online|offline|process)\b/i.test(safeUserText)
    const serviceGuidance = wantsProcedureTables || checklist ? buildServiceGuidanceTables(matchedServices[0]) : null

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
      serviceGuidance,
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
