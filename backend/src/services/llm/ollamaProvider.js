const axios = require('axios')
const config = require('../../config/env')

class LLMProviderError extends Error {
  constructor(code, userMessage, statusCode = 503, retryable = true, detail = null) {
    super(userMessage)
    this.name = 'LLMProviderError'
    this.code = code
    this.userMessage = userMessage
    this.statusCode = statusCode
    this.retryable = retryable
    this.detail = detail
  }
}

function stripReasoningBlocks(content) {
  if (!content || typeof content !== 'string') return ''
  let cleaned = content.replace(/<think>[\s\S]*?<\/think>/gi, '')
  // Handle models/versions that emit closing </think> without an opening <think> tag
  if (/<\/think>/i.test(cleaned)) {
    cleaned = cleaned.split(/<\/think>/i).pop() || ''
  }
  return cleaned.replace(/^<think>[\s\S]*$/gi, '').trim()
}

function extractStructuredOutput(rawContent) {
  const cleaned = stripReasoningBlocks(rawContent)
  if (!cleaned) return { reply: '', rawAction: null }

  try {
    const parsed = JSON.parse(cleaned)
    if (typeof parsed?.reply === 'string') {
      const actionType = typeof parsed?.actionType === 'string' ? parsed.actionType.trim() : ''
      const actionTarget = typeof parsed?.actionTarget === 'string' ? parsed.actionTarget.trim() : ''
      return {
        reply: parsed.reply.trim(),
        rawAction: actionType ? { type: actionType, target: actionTarget } : null,
      }
    }
  } catch {
    const partialMatch = cleaned.match(/"reply"\s*:\s*"([\s\S]*?)(?:"\s*[,}]?\s*$|$)/)
    if (partialMatch?.[1]) {
      return {
        reply: partialMatch[1].replace(/\\n/g, ' ').replace(/\\"/g, '"').trim(),
        rawAction: null,
      }
    }
  }

  return { reply: cleaned, rawAction: null }
}

function isModelMatched(installedName, targetModel) {
  if (!installedName || !targetModel) return false
  const a = installedName.toLowerCase()
  const b = targetModel.toLowerCase()
  return a === b || (!b.includes(':') && a === `${b}:latest`)
}

class OllamaProvider {
  constructor(customConfig = config) {
    this.config = customConfig
  }

  _ensureConfiguredProvider() {
    if (this.config.llmProvider !== 'ollama') {
      throw new LLMProviderError(
        'UNSUPPORTED_LLM_PROVIDER',
        'Local AI provider is misconfigured. Cloud fallback is disabled for student privacy.',
        500,
        false
      )
    }
  }

  async checkHealth() {
    if (this.config.llmProvider !== 'ollama') {
      return {
        ok: false,
        provider: this.config.llmProvider,
        model: this.config.ollamaModel,
        modelInstalled: false,
        code: 'UNSUPPORTED_LLM_PROVIDER',
        message: 'Only local Ollama provider is permitted.',
      }
    }

    try {
      const response = await axios.get(`${this.config.ollamaBaseUrl}/api/tags`, {
        timeout: 3000,
      })
      const models = Array.isArray(response.data?.models) ? response.data.models : []
      const modelInstalled = models.some((m) => isModelMatched(m?.name, this.config.ollamaModel))

      return {
        ok: modelInstalled,
        provider: 'ollama',
        model: this.config.ollamaModel,
        modelInstalled,
        code: modelInstalled ? 'OK' : 'MODEL_NOT_INSTALLED',
        message: modelInstalled
          ? `Connected to local Ollama (${this.config.ollamaModel})`
          : `Local Ollama is running, but model "${this.config.ollamaModel}" is not installed. Run: ollama pull ${this.config.ollamaModel}`,
      }
    } catch (err) {
      const mapped = this._mapAxiosError(err)
      return {
        ok: false,
        provider: 'ollama',
        model: this.config.ollamaModel,
        modelInstalled: false,
        code: mapped.code,
        message: mapped.userMessage,
      }
    }
  }

