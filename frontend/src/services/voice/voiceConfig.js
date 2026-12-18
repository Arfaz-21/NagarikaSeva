/**
 * Voice Core configuration, states, language metadata, and privacy helpers.
 * Phase A uses browser Web Speech APIs with explicit runtime capability detection.
 */

export const VOICE_STATES = {
  IDLE: 'idle',
  LISTENING: 'listening',
  PROCESSING: 'processing',
  SPEAKING: 'speaking',
  INTERRUPTED: 'interrupted',
  ERROR: 'error',
  DISCONNECTED: 'disconnected',
}

export const VOICE_LANGUAGES = {
  en: {
    code: 'en',
    bcp47: 'en-IN',
    label: 'English',
    nativeLabel: 'English',
    fallbackCodes: ['en-IN', 'en-GB', 'en-US', 'en'],
  },
  kn: {
    code: 'kn',
    bcp47: 'kn-IN',
    label: 'Kannada',
    nativeLabel: 'ಕನ್ನಡ',
    fallbackCodes: ['kn-IN', 'kn'],
  },
  hi: {
    code: 'hi',
    bcp47: 'hi-IN',
    label: 'Hindi',
    nativeLabel: 'हिन्दी',
    fallbackCodes: ['hi-IN', 'hi'],
  },
}

export const VOICE_GREETINGS = {
  en: "Hi! I'm SevaMitra. How can I help you today?",
  kn: 'ನಮಸ್ಕಾರ! ನಾನು ಸೇವಾಮಿತ್ರ. ನಿಮಗೆ ಹೇಗೆ ಸಹಾಯ ಮಾಡಲಿ?',
  hi: 'नमस्ते! मैं सेवामित्र हूँ। आज मैं आपकी क्या मदद करूँ?',
}

/**
 * Normalize app/user language code into one of 'en', 'kn', 'hi'.
 */
export function normalizeLanguageCode(lang) {
  if (!lang) return 'en'
  const base = String(lang).toLowerCase().split('-')[0]
  return VOICE_LANGUAGES[base] ? base : 'en'
}

/**
 * Detect script-based language from user text so mixed/switched messages
 * respond in the matching language when clearly written in Kannada or Hindi.
 */
export function detectLanguageFromText(text, fallbackLang = 'en') {
  if (!text || typeof text !== 'string') return normalizeLanguageCode(fallbackLang)
  if (/[\u0C80-\u0CFF]/.test(text)) return 'kn'
  if (/[\u0900-\u097F]/.test(text)) return 'hi'

  const lower = text.toLowerCase()
  const hindiRomanHints = /\b(mujhe|chahiye|kya|kaise|namaste|batao|mera|yojana|pramanpatra)\b/
  if (hindiRomanHints.test(lower)) return 'hi'

  const kannadaRomanHints = /\b(nanage|beku|hege|namaskara|vidyarthi|pramanapatra|yavudu)\b/
  if (kannadaRomanHints.test(lower)) return 'kn'

  return normalizeLanguageCode(fallbackLang)
}

/**
 * Lightweight client-side check to warn users before sending or dictating
 * sensitive identifiers (Aadhaar, OTPs, bank account numbers).
 */
export function containsSensitiveDataHint(text) {
  if (!text) return false
  const cleaned = text.replace(/\s+/g, '')
  const aadhaarPattern = /\b\d{4}\s?\d{4}\s?\d{4}\b/
  const sensitiveKeywords = /\b(aadhaar|aadhar|otp|password|pin|ifsc|cvv|bank account)\b/i
  return aadhaarPattern.test(text) || /\d{12}/.test(cleaned) || sensitiveKeywords.test(text)
}

export const WAKE_PHRASES = [
  'hey sevamitra', 'sevamitra', 'hey seva mitra', 'seva mitra',
  'ಸೇವಾಮಿತ್ರ', 'ಸೇವಾ ಮಿತ್ರ', 'सेवामित्र', 'सेवा मित्र',
]

/**
 * Normalize case, whitespace, and punctuation to detect configured wake phrases
 * and extract any trailing command in the same utterance.
 */
export function matchWakePhrase(transcript, phrases = WAKE_PHRASES) {
  if (!transcript || typeof transcript !== 'string') {
    return { matched: false, phrase: null, remainder: '' }
  }
  // Match only the prefix. Keep the command's script, punctuation and numbers intact.
  const words = [...transcript.matchAll(/[\p{L}\p{M}\p{N}]+/gu)]

  for (const rawPhrase of phrases) {
    const phrase = String(rawPhrase).toLowerCase().trim()
    if (!phrase) continue
    const parts = phrase.split(/\s+/)
    if (parts.every((part, i) => words[i]?.[0].toLowerCase() === part)) {
      const remainder = transcript.slice(words[parts.length]?.index ?? transcript.length).trim()
      return { matched: true, phrase, remainder }
    }
  }

  return { matched: false, phrase: null, remainder: transcript.trim() }
}
