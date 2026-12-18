import { Loader2, Mic, MicOff, Volume2, AlertTriangle, WifiOff } from 'lucide-react'
import { VOICE_STATES } from '../../services/voice/voiceConfig'

export default function VoiceButton({
  isActive = false,
  isListening = false,
  isMuted = false,
  isOpen = false,
  state,
  onClick,
}) {
  const effectiveState = state || (isListening ? VOICE_STATES.LISTENING : VOICE_STATES.IDLE)

  const getButtonStyles = () => {
    if (effectiveState === VOICE_STATES.LISTENING) {
      return 'bg-red-600 text-white ring-4 ring-red-200 animate-pulse'
    }
    if (effectiveState === VOICE_STATES.SPEAKING) {
      return 'bg-emerald-600 text-white ring-4 ring-emerald-200'
    }
    if (effectiveState === VOICE_STATES.PROCESSING) {
      return 'bg-amber-500 text-white ring-4 ring-amber-200'
    }
    if (effectiveState === VOICE_STATES.ERROR || effectiveState === VOICE_STATES.DISCONNECTED) {
      return 'bg-red-500 text-white ring-4 ring-red-100'
    }
    if (isActive || isOpen) {
      return 'bg-primary-700 text-white ring-4 ring-primary-200'
    }
    return 'bg-primary-600 text-white hover:bg-primary-700'
  }

  const renderIcon = () => {
    if (effectiveState === VOICE_STATES.PROCESSING) {
      return <Loader2 className="w-6 h-6 animate-spin" />
    }
    if (effectiveState === VOICE_STATES.SPEAKING) {
      return <Volume2 className="w-6 h-6" />
    }
    if (effectiveState === VOICE_STATES.DISCONNECTED) {
      return <WifiOff className="w-6 h-6" />
    }
    if (effectiveState === VOICE_STATES.ERROR) {
      return <AlertTriangle className="w-6 h-6" />
    }
    if (isMuted && isActive) {
      return <MicOff className="w-6 h-6" />
    }
    return <Mic className="w-6 h-6" />
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={isOpen ? 'Toggle SevaMitra Voice Assistant panel' : 'Open SevaMitra Voice Assistant'}
      title="SevaMitra Voice Assistant"
      className={`relative w-14 h-14 rounded-full flex items-center justify-center transition-all duration-300 shadow-xl focus:outline-none focus:ring-4 focus:ring-primary-300 ${getButtonStyles()}`}
    >
      {renderIcon()}
      {isActive && effectiveState === VOICE_STATES.LISTENING && (
        <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 bg-red-400 border-2 border-white rounded-full animate-ping" />
      )}
    </button>
  )
}
