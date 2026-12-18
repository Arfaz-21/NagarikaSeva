/**
 * VoiceSessionManager coordinates continuous listening, spoken output,
 * explicit state transitions, turn-ID concurrency protection, barge-in,
 * and backend LLM session state with retry support.
 */

import { SpeechRecognitionProvider } from './SpeechRecognitionProvider.js'
import { SpeechSynthesisProvider } from './SpeechSynthesisProvider.js'
import { AudioBargeInDetector } from './AudioBargeInDetector.js'
import {
  VOICE_GREETINGS,
  VOICE_LANGUAGES,
  VOICE_STATES,
  containsSensitiveDataHint,
  detectLanguageFromText,
  matchWakePhrase,
  normalizeLanguageCode,
} from './voiceConfig.js'

function createSessionId() {
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID()
  }
  return `jsv-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

export class VoiceSessionManager {
  constructor({
    initialLanguage = 'en',
    responder = null,
    healthChecker = null,
    onClearSession = null,
    getPageContext = null,
    onAction = null,
    onStateChange = null,
  } = {}) {
    this.recognition = new SpeechRecognitionProvider()
    this.synthesis = new SpeechSynthesisProvider()
    this.bargeInDetector = new AudioBargeInDetector()
    this.hasGreeted = false
    this.responder = responder
    this.healthChecker = healthChecker
    this.onClearSession = onClearSession
    this.getPageContext = getPageContext
    this.onAction = onAction
    this.onStateChange = onStateChange

    this.sessionId = createSessionId()
    this.state = VOICE_STATES.IDLE
    this.language = normalizeLanguageCode(initialLanguage)
    this.sessionActive = false
    this.isMuted = false
    this.micPermission = 'prompt'
    this.interimTranscript = ''
    this.statusNotice = ''
    this.errorMessage = ''
    this.lastFailedTurn = null
    this.lastErrorCanRetry = false
    this.isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true
    this.turnId = 0
    this._pendingSpeakResolve = null
    this._activeRequestController = null

    this.llmStatus = {
      checked: false,
      ok: false,
      provider: 'ollama',
      model: 'qwen3:4b',
      code: 'UNCHECKED',
      message: 'Checking local AI service...',
    }

    this.messages = [
      {
        id: 'welcome-static',
        role: 'assistant',
        content: VOICE_GREETINGS.en,
        language: 'en',
        timestamp: this._formatTime(),
      },
    ]

    this._unsubVoices = this.synthesis.onVoicesChanged(() => this._emit())
    this._handleOnline = () => {
      this.isOnline = true
      if (this.state === VOICE_STATES.DISCONNECTED) {
        this.errorMessage = ''
        this._setState(this.sessionActive && !this.isMuted ? VOICE_STATES.LISTENING : VOICE_STATES.IDLE)
      } else {
        this._emit()
      }
    }
    this._handleOffline = () => {
      this.isOnline = false
      if (this.sessionActive) {
        this.recognition.stop()
        this.statusNotice =
          'Network connection lost. Browser speech recognition may pause until back online.'
        this._setState(VOICE_STATES.DISCONNECTED)
      } else {
        this._emit()
      }
    }

    if (typeof window !== 'undefined') {
      window.addEventListener('online', this._handleOnline)
      window.addEventListener('offline', this._handleOffline)
    }
  }

  setResponder(fn) {
    if (typeof fn === 'function') {
      this.responder = fn
    }
  }

  async checkBackendHealth() {
    if (typeof this.healthChecker !== 'function') {
      return this.llmStatus
    }

    try {
      const status = await this.healthChecker()
      this.llmStatus = {
        checked: true,
        ok: Boolean(status?.ok),
        provider: status?.provider || 'ollama',
        model: status?.model || 'qwen3:4b',
        code: status?.code || (status?.ok ? 'OK' : 'OLLAMA_UNAVAILABLE'),
        message: status?.message || '',
      }
    } catch (err) {
      this.llmStatus = {
        checked: true,
        ok: false,
        provider: 'ollama',
        model: 'qwen3:4b',
        code: err?.code || 'BACKEND_UNREACHABLE',
        message: err?.message || 'Cannot reach local backend server.',
      }
    }

    this._emit()
    return this.llmStatus
  }

  getCapabilities() {
    const sttSupported = SpeechRecognitionProvider.isSupported()
    const ttsSupported = SpeechSynthesisProvider.isSupported()
    return {
      sttSupported,
      ttsSupported,
      micPermission: this.micPermission,
      isOnline: this.isOnline,
      languages: {
        en: this.synthesis.getLanguageVoiceInfo('en'),
        kn: this.synthesis.getLanguageVoiceInfo('kn'),
        hi: this.synthesis.getLanguageVoiceInfo('hi'),
      },
    }
  }

  getSnapshot() {
    return {
      sessionId: this.sessionId,
      state: this.state,
      language: this.language,
      sessionActive: this.sessionActive,
      isMuted: this.isMuted,
      interimTranscript: this.interimTranscript,
      statusNotice: this.statusNotice,
      errorMessage: this.errorMessage,
      lastErrorCanRetry: this.lastErrorCanRetry,
      llmStatus: this.llmStatus,
      messages: this.messages,
      capabilities: this.getCapabilities(),
    }
  }

  async startSession() {
    this.errorMessage = ''
    this.statusNotice = ''
    this.interimTranscript = ''
    this.lastFailedTurn = null
    this.lastErrorCanRetry = false

    this.checkBackendHealth()

    const sttSupported = SpeechRecognitionProvider.isSupported()
    if (!sttSupported) {
      this.sessionActive = true
      this.isMuted = true
      this.statusNotice =
        'Speech recognition is not supported in this browser (try Chrome or Edge). You can still use text input and spoken responses.'
      this._setState(VOICE_STATES.IDLE)
      await this._speakGreeting()
      return false
    }

    const perm = await this.recognition.ensureMicrophonePermission()
    this.micPermission = perm.state

    if (!perm.granted) {
      this.sessionActive = false
      this.errorMessage = perm.message
      this._setState(VOICE_STATES.ERROR)
      return false
    }

    this.sessionActive = true
    this.isMuted = false
    this.turnId += 1

    await this._speakGreeting()
    return true
  }

  endSession() {
    this.turnId += 1
    this.sessionActive = false
    this.isMuted = false
    this.interimTranscript = ''
    this.statusNotice = ''
    this.errorMessage = ''
    this.lastFailedTurn = null
    this.lastErrorCanRetry = false
    this._abortActiveRequest()
    this.bargeInDetector.stop()
    this.recognition.abort()
    this.synthesis.cancel()
    this._resolvePendingSpeak()
    this.hasGreeted = false
    this._setState(VOICE_STATES.IDLE)
  }

  toggleMute() {
    if (!this.sessionActive) return
    this.isMuted = !this.isMuted
    if (this.isMuted) {
      this.interimTranscript = ''
      this.recognition.stop()
      if (this.state === VOICE_STATES.LISTENING) {
        this._setState(VOICE_STATES.IDLE)
      } else {
        this._emit()
      }
    } else {
      this.errorMessage = ''
      if (this.state !== VOICE_STATES.SPEAKING && this.state !== VOICE_STATES.PROCESSING) {
        this._startListening()
      } else {
        this._emit()
      }
    }
  }

  /**
   * Immediately cancel current speech / in-flight LLM request and return to listening.
   */
  interrupt() {
    if (!this.sessionActive) return
    this.turnId += 1
    this._abortActiveRequest()
    this.synthesis.cancel()
    this.bargeInDetector.stop()
    this._resolvePendingSpeak()
    this.interimTranscript = ''
    this._setState(VOICE_STATES.INTERRUPTED)

    if (!this.isMuted && SpeechRecognitionProvider.isSupported()) {
      this._startListening()
    } else {
      this._setState(VOICE_STATES.IDLE)
    }
  }

  setLanguage(nextLang) {
    const normalized = normalizeLanguageCode(nextLang)
    if (normalized === this.language) return

    this.language = normalized
    const voiceInfo = this.synthesis.getLanguageVoiceInfo(normalized)
    if (voiceInfo.voicesLoaded && !voiceInfo.supported && normalized !== 'en') {
      this.statusNotice = voiceInfo.reason
    } else {
      this.statusNotice = ''
    }

    if (this.sessionActive && this.state === VOICE_STATES.LISTENING && !this.isMuted) {
      this.recognition.stop()
      this._startListening()
    } else {
      this._emit()
    }
  }

  async submitText(rawText) {
    const text = (rawText || '').trim()
    if (!text) return

    if (!this.sessionActive) {
      this.sessionActive = true
    }

    if (this.state === VOICE_STATES.SPEAKING || this.state === VOICE_STATES.PROCESSING) {
      this._abortActiveRequest()
      this.synthesis.cancel()
      this._resolvePendingSpeak()
      this._setState(VOICE_STATES.INTERRUPTED)
    }

    await this._processUserInput(text, 'text', { appendUserMessage: true })
  }

  async retryLastMessage() {
    if (!this.lastFailedTurn) return
    const { text, source } = this.lastFailedTurn
    this.errorMessage = ''
    this.lastErrorCanRetry = false
    if (!this.sessionActive) {
      this.sessionActive = true
    }
    await this._processUserInput(text, source, { appendUserMessage: false })
  }

  clearConversation() {
    const oldSessionId = this.sessionId
    this.sessionId = createSessionId()
    this.lastFailedTurn = null
    this.lastErrorCanRetry = false
    this.errorMessage = ''
    this.onClearSession?.(oldSessionId)

    this.messages = [
      {
        id: `welcome-${Date.now()}`,
        role: 'assistant',
        content: VOICE_GREETINGS[this.language] || VOICE_GREETINGS.en,
        language: this.language,
        timestamp: this._formatTime(),
      },
    ]
    this._emit()
  }

  destroy() {
    this.endSession()
    this.synthesis.destroy()
    this._unsubVoices?.()
    if (typeof window !== 'undefined') {
      window.removeEventListener('online', this._handleOnline)
      window.removeEventListener('offline', this._handleOffline)
    }
  }

  async _speakGreeting() {
    if (this.hasGreeted) {
      this._resumeListeningIfActive()
      return
    }
    this.hasGreeted = true

    const greeting = VOICE_GREETINGS[this.language] || VOICE_GREETINGS.en
    const currentTurn = this.turnId

    if (this.messages.length === 1 && this.messages[0].id === 'welcome-static') {
      this.messages = [
        {
          id: `greeting-${Date.now()}`,
          role: 'assistant',
          content: greeting,
          language: this.language,
          timestamp: this._formatTime(),
        },
      ]
    }

    await this._speakAndResume(greeting, this.language, currentTurn)
  }

  _startListening() {
    if (!this.sessionActive || this.isMuted) {
      this._setState(VOICE_STATES.IDLE)
      return
    }

    if (!this.isOnline) {
      this.statusNotice = 'Offline: browser speech recognition is unavailable. You can still type below.'
      this._setState(VOICE_STATES.DISCONNECTED)
      return
    }

    const langMeta = VOICE_LANGUAGES[this.language] || VOICE_LANGUAGES.en
    this.recognition.stop()

    const started = this.recognition.start(
      {
        lang: langMeta.bcp47,
        continuous: true,
        interimResults: true,
      },
      {
        onStart: () => {
          if (!this.sessionActive || this.isMuted) return
          this.errorMessage = ''
          this._setState(VOICE_STATES.LISTENING)
        },
        onInterim: (transcript) => {
          if (!this.sessionActive || this.isMuted) return
          this.interimTranscript = transcript
          this._emit()
        },
        onFinal: (transcript) => {
          if (!this.sessionActive || this.isMuted) return
          this.interimTranscript = ''
          const wake = matchWakePhrase(transcript)
          if (wake.matched) {
            if (!wake.remainder) {
              // Wake phrase alone: stay in LISTENING ready for the next instruction
              this._setState(VOICE_STATES.LISTENING)
              return
            }
            this._processUserInput(wake.remainder, 'voice', { appendUserMessage: true })
            return
          }
          this._processUserInput(transcript, 'voice', { appendUserMessage: true })
        },
        onError: (err) => {
          if (!this.sessionActive) return

          if (err.code === 'no-speech') {
            return
          }

          if (err.code === 'network') {
            if (this.state === VOICE_STATES.PROCESSING || this.state === VOICE_STATES.SPEAKING) {
              return
            }
            this.isMuted = true
            this.recognition.abort()
            this.statusNotice = err.message
            this._setState(VOICE_STATES.DISCONNECTED)
            return
          }

          if (err.fatal) {
            this.errorMessage = err.message
            if (err.code === 'not-allowed' || err.code === 'service-not-allowed') {
              this.micPermission = 'denied'
            }
            this.isMuted = true
            this._setState(VOICE_STATES.ERROR)
          } else {
            this.statusNotice = err.message
            this._emit()
          }
        },
        onEnd: ({ restarted, exhausted }) => {
          if (!this.sessionActive || this.isMuted) return
          if (this.state === VOICE_STATES.PROCESSING || this.state === VOICE_STATES.SPEAKING) {
            return
          }
          if (!restarted && exhausted) {
            this.isMuted = true
            this.statusNotice =
              'Continuous listening paused after silence/inactivity. Tap Unmute Mic to listen again.'
            this._setState(VOICE_STATES.IDLE)
          }
        },
      }
    )

    if (!started && this.state !== VOICE_STATES.ERROR) {
      this._setState(VOICE_STATES.ERROR)
    }
  }

  async _processUserInput(text, source, { appendUserMessage = true } = {}) {
    if (typeof this.responder !== 'function') {
      this.errorMessage = 'Voice responder is not configured.'
      this.lastErrorCanRetry = false
      this._setState(VOICE_STATES.ERROR)
      return
    }

    const turn = ++this.turnId
    this._abortActiveRequest()
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null
    this._activeRequestController = controller

    this.recognition.abort()
    this.interimTranscript = ''
    this.errorMessage = ''
    this.lastFailedTurn = null
    this.lastErrorCanRetry = false

    const detectedLang = detectLanguageFromText(text, this.language)
    if (detectedLang !== this.language) {
      this.language = detectedLang
    }

    if (containsSensitiveDataHint(text)) {
      this.statusNotice =
        'Privacy reminder: please avoid sharing Aadhaar numbers, bank details, passwords, or OTPs.'
    }

    if (appendUserMessage) {
      this.messages = [
        ...this.messages,
        {
          id: `user-${Date.now()}-${turn}`,
          role: 'user',
          content: text,
          language: detectedLang,
          source,
          timestamp: this._formatTime(),
        },
      ]
    }

    this._setState(VOICE_STATES.PROCESSING)

    try {
      const pageContext = this.getPageContext ? this.getPageContext() : null
      const reply = await this.responder(text, {
        language: detectedLang,
        source,
        turnId: turn,
        sessionId: this.sessionId,
        context: pageContext,
        signal: controller?.signal,
      })

      if (this._activeRequestController === controller) {
        this._activeRequestController = null
      }

      if (this.turnId !== turn || !this.sessionActive) return

      const replyText = typeof reply === 'string' ? reply : reply?.text || reply?.reply || ''
      const replyLang = normalizeLanguageCode(reply?.language || detectedLang)
      if (replyLang !== this.language) {
        this.language = replyLang
      }
      const isPreview = typeof reply === 'object' ? Boolean(reply?.isPreview) : false
      const modelName = typeof reply === 'object' ? reply?.model : null

      if (reply?.provider === 'ollama') {
        this.llmStatus = {
          checked: true,
          ok: true,
          provider: 'ollama',
          model: modelName || this.llmStatus.model,
          code: 'OK',
          message: `Connected to local Ollama (${modelName || this.llmStatus.model})`,
        }
      }

      if (reply?.sensitiveRedacted) {
        this.statusNotice =
          'Sensitive numbers/details were masked before reaching the local AI model.'
      }

      let actionResult = null
      if (reply?.suggestedAction && typeof this.onAction === 'function') {
        actionResult = this.onAction(reply.suggestedAction)
        if (actionResult && !actionResult.ok && actionResult.message) {
          this.statusNotice = actionResult.message
        }
      }

      if (!replyText) {
        this._resumeListeningIfActive()
        return
      }

      this.messages = [
        ...this.messages,
        {
          id: `assistant-${Date.now()}-${turn}`,
          role: 'assistant',
          content: replyText,
          language: replyLang,
          isPreview,
          model: modelName,
          groundedServices: Array.isArray(reply?.groundedServices) ? reply.groundedServices : [],
          serviceGuidance: reply?.serviceGuidance || null,
          scholarshipPreview: reply?.scholarshipPreview || null,
          actionResult,
          timestamp: this._formatTime(),
        },
      ]

      await this._speakAndResume(replyText, replyLang, turn)
    } catch (err) {
      if (this._activeRequestController === controller) {
        this._activeRequestController = null
      }
      if (err?.name === 'AbortError' || err?.code === 'ERR_CANCELED') {
        return
      }
      if (this.turnId !== turn || !this.sessionActive) return

      this.lastFailedTurn = { text, source }
      this.lastErrorCanRetry = err?.retryable !== false
      this.errorMessage =
        err?.message || 'Local AI service could not respond. Check Ollama and retry.'

      if (err?.code === 'OLLAMA_UNAVAILABLE' || err?.code === 'MODEL_NOT_INSTALLED' || err?.code === 'BACKEND_UNREACHABLE') {
        this.llmStatus = {
          ...this.llmStatus,
          checked: true,
          ok: false,
          code: err.code,
          message: this.errorMessage,
        }
      }

      this._setState(
        err?.code === 'BACKEND_UNREACHABLE' ? VOICE_STATES.DISCONNECTED : VOICE_STATES.ERROR
      )
    }
  }

  _speakAndResume(text, langCode, turn) {
    this._resolvePendingSpeak()
    return new Promise((resolve) => {
      this._pendingSpeakResolve = resolve

      const finish = () => {
        if (this._pendingSpeakResolve === resolve) {
          this._pendingSpeakResolve = null
        }
        resolve()
      }

      if (!this.sessionActive || this.turnId !== turn) {
        finish()
        return
      }

      if (!SpeechSynthesisProvider.isSupported() && !this.synthesis.getLanguageVoiceInfo(langCode).localAudio) {
        this._resumeListeningIfActive()
        finish()
        return
      }

      this.recognition.abort()
      this._setState(VOICE_STATES.SPEAKING)

      if (!this.isMuted && AudioBargeInDetector.isSupported()) {
        this.bargeInDetector.start(() => {
          if (this.turnId === turn && this.sessionActive && this.state === VOICE_STATES.SPEAKING) {
            this.interrupt()
          }
        })
      }

      const started = this.synthesis.speak(text, {
        langCode,
        onStart: () => {
          if (this.turnId === turn && this.sessionActive) {
            this._setState(VOICE_STATES.SPEAKING)
          }
        },
        onEnd: () => {
          this.bargeInDetector.stop()
          if (this.turnId === turn && this.sessionActive) {
            this._resumeListeningIfActive()
          }
          finish()
        },
        onError: (err) => {
          this.bargeInDetector.stop()
          if (this.turnId === turn && this.sessionActive) {
            this.statusNotice = err.message
            this._resumeListeningIfActive()
          }
          finish()
        },
      })

      if (!started) {
        this.bargeInDetector.stop()
        this._resumeListeningIfActive()
        finish()
      }
    })
  }

  _abortActiveRequest() {
    if (this._activeRequestController) {
      try {
        this._activeRequestController.abort()
      } catch {
        // Ignore abort errors.
      }
      this._activeRequestController = null
    }
  }

  _resolvePendingSpeak() {
    if (this._pendingSpeakResolve) {
      const resolve = this._pendingSpeakResolve
      this._pendingSpeakResolve = null
      resolve()
    }
  }

  _resumeListeningIfActive() {
    if (!this.sessionActive) {
      this._setState(VOICE_STATES.IDLE)
      return
    }
    if (this.isMuted || !SpeechRecognitionProvider.isSupported()) {
      this._setState(VOICE_STATES.IDLE)
      return
    }
    this._startListening()
  }

  _setState(nextState) {
    this.state = nextState
    this._emit()
  }

  _emit() {
    this.onStateChange?.(this.getSnapshot())
  }

  _formatTime() {
    return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }
}
