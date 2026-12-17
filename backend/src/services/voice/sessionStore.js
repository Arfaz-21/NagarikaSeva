const crypto = require('crypto')
const config = require('../../config/env')

const VALID_SESSION_ID = /^[a-zA-Z0-9_-]{8,80}$/

class VoiceSessionStore {
  constructor({ ttlMs = config.sessionTtlMs, maxTurns = config.maxHistoryTurns } = {}) {
    this.ttlMs = ttlMs
    this.maxTurns = maxTurns
    this.sessions = new Map()
  }

  resolveSessionId(candidateId) {
    if (typeof candidateId === 'string' && VALID_SESSION_ID.test(candidateId.trim())) {
      return candidateId.trim()
    }
    return crypto.randomUUID()
  }

  getOrCreate(candidateId) {
    this.pruneExpired()
    const sessionId = this.resolveSessionId(candidateId)
    const now = Date.now()
    let session = this.sessions.get(sessionId)

    if (!session || now - session.updatedAt > this.ttlMs) {
      session = {
        id: sessionId,
        language: 'en',
        currentTopic: null,
        pageContext: null,
        formDraft: {},
        history: [],
        createdAt: now,
        updatedAt: now,
      }
      this.sessions.set(sessionId, session)
    } else {
      session.updatedAt = now
    }

    return session
  }

  appendTurn(sessionId, userContent, assistantContent, { language, topic, pageContext } = {}) {
    const session = this.getOrCreate(sessionId)
    if (language) session.language = language
    if (topic) session.currentTopic = topic
    if (pageContext !== undefined) session.pageContext = pageContext

    session.history.push(
      { role: 'user', content: userContent },
      { role: 'assistant', content: assistantContent }
    )

    const maxMessages = this.maxTurns * 2
    if (session.history.length > maxMessages) {
      session.history = session.history.slice(-maxMessages)
    }

    session.updatedAt = Date.now()
    return session
  }

  delete(candidateId) {
    if (typeof candidateId !== 'string') return false
    return this.sessions.delete(candidateId.trim())
  }

  pruneExpired() {
    const now = Date.now()
    for (const [id, session] of this.sessions.entries()) {
      if (now - session.updatedAt > this.ttlMs) {
        this.sessions.delete(id)
      }
    }
  }
}

module.exports = {
  VoiceSessionStore,
}
