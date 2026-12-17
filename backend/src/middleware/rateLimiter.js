const config = require('../config/env')

function createRateLimiter({
  windowMs = config.rateLimitWindowMs,
  maxRequests = config.rateLimitMaxRequests,
} = {}) {
  const hits = new Map()

  return function rateLimiter(req, res, next) {
    const key = req.ip || req.socket?.remoteAddress || 'local'
    const now = Date.now()
    const cutoff = now - windowMs

    const timestamps = (hits.get(key) || []).filter((ts) => ts > cutoff)
    if (timestamps.length >= maxRequests) {
      return res.status(429).json({
        error: 'Too many voice requests. Please wait a moment and try again.',
        code: 'RATE_LIMITED',
        retryable: true,
      })
    }

    timestamps.push(now)
    hits.set(key, timestamps)

    // Periodic lightweight cleanup when map grows
    if (hits.size > 500) {
      for (const [k, list] of hits.entries()) {
        if (list.every((ts) => ts <= cutoff)) {
          hits.delete(k)
        }
      }
    }

    return next()
  }
}

module.exports = {
  createRateLimiter,
}
