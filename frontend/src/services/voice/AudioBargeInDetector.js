/**
 * Local browser Voice Activity Detection (VAD) for automatic barge-in while TTS is speaking.
 * Uses echoCancellation + noiseSuppression + sustained RMS energy threshold
 * so ambient noise or brief speaker bleed does not cause false interruptions.
 */

export class AudioBargeInDetector {
  constructor({
    rmsThreshold = 0.05,
    consecutiveFramesRequired = 2,
    gracePeriodMs = 250,
    pollIntervalMs = 40,
  } = {}) {
    this.rmsThreshold = rmsThreshold
    this.consecutiveFramesRequired = consecutiveFramesRequired
    this.gracePeriodMs = gracePeriodMs
    this.pollIntervalMs = pollIntervalMs

    this.stream = null
    this.audioContext = null
    this.analyser = null
    this.timer = null
    this.active = false
    this.consecutiveHits = 0
    this.startedAt = 0
  }

  static isSupported() {
    return (
      typeof window !== 'undefined' &&
      typeof navigator !== 'undefined' &&
      Boolean(navigator.mediaDevices?.getUserMedia) &&
      Boolean(window.AudioContext || window.webkitAudioContext)
    )
  }

  async start(onSpeechDetected) {
    if (!AudioBargeInDetector.isSupported() || typeof onSpeechDetected !== 'function') {
      return false
    }

    this.stop()

    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      })

      const AudioCtx = window.AudioContext || window.webkitAudioContext
      this.audioContext = new AudioCtx()
      if (this.audioContext.state === 'suspended') {
        await this.audioContext.resume()
      }

      const source = this.audioContext.createMediaStreamSource(this.stream)
      this.analyser = this.audioContext.createAnalyser()
      this.analyser.fftSize = 512
      source.connect(this.analyser)

      const buffer = new Float32Array(this.analyser.fftSize)
      this.active = true
      this.consecutiveHits = 0
      this.startedAt = Date.now()

      this.timer = setInterval(() => {
        if (!this.active || !this.analyser) return
        if (Date.now() - this.startedAt < this.gracePeriodMs) return

        this.analyser.getFloatTimeDomainData(buffer)
        let sumSq = 0
        for (let i = 0; i < buffer.length; i += 1) {
          sumSq += buffer[i] * buffer[i]
        }
        const rms = Math.sqrt(sumSq / buffer.length)

        if (rms >= this.rmsThreshold) {
          this.consecutiveHits += 1
          if (this.consecutiveHits >= this.consecutiveFramesRequired) {
            this.stop()
            onSpeechDetected()
          }
        } else {
          this.consecutiveHits = 0
        }
      }, this.pollIntervalMs)

      return true
    } catch {
      this.stop()
      return false
    }
  }

  stop() {
    this.active = false
    this.consecutiveHits = 0

    if (this.timer) {
      clearInterval(this.timer)
      this.timer = null
    }
    if (this.stream) {
      try {
        this.stream.getTracks().forEach((t) => t.stop())
      } catch {
        // Ignore track stop errors
      }
      this.stream = null
    }
    if (this.audioContext) {
      try {
        this.audioContext.close()
      } catch {
        // Ignore close errors
      }
      this.audioContext = null
    }
    this.analyser = null
  }
}
