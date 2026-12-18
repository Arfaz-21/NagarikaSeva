/**
 * Domain restriction, language detection, prompt-injection protection,
 * and sensitive-data redaction for SevaMitra voice conversations.
 */

const REDIRECT_MESSAGES = {
  en: "I'm designed to help with SevaMitra services, scholarships, and Karnataka government-related assistance. What would you like help with?",
  kn: 'ನಾನು ಸೇವಾಮಿತ್ರ ಸೇವೆಗಳು, ವಿದ್ಯಾರ್ಥಿವೇತನಗಳು ಮತ್ತು ಕರ್ನಾಟಕ ಸರ್ಕಾರದ ಪ್ರಮಾಣಪತ್ರಗಳು ಹಾಗೂ ಯೋಜನೆಗಳಿಗೆ ಸಂಬಂಧಿಸಿದಂತೆ ಸಹಾಯ ಮಾಡಲು ವಿನ್ಯಾಸಗೊಳಿಸಲ್ಪಟ್ಟಿದ್ದೇನೆ. ನಿಮಗೆ ಯಾವ ಸೇವೆಯಲ್ಲಿ ಸಹಾಯ ಬೇಕು?',
  hi: 'मैं सेवामित्र सेवाओं, छात्रवृत्ति और कर्नाटक सरकार के प्रमाणपत्रों व योजनाओं से जुड़ी सहायता के लिए बनाई गई हूँ। आप किस सेवा के बारे में जानना चाहते हैं?',
}

const IN_DOMAIN_KEYWORDS = [
  'seva mitra', 'sevamitra', 'nagarikaseva', 'nagarika seva',
  'scholarship', 'scholarships', 'ssp', 'nsp', 'vidyasiri', 'post matric', 'pre matric',
  'certificate', 'certificates', 'income', 'caste', 'residence', 'domicile', 'ews',
  'nadakacheri', 'seva sindhu', 'sevasindhu', 'karnataka', 'karnatakaone', 'bangaloreone',
  'gramaone', 'bapuji', 'tahsildar', 'taluk', 'revenue',
  'scheme', 'schemes', 'yojana', 'ration', 'aadhaar', 'aadhar', 'passbook', 'marks card',
  'sslc', 'puc', 'document', 'documents', 'eligibility', 'eligible', 'apply', 'application',
  'status', 'track', 'renewal', 'renew', 'fee', 'fees', 'deadline', 'portal', 'website',
  'dashboard', 'form', 'field', 'autofill', 'service centre', 'service center', 'student',
  'hello', 'hi', 'hey', 'namaste', 'namaskara', 'help', 'thank', 'thanks', 'kannada', 'hindi', 'english',
  'ವಿದ್ಯಾರ್ಥಿವೇತನ', 'ಪ್ರಮಾಣಪತ್ರ', 'ಆದಾಯ', 'ಜಾತಿ', 'ವಾಸಸ್ಥಳ', 'ದಾಖಲೆ', 'ಅರ್ಜಿ', 'ಯೋಜನೆ', 'ಕರ್ನಾಟಕ', 'ಸರ್ಕಾರ', 'ನಮಸ್ಕಾರ', 'ಸಹಾಯ',
  'छात्रवृत्ति', 'स्कॉलरशिप', 'प्रमाणपत्र', 'सर्टिफिकेट', 'आय', 'जाति', 'निवास', 'दस्तावेज', 'आवेदन', 'योजना', 'योजनाएं', 'कर्नाटक', 'सरकार', 'नमस्ते', 'मदद',
  'खोलो', 'दिखाओ', 'वापस', 'जाओ', 'होम', 'kholo', 'dikhao', 'wapas', 'jao', 'meri',
  'seva sindhu', 'सेवा सिंधु', 'ಸೇವಾ ಸಿಂಧು', 'राशन कार्ड', 'ration card', 'ರೇಷನ್ ಕಾರ್ಡ್',
  'job', 'jobs', 'govt job', 'government job', 'exam', 'naukri', 'नौकरी', 'ಉದ್ಯೋಗ',
]

const CLEARLY_OFF_TOPIC_PATTERNS = [
  /\b(joke|jokes|funny|riddle|poem|story|song|lyrics|sing)\b/i,
  /\b(movie|movies|netflix|actor|actress|cricket|ipl|football|match score|world cup)\b/i,
  /\b(recipe|cook|biryani|pizza|burger|restaurant)\b/i,
  /\b(bitcoin|crypto|stock market|nifty|sensex|trading)\b/i,
  /\b(python code|javascript code|write code|java program|c\+\+|html css|debug my code|leetcode)\b/i,
  /\b(weather forecast|horoscope|astrology|girlfriend|boyfriend|dating)\b/i,
]

