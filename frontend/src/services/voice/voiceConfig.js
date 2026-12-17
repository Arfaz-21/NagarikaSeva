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
  en: 'Hello! Welcome to Jan Setu. I can help you discover scholarships, understand Karnataka government certificates and services, check required documents, and guide you through the website. You can speak to me in English, Kannada, or Hindi. How can I help you today?',
  kn: 'ನಮಸ್ಕಾರ! ಜನ ಸೇತುಗೆ ಸ್ವಾಗತ. ವಿದ್ಯಾರ್ಥಿವೇತನಗಳನ್ನು ಹುಡುಕಲು, ಕರ್ನಾಟಕ ಸರ್ಕಾರದ ಪ್ರಮಾಣಪತ್ರಗಳು ಮತ್ತು ಸೇವೆಗಳನ್ನು ತಿಳಿಯಲು, ಅಗತ್ಯ ದಾಖಲೆಗಳನ್ನು ಪರಿಶೀಲಿಸಲು ಮತ್ತು ವೆಬ್‌ಸೈಟ್ ಬಳಸಲು ನಾನು ನಿಮಗೆ ಸಹಾಯ ಮಾಡಬಲ್ಲೆ. ನೀವು ಕನ್ನಡ, ಇಂಗ್ಲಿಷ್ ಅಥವಾ ಹಿಂದಿಯಲ್ಲಿ ಮಾತನಾಡಬಹುದು. ಇಂದು ನಿಮಗೆ ಹೇಗೆ ಸಹಾಯ ಮಾಡಲಿ?',
  hi: 'नमस्ते! जन सेतु में आपका स्वागत है। मैं आपको छात्रवृत्ति खोजने, कर्नाटक सरकार के प्रमाणपत्रों और सेवाओं को समझने, आवश्यक दस्तावेज़ जांचने और वेबसाइट उपयोग करने में मदद कर सकती हूँ। आप मुझसे हिंदी, कन्नड़ या अंग्रेज़ी में बात कर सकते हैं। आज मैं आपकी क्या सहायता करूँ?',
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