  /**
   * Non-blocking warmup so qwen3:4b is preloaded into GPU VRAM when backend boots.
   */
  async warmUp() {
    if (this.config.llmProvider !== 'ollama') return
    try {
      await axios.post(
        `${this.config.ollamaBaseUrl}/api/generate`,
        {
          model: this.config.ollamaModel,
          prompt: '',
          options: { num_ctx: 2048 },
          keep_alive: '15m',
        },
        { timeout: this.config.ollamaTimeoutMs }
      )
    } catch {
      // Ignore warmup failures; regular requests surface clear errors if Ollama is offline.
    }
  }

  async chat({ messages, signal } = {}) {
    this._ensureConfiguredProvider()

    if (!Array.isArray(messages) || messages.length === 0) {
      throw new LLMProviderError('INVALID_MESSAGES', 'Conversation messages are required.', 400, false)
    }

    try {
      const response = await axios.post(
        `${this.config.ollamaBaseUrl}/api/chat`,
        {
          model: this.config.ollamaModel,
          messages,
          stream: false,
          think: false,
          format: {
            type: 'object',
            properties: {
              reply: { type: 'string' },
              actionType: { type: 'string' },
              actionTarget: { type: 'string' },
            },
            required: ['reply'],
          },
          keep_alive: '15m',
          options: {
            temperature: 0.35,
            num_predict: 260,
            num_ctx: 2048,
          },
        },
        {
          timeout: this.config.ollamaTimeoutMs,
          signal,
          headers: { 'Content-Type': 'application/json' },
        }
      )

      const rawContent = response.data?.message?.content
      const { reply: cleaned, rawAction } = extractStructuredOutput(rawContent)

      if (!cleaned) {
        throw new LLMProviderError(
          'OLLAMA_EMPTY_RESPONSE',
          'The local AI assistant returned an empty response. Please try again.',
          502,
          true
        )
      }

      return {
        content: cleaned,
        rawAction,
        provider: 'ollama',
        model: response.data?.model || this.config.ollamaModel,
      }
    } catch (err) {
      if (err instanceof LLMProviderError) throw err
      throw this._mapAxiosError(err)
    }
  }

  _mapAxiosError(err) {
    if (axios.isCancel(err) || err?.code === 'ERR_CANCELED') {
      return new LLMProviderError(
        'REQUEST_ABORTED',
        'Request was cancelled.',
        499,
        true
      )
    }

    const code = err?.code || ''
    const status = err?.response?.status
    const serverError = String(err?.response?.data?.error || err?.message || '')

    if (status === 404 || /model .* not found/i.test(serverError)) {
      return new LLMProviderError(
        'MODEL_NOT_INSTALLED',
        `Local AI model "${this.config.ollamaModel}" is not installed on this machine. Please install it with "ollama pull ${this.config.ollamaModel}" and retry.`,
        503,
        false
      )
    }

    if (code === 'ECONNABORTED' || code === 'ETIMEDOUT' || /timeout/i.test(serverError)) {
      return new LLMProviderError(
        'OLLAMA_TIMEOUT',
        'The local AI model took too long to respond. Please retry your question.',
        504,
        true
      )
    }

    if (
      code === 'ECONNREFUSED' ||
      code === 'ENOTFOUND' ||
      code === 'ECONNRESET' ||
      code === 'EAI_AGAIN' ||
      !err?.response
    ) {
      return new LLMProviderError(
        'OLLAMA_UNAVAILABLE',
        'Local AI service (Ollama) is currently unavailable. Please make sure Ollama is running locally and retry.',
        503,
        true
      )
    }

    return new LLMProviderError(
      'OLLAMA_ERROR',
      'Local AI service encountered an error processing your request. Please retry.',
      502,
      true
    )
  }
}

module.exports = {
  OllamaProvider,
  LLMProviderError,
  stripReasoningBlocks,
}
