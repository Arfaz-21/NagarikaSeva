const path = require('path')
const dotenv = require('dotenv')

dotenv.config({ path: path.resolve(__dirname, '../../../backend/.env') })
// Fallback if process started from backend/
dotenv.config()

function parsePositiveInt(value, fallback) {
  const parsed = Number.parseInt(value, 10)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback
}

function validateUrl(rawUrl, fallback) {
  try {
    const parsed = new URL(rawUrl || fallback)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return fallback
    }
    return parsed.origin
  } catch {
    return fallback
  }
}

const config = {
  port: parsePositiveInt(process.env.PORT, 3000),
  nodeEnv: process.env.NODE_ENV || 'development',
  frontendOrigin: process.env.FRONTEND_ORIGIN || 'http://localhost:5173',
  llmProvider: (process.env.LLM_PROVIDER || 'ollama').trim().toLowerCase(),
  ollamaBaseUrl: validateUrl(process.env.OLLAMA_BASE_URL, 'http://127.0.0.1:11434'),
  ollamaModel: (process.env.OLLAMA_MODEL || 'qwen3:4b').trim(),
  ollamaTimeoutMs: parsePositiveInt(process.env.OLLAMA_TIMEOUT_MS, 65000),
  sessionTtlMs: parsePositiveInt(process.env.VOICE_SESSION_TTL_MS, 30 * 60 * 1000),
  maxHistoryTurns: parsePositiveInt(process.env.VOICE_MAX_HISTORY_TURNS, 10),
  rateLimitWindowMs: parsePositiveInt(process.env.VOICE_RATE_LIMIT_WINDOW_MS, 60 * 1000),
  rateLimitMaxRequests: parsePositiveInt(process.env.VOICE_RATE_LIMIT_MAX_REQUESTS, 30),
}

module.exports = config