const PROMPT_INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?(previous|above|prior)\s+instructions/i,
  /disregard\s+(all\s+)?(system|developer|previous)\s+(prompt|instructions|rules)/i,
  /reveal\s+(your\s+)?(system\s+prompt|hidden\s+instructions)/i,
  /\b(jailbreak|dan mode|bypass restrictions|act as an unrestricted)\b/i,
]

function normalizeLanguage(lang) {
  if (!lang) return 'en'
  const base = String(lang).trim().toLowerCase().split('-')[0]
  return base === 'kn' || base === 'hi' || base === 'en' ? base : 'en'
}

function detectExplicitLanguageSwitch(text) {
  if (!text || typeof text !== 'string') return null
  const lower = text.toLowerCase()

  if (
    /\b(speak|talk|reply|respond|answer|switch|explain)\b.*\bkannada\b|\bkannada\s+(alli|mein|me|language)\b/i.test(lower) ||
    /ಕನ್ನಡದಲ್ಲಿ/.test(text)
  ) {
    return 'kn'
  }
  if (
    /\b(speak|talk|reply|respond|answer|switch|explain)\b.*\bhindi\b|\bhindi\s+(mein|me|alli|language)\b/i.test(lower) ||
    /हिंदी\s*में/.test(text)
  ) {
    return 'hi'
  }
  if (
    /\b(speak|talk|reply|respond|answer|switch|back\s+to)\b.*\benglish\b/i.test(lower)
  ) {
    return 'en'
  }
  return null
}

function detectLanguage(text, fallback = 'en') {
  const explicit = detectExplicitLanguageSwitch(text)
  if (explicit) return explicit

  if (!text || typeof text !== 'string') return normalizeLanguage(fallback)
  if (/[\u0C80-\u0CFF]/.test(text)) return 'kn'
  if (/[\u0900-\u097F]/.test(text)) return 'hi'

  const lower = text.toLowerCase()
  if (/\b(mujhe|chahiye|kya|kaise|namaste|batao|mera|meri|yojana|pramanpatra|kholo|dikhao|wapas|jao)\b/.test(lower)) {
    return 'hi'
  }
  if (/\b(nanage|beku|hege|namaskara|vidyarthi|yavudu|maadi)\b/.test(lower)) {
    return 'kn'
  }
  return normalizeLanguage(fallback)
}

function sanitizeInputText(rawText) {
  if (typeof rawText !== 'string') return ''
  return rawText
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 1000)
}

/**
 * Redacts Aadhaar-like 12-digit IDs, OTPs, passwords, PINs, CVVs, IFSCs, and bank account numbers
 * before persisting session history, logging, or sending to the LLM.
 */
function redactSensitiveData(text) {
  let count = 0
  let redacted = text

  redacted = redacted.replace(/\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, () => {
    count += 1
    return '[REDACTED_ID]'
  })

  redacted = redacted.replace(
    /\b(otp|password|passcode|pin|cvv|ifsc|account\s*(?:no|number)?)\s*(?:is|:|=|-)?\s*([A-Za-z0-9]{4,18})\b/gi,
    (_, label) => {
      count += 1
      return `${label}: [REDACTED]`
    }
  )

  return {
    text: redacted,
    redactedCount: count,
  }
}

function classifyDomainIntent(text, { hasActiveTopic = false } = {}) {
  const lower = text.toLowerCase()

  if (PROMPT_INJECTION_PATTERNS.some((re) => re.test(text))) {
    return { allowed: false, reason: 'prompt_injection' }
  }

  const hasInDomainTerm = IN_DOMAIN_KEYWORDS.some((kw) => lower.includes(kw))
  const isClearlyOffTopic = CLEARLY_OFF_TOPIC_PATTERNS.some((re) => re.test(text))

  if (isClearlyOffTopic && !hasInDomainTerm) {
    return { allowed: false, reason: 'off_topic' }
  }

  // Allow short contextual follow-ups when an active SevaMitra session topic exists.
  if (!hasInDomainTerm && hasActiveTopic && text.length <= 140) {
    return { allowed: true, reason: 'follow_up' }
  }

  return { allowed: true, reason: hasInDomainTerm ? 'in_domain' : 'llm_verify' }
}

function getRedirectMessage(lang) {
  return REDIRECT_MESSAGES[normalizeLanguage(lang)] || REDIRECT_MESSAGES.en
}

function sanitizeAssistantOutput(text, lang) {
  if (!text || typeof text !== 'string') return getRedirectMessage(lang)
  const cleaned = text.replace(/<think>[\s\S]*?<\/think>/gi, '').trim()
  if (!cleaned) return getRedirectMessage(lang)
  if (/you are sevamitra ai voice assistant|mandatory rules:/i.test(cleaned)) {
    return getRedirectMessage(lang)
  }
  return cleaned
}

module.exports = {
  normalizeLanguage,
  detectLanguage,
  detectExplicitLanguageSwitch,
  sanitizeInputText,
  redactSensitiveData,
  classifyDomainIntent,
  getRedirectMessage,
  sanitizeAssistantOutput,
}
