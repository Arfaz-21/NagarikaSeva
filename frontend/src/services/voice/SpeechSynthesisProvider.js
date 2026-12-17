/**
 * Browser Web Speech API SpeechSynthesis provider.
 * Discovers installed system/browser voices, checks per-language support,
 * chunks long text safely, and guarantees token-guarded cancellation on barge-in.
 */

import { VOICE_LANGUAGES } from './voiceConfig.js'

export class SpeechSynthesisProvider {
  constructor() {
    this.activeToken = 0
    this.currentUtterance = null
    this.watchdogTimer = null
    this.voiceListeners = new Set()
    this._boundVoicesChanged = () => {
      const voices = this.getVoices()
      this.voiceListeners.forEach((cb) => cb(voices))
    }

    if (SpeechSynthesisProvider.isSupported()) {
      window.speechSynthesis.addEventListener?.('voiceschanged', this._boundVoicesChanged)
    }
  }

  static isSupported() {
    return (
      typeof window !== 'undefined' &&
      'speechSynthesis' in window &&
      typeof window.SpeechSynthesisUtterance !== 'undefined'
    )
  }

  getVoices() {
    if (!SpeechSynthesisProvider.isSupported()) return []
    try {
      return window.speechSynthesis.getVoices() || []
    } catch {
      return []
    }
  }

  onVoicesChanged(listener) {
    this.voiceListeners.add(listener)
    return () => {
      this.voiceListeners.delete(listener)
    }
  }

  /**
   * Inspect available TTS voices for a language ('en' | 'kn' | 'hi').
   */
  getLanguageVoiceInfo(langCode) {
    const langMeta = VOICE_LANGUAGES[langCode] || VOICE_LANGUAGES.en
    const voices = this.getVoices()

    if (!SpeechSynthesisProvider.isSupported()) {
      return {
        supported: false,
        voice: null,
        voicesLoaded: false,
        reason: 'Speech synthesis is not supported in this browser.',
      }
    }

    if (voices.length === 0) {
      return {
        supported: false,
        voice: null,
        voicesLoaded: false,
        reason: 'Browser voices are still loading or unavailable on this device.',
      }
    }

    let bestVoice = null
    let bestScore = -1

    for (const voice of voices) {
      const vLang = (voice.lang || '').toLowerCase()
      let score = -1

      if (vLang === langMeta.bcp47.toLowerCase()) {
        score = 100
      } else if (langMeta.fallbackCodes.some((code) => vLang === code.toLowerCase())) {
        score = 80
      } else if (vLang.startsWith(`${langMeta.code}-`) || vLang === langMeta.code) {
        score = 60
      }

      if (score > 0) {
        if (voice.localService) score += 10
        if (/natural|google|microsoft/i.test(voice.name)) score += 5
        if (score > bestScore) {
          bestScore = score
          bestVoice = voice
        }
      }
    }

    return {
      supported: Boolean(bestVoice),
      voice: bestVoice,
      voicesLoaded: true,
      reason: bestVoice
        ? null
        : `No ${langMeta.label} (${langMeta.bcp47}) speech voice is installed in this browser/OS. Text responses will still appear.`,
    }
  }

  /**
   * Speak text in the target language. Returns true if speech started, false if unavailable.
   */
  speak(text, { langCode = 'en', rate = 1.0, pitch = 1.0, onStart, onEnd, onError } = {}) {
    if (!SpeechSynthesisProvider.isSupported() || !text?.trim()) {
      onEnd?.({ skipped: true })
      return false
    }

    const voiceInfo = this.getLanguageVoiceInfo(langCode)
    const langMeta = VOICE_LANGUAGES[langCode] || VOICE_LANGUAGES.en

    // If voices finished loading and no voice supports Kannada/Hindi, avoid garbled English-voice readout.
    if (voiceInfo.voicesLoaded && !voiceInfo.supported && langCode !== 'en') {
      onError?.({
        code: 'voice-unavailable',
        message: voiceInfo.reason,
      })
      return false
    }

    this.cancel()
    const token = ++this.activeToken
    const chunks = this._splitIntoChunks(text.trim())

    if (chunks.length === 0) {
      onEnd?.({ skipped: true })
      return false
    }

    let chunkIndex = 0
    let startedNotified = false

    const speakNext = () => {
      if (this.activeToken !== token) return

      if (chunkIndex >= chunks.length) {
        this._clearWatchdog()
        onEnd?.({ cancelled: false })
        return
      }

      const utterance = new window.SpeechSynthesisUtterance(chunks[chunkIndex])
      this.currentUtterance = utterance
      utterance.lang = voiceInfo.voice?.lang || langMeta.bcp47
      if (voiceInfo.voice) {
        utterance.voice = voiceInfo.voice
      }
      utterance.rate = rate
      utterance.pitch = pitch

      utterance.onstart = () => {
        if (this.activeToken !== token) return
        if (!startedNotified) {
          startedNotified = true
          onStart?.()
        }
        this._resetWatchdog(token, onEnd)
      }

      utterance.onend = () => {
        if (this.activeToken !== token) return
        if (this.currentUtterance === utterance) this.currentUtterance = null
        chunkIndex += 1
        speakNext()
      }

      utterance.onerror = (event) => {
        if (this.activeToken !== token) return
        this._clearWatchdog()
        const errCode = event?.error || 'synthesis-error'
        if (errCode === 'canceled' || errCode === 'interrupted') {
          onEnd?.({ cancelled: true })
          return
        }
        onError?.({
          code: errCode,
          message: `Speech output failed (${errCode}). You can still read the response in the panel.`,
        })
      }

      try {
        window.speechSynthesis.speak(utterance)
      } catch (err) {
        this._clearWatchdog()
        onError?.({
          code: 'speak-failed',
          message: err?.message || 'Unable to play spoken response.',
        })
      }
    }

    speakNext()
    return true
  }

  cancel() {
    this.activeToken += 1
    this.currentUtterance = null
    this._clearWatchdog()
    if (SpeechSynthesisProvider.isSupported()) {
      try {
        window.speechSynthesis.cancel()
      } catch {
        // Ignore browser cancel errors.
      }
    }
  }

  destroy() {
    this.cancel()
    if (SpeechSynthesisProvider.isSupported()) {
      window.speechSynthesis.removeEventListener?.('voiceschanged', this._boundVoicesChanged)
    }
    this.voiceListeners.clear()
  }

  _resetWatchdog(token, onEnd) {
    this._clearWatchdog()
    // Guard against browsers where SpeechSynthesis stalls without firing onend.
    this.watchdogTimer = setTimeout(() => {
      if (this.activeToken === token) {
        this.cancel()
        onEnd?.({ timedOut: true })
      }
    }, 25000)
  }

  _clearWatchdog() {
    if (this.watchdogTimer) {
      clearTimeout(this.watchdogTimer)
      this.watchdogTimer = null
    }
  }

  _splitIntoChunks(text, maxLen = 180) {
    if (text.length <= maxLen) return [text]
    const sentences = text.match(/[^.!?।\n]+[.!?।\n]?/g) || [text]
    const chunks = []
    let current = ''

    for (const sentence of sentences) {
      const trimmed = sentence.trim()
      if (!trimmed) continue
      if (current && current.length + trimmed.length + 1 > maxLen) {
        chunks.push(current)
        current = trimmed
      } else {
        current = current ? `${current} ${trimmed}` : trimmed
      }
    }
    if (current) chunks.push(current)
    return chunks
  }
}
