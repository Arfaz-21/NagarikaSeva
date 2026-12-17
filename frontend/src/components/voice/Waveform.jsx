import { VOICE_STATES } from '../../services/voice/voiceConfig'

const BAR_CONFIG = [
  { height: 14, delay: 0 },
  { height: 26, delay: 100 },
  { height: 38, delay: 180 },
  { height: 22, delay: 80 },
  { height: 42, delay: 140 },
  { height: 28, delay: 220 },
  { height: 34, delay: 60 },
  { height: 20, delay: 160 },
  { height: 14, delay: 240 },
]

export default function Waveform({ isListening = false, state }) {
  const effectiveState = state || (isListening ? VOICE_STATES.LISTENING : VOICE_STATES.IDLE)
  const isAnimating =
    effectiveState === VOICE_STATES.LISTENING ||
    effectiveState === VOICE_STATES.SPEAKING ||
    effectiveState === VOICE_STATES.PROCESSING

  const barColor =
    effectiveState === VOICE_STATES.SPEAKING
      ? 'bg-emerald-500'
      : effectiveState === VOICE_STATES.LISTENING
        ? 'bg-primary-600'
        : effectiveState === VOICE_STATES.PROCESSING
          ? 'bg-amber-500'
          : effectiveState === VOICE_STATES.ERROR || effectiveState === VOICE_STATES.DISCONNECTED
            ? 'bg-red-400'
            : 'bg-gray-300'

  return (
    <div
      className="flex items-center justify-center gap-1.5 h-12"
      aria-hidden="true"
    >
      {BAR_CONFIG.map((bar, i) => {
        const animClass = !isAnimating
          ? ''
          : i % 2 === 0
            ? 'animate-pulse-bar'
            : 'animate-pulse-bar-delayed'

        const heightPx =
          effectiveState === VOICE_STATES.SPEAKING
            ? bar.height
            : effectiveState === VOICE_STATES.LISTENING
              ? Math.max(12, Math.round(bar.height * 0.85))
              : effectiveState === VOICE_STATES.PROCESSING
                ? 14
                : 6

        return (
          <div
            key={i}
            className={`w-1.5 rounded-full transition-all duration-300 ease-in-out ${barColor} ${animClass}`}
            style={{
              height: `${heightPx}px`,
              animationDelay: `${bar.delay}ms`,
            }}
          />
        )
      })}
    </div>
  )
}
