/**
 * Browser Web Speech API SpeechRecognition provider.
 * Handles explicit mic permission checks, capability detection,
 * duplicate/empty transcript filtering, and bounded restart logic.
 */

const FATAL_RECOGNITION_ERRORS = new Set([
  'not-allowed',
  'service-not-allowed',
  'audio-capture',
  'language-not-supported',
])

export class SpeechRecognitionProvider {
  constructor() {
    this.recognition = null
    this.isRunning = false
    this.intentionallyStopped = false
    this.restartTimer = null
    this.consecutiveRestarts = 0
    this.maxConsecutiveRestarts = 3
    this.lastFinalTranscript = ''
    this.lastFinalAt = 0
    this.activeCallbacks = null
    this.activeOptions = null
  }

  static getRecognitionConstructor() {
    if (typeof window === 'undefined') return null
    return window.SpeechRecognition || window.webkitSpeechRecognition || null
  }

  static isSupported() {
    return Boolean(SpeechRecognitionProvider.getRecognitionConstructor())
  }

  /**
   * Explicitly query or request microphone permission before starting recognition.
   * Stops the temporary MediaStream immediately so SpeechRecognition has exclusive mic access.
   */
  async ensureMicrophonePermission() {
    if (typeof navigator === 'undefined') {
      return { granted: false, state: 'unsupported', message: 'Navigator unavailable.' }
    }

    if (navigator.permissions?.query) {
      try {
        const status = await navigator.permissions.query({ name: 'microphone' })
        if (status.state === 'denied') {
          return {
            granted: false,
            state: 'denied',
            message: 'Microphone permission is denied. Enable microphone access in browser settings or use text input.',
          }
        }
      } catch {
        // Some browsers reject permissions.query({ name: 'microphone' }); fall through to getUserMedia.
      }
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      // Fallback: let SpeechRecognition prompt directly if getUserMedia is unavailable.
      return { granted: true, state: 'prompt' }
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      stream.getTracks().forEach((track) => track.stop())
      return { granted: true, state: 'granted' }
    } catch (err) {
      const name = err?.name || ''
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        return {
          granted: false,
          state: 'denied',
          message: 'Microphone access was denied. You can still type your questions below.',
        }
      }
      if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        return {
          granted: false,
          state: 'unavailable',
          message: 'No microphone was detected on this device. You can use text input instead.',
        }
      }
      return {
        granted: false,
        state: 'error',
        message: 'Could not access the microphone. Please check device permissions or use text input.',
      }
    }
  }

  start(options = {}, callbacks = {}) {
    const RecognitionCtor = SpeechRecognitionProvider.getRecognitionConstructor()
    if (!RecognitionCtor) {
      callbacks.onError?.({
        code: 'unsupported',
        fatal: true,
        message: 'Speech recognition is not supported in this browser. Use text input or try Chrome/Edge.',
      })
      return false
    }

    this.clearRestartTimer()
    this.teardownInstance()

    this.intentionallyStopped = false
    this.activeOptions = {
      lang: options.lang || 'en-IN',
      continuous: options.continuous ?? true,
      interimResults: options.interimResults ?? true,
    }
    this.activeCallbacks = callbacks

    return this._spawnRecognition()
  }

  _spawnRecognition() {
    const RecognitionCtor = SpeechRecognitionProvider.getRecognitionConstructor()
    if (!RecognitionCtor || this.intentionallyStopped) return false

    const recognition = new RecognitionCtor()
    recognition.lang = this.activeOptions.lang
    recognition.continuous = this.activeOptions.continuous
    recognition.interimResults = this.activeOptions.interimResults
    recognition.maxAlternatives = 1

    recognition.onstart = () => {
      if (this.recognition !== recognition) return
      this.isRunning = true
      this.activeCallbacks?.onStart?.()
    }

    recognition.onresult = (event) => {
      if (this.recognition !== recognition || this.intentionallyStopped) return

      let interimTranscript = ''
      let finalTranscript = ''

      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i]
        const transcript = result?.[0]?.transcript || ''
        if (result.isFinal) {
          finalTranscript += transcript
        } else {
          interimTranscript += transcript
        }
      }

      const trimmedInterim = interimTranscript.trim()
      if (trimmedInterim) {
        this.consecutiveRestarts = 0
        this.activeCallbacks?.onInterim?.(trimmedInterim)
      }

      const trimmedFinal = finalTranscript.trim()
      if (trimmedFinal) {
        const now = Date.now()
        const isDuplicate =
          trimmedFinal === this.lastFinalTranscript && now - this.lastFinalAt < 2500
        if (!isDuplicate) {
          this.lastFinalTranscript = trimmedFinal
          this.lastFinalAt = now
          this.consecutiveRestarts = 0
          this.activeCallbacks?.onFinal?.(trimmedFinal)
        }
      }
    }

    recognition.onerror = (event) => {
      if (this.recognition !== recognition) return
      const errorCode = event?.error || 'unknown'

      if (errorCode === 'aborted' && this.intentionallyStopped) {
        return
      }

      const fatal = FATAL_RECOGNITION_ERRORS.has(errorCode)
      if (fatal) {
        this.intentionallyStopped = true
      }

      this.activeCallbacks?.onError?.({
        code: errorCode,
        fatal,
        message: this._mapErrorMessage(errorCode, this.activeOptions.lang),
      })
    }

    recognition.onend = () => {
      if (this.recognition !== recognition) return
      this.isRunning = false

      if (this.intentionallyStopped) {
        this.activeCallbacks?.onEnd?.({ restarted: false })
        return
      }

      if (this.consecutiveRestarts >= this.maxConsecutiveRestarts) {
        this.intentionallyStopped = true
        this.activeCallbacks?.onEnd?.({
          restarted: false,
          exhausted: true,
        })
        return
      }

      const delay = Math.min(350 * 2 ** this.consecutiveRestarts, 1500)
      this.consecutiveRestarts += 1
      this.activeCallbacks?.onEnd?.({ restarted: true, attempt: this.consecutiveRestarts })

      this.restartTimer = setTimeout(() => {
        if (!this.intentionallyStopped) {
          this._spawnRecognition()
        }
      }, delay)
    }

    this.recognition = recognition
    try {
      recognition.start()
      return true
    } catch (err) {
      this.isRunning = false
      this.activeCallbacks?.onError?.({
        code: 'start-failed',
        fatal: true,
        message: err?.message || 'Unable to start speech recognition.',
      })
      return false
    }
  }

  stop() {
    this.intentionallyStopped = true
    this.clearRestartTimer()
    this.consecutiveRestarts = 0
    if (this.recognition) {
      try {
        this.recognition.stop()
      } catch {
        // Ignore stop errors if already ended.
      }
    }
    this.isRunning = false
  }

  abort() {
    this.intentionallyStopped = true
    this.clearRestartTimer()
    this.consecutiveRestarts = 0
    this.teardownInstance()
  }

  teardownInstance() {
    if (this.recognition) {
      const old = this.recognition
      this.recognition = null
      old.onstart = null
      old.onresult = null
      old.onerror = null
      old.onend = null
      try {
        old.abort()
      } catch {
        // Ignore abort errors on inactive instance.
      }
    }
    this.isRunning = false
  }

  clearRestartTimer() {
    if (this.restartTimer) {
      clearTimeout(this.restartTimer)
      this.restartTimer = null
    }
  }

  _mapErrorMessage(code, lang) {
    switch (code) {
      case 'not-allowed':
      case 'service-not-allowed':
        return 'Microphone permission was denied. Please allow microphone access or type your message.'
      case 'audio-capture':
        return 'No working microphone was found. Check your audio input or use text input.'
      case 'language-not-supported':
        return `Speech recognition for ${lang} is not supported in this browser. Try English or use text input.`
      case 'network':
        return 'Browser speech recognition requires an active connection and encountered a network error.'
      case 'no-speech':
        return 'No speech was detected.'
      default:
        return 'Voice recognition interrupted. Tap the mic to resume or type below.'
    }
  }
}
