import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Hand,
  HelpCircle,
  Loader2,
  MapPin,
  Maximize2,
  Mic,
  MicOff,
  Minimize2,
  PhoneOff,
  RotateCcw,
  Send,
  Sparkles,
  User,
  Volume2,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { useWebsiteContext } from '../../context/WebsiteContext'
import { voiceAPI } from '../../services/api'
import { executeVoiceAction } from '../../services/voice/actionExecutor'
import { VoiceSessionManager } from '../../services/voice/VoiceSessionManager'
import { VOICE_LANGUAGES, VOICE_STATES } from '../../services/voice/voiceConfig'
import VoiceButton from './VoiceButton'
import Waveform from './Waveform'

const STATE_BADGE_MAP = {
  [VOICE_STATES.IDLE]: { label: 'Idle', dot: 'bg-gray-400', badge: 'bg-gray-100 text-gray-700' },
  [VOICE_STATES.LISTENING]: { label: 'Listening', dot: 'bg-red-500 animate-pulse', badge: 'bg-red-50 text-red-700' },
  [VOICE_STATES.PROCESSING]: { label: 'Processing', dot: 'bg-amber-500 animate-pulse', badge: 'bg-amber-50 text-amber-700' },
  [VOICE_STATES.SPEAKING]: { label: 'Speaking', dot: 'bg-emerald-500 animate-pulse', badge: 'bg-emerald-50 text-emerald-700' },
  [VOICE_STATES.INTERRUPTED]: { label: 'Interrupted', dot: 'bg-orange-500', badge: 'bg-orange-50 text-orange-700' },
  [VOICE_STATES.ERROR]: { label: 'Error', dot: 'bg-red-600', badge: 'bg-red-50 text-red-700' },
  [VOICE_STATES.DISCONNECTED]: { label: 'Disconnected', dot: 'bg-slate-500', badge: 'bg-slate-100 text-slate-700' },
}

function formatBackendError(err) {
  if (err?.name === 'CanceledError' || err?.code === 'ERR_CANCELED') {
    const abortErr = new Error('Request cancelled.')
    abortErr.name = 'AbortError'
    abortErr.code = 'ERR_CANCELED'
    return abortErr
  }

  const data = err?.response?.data
  if (data?.error) {
    const mapped = new Error(data.error)
    mapped.code = data.code || 'VOICE_CHAT_ERROR'
    mapped.retryable = data.retryable !== false
    return mapped
  }

  const networkErr = new Error(
    'Unable to reach the SevaMitra backend server. Make sure the backend is running and retry.'
  )
  networkErr.code = 'BACKEND_UNREACHABLE'
  networkErr.retryable = true
  return networkErr
}

export default function VoiceChat({ floating = true }) {
  const { language: appLanguage } = useApp()
  const navigate = useNavigate()
  const {
    contextState,
    getContextPayload,
    syncContext,
    activeActionCard,
    setActiveActionCard,
    dismissActionCard,
  } = useWebsiteContext()

  const getContextRef = useRef(getContextPayload)
  getContextRef.current = getContextPayload
  const actionDepsRef = useRef({ navigate, syncContext, setActiveActionCard })
  actionDepsRef.current = { navigate, syncContext, setActiveActionCard }

  const managerRef = useRef(null)
  const messagesEndRef = useRef(null)

  if (!managerRef.current) {
    managerRef.current = new VoiceSessionManager({
      initialLanguage: appLanguage || 'en',
      getPageContext: () => getContextRef.current(),
      onAction: (action) => executeVoiceAction(action, actionDepsRef.current),
      healthChecker: async () => {
        try {
          const res = await voiceAPI.health()
          return res.data
        } catch (err) {
          if (err?.response?.data) return err.response.data
          throw formatBackendError(err)
        }
      },
      onClearSession: (sessionId) => {
        voiceAPI.clearSession(sessionId).catch(() => { })
      },
      responder: async (text, { language, sessionId, context, signal }) => {
        try {
          const res = await voiceAPI.chat(text, context, {
            sessionId,
            language,
            signal,
          })
          return {
            text: res.data?.reply || res.data?.answer || '',
            language: res.data?.language || language,
            provider: res.data?.provider,
            model: res.data?.model,
            sensitiveRedacted: res.data?.sensitiveRedacted,
            groundedServices: res.data?.groundedServices || [],
            serviceGuidance: res.data?.serviceGuidance || null,
            scholarshipPreview: res.data?.scholarshipPreview || null,
            suggestedAction: res.data?.suggestedAction || null,
          }
        } catch (err) {
          throw formatBackendError(err)
        }
      },
    })
  }

  const [snapshot, setSnapshot] = useState(() => managerRef.current.getSnapshot())
  const [isOpen, setIsOpen] = useState(!floating)
  const [isExpanded, setIsExpanded] = useState(false)
  const [textInput, setTextInput] = useState('')
  const [showPrivacyHelp, setShowPrivacyHelp] = useState(false)
  const [proactiveDismissed, setProactiveDismissed] = useState(false)
  const [centreDistrict, setCentreDistrict] = useState('')
  const [centreStatus, setCentreStatus] = useState('')

  useEffect(() => {
    const manager = managerRef.current
    manager.onStateChange = (nextSnapshot) => {
      setSnapshot(nextSnapshot)
    }
    setSnapshot(manager.getSnapshot())
    manager.checkBackendHealth()

    return () => {
      manager.destroy()
    }
  }, [])

  useEffect(() => {
    if (!snapshot.sessionActive && appLanguage) {
      managerRef.current.setLanguage(appLanguage)
    }
  }, [appLanguage, snapshot.sessionActive])

  useEffect(() => {
    const handleOpenVoice = (event) => {
      setIsOpen(true)
      const shouldAutoStart = event?.detail?.autoStart !== false
      if (shouldAutoStart && !managerRef.current.sessionActive) {
        managerRef.current.startSession()
      }
    }
    window.addEventListener('jansetu:open-voice', handleOpenVoice)
    return () => window.removeEventListener('jansetu:open-voice', handleOpenVoice)
  }, [])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [snapshot.messages, snapshot.interimTranscript, isOpen])

  const handleFloatingToggle = () => {
    if (!isOpen) {
      setIsOpen(true)
      if (!snapshot.sessionActive) {
        managerRef.current.startSession()
      } else {
        managerRef.current.checkBackendHealth()
      }
    } else {
      setIsOpen(false)
    }
  }

  const handleStartOrResume = () => {
    if (!snapshot.sessionActive) {
      managerRef.current.startSession()
    } else if (snapshot.isMuted) {
      managerRef.current.toggleMute()
    }
  }

  const handleSendText = async () => {
    const trimmed = textInput.trim()
    if (!trimmed) return
    setTextInput('')
    await managerRef.current.submitText(trimmed)
  }

  const handleUseLocationForCentres = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setCentreStatus('Geolocation unavailable. Enter your district or taluk below.')
      return
    }
    setCentreStatus('Requesting location permission…')
    navigator.geolocation.getCurrentPosition(
      async () => {
        try {
          const res = await voiceAPI.findCentres({
            serviceId: activeActionCard?.payload?.serviceId || null,
            hasCoordinates: true,
          })
          setActiveActionCard({
            ...activeActionCard,
            payload: {
              ...activeActionCard.payload,
              centres: res.data.centres.map((c) => `${c.name} — ${c.note}`),
              note: res.data.disclaimer,
            },
          })
          setCentreStatus(res.data.locationUsed)
        } catch {
          setCentreStatus('Could not fetch centres. Enter district/taluk below.')
        }
      },
      () => {
        setCentreStatus('Location permission denied. Enter your district or taluk below:')
      },
      { timeout: 6000 }
    )
  }

  const handleSearchCentresByDistrict = async () => {
    const q = centreDistrict.trim()
    if (!q) return
    try {
      const res = await voiceAPI.findCentres({
        serviceId: activeActionCard?.payload?.serviceId || null,
        district: q,
      })
      setActiveActionCard({
        ...activeActionCard,
        payload: {
          ...activeActionCard.payload,
          centres: res.data.centres.map((c) => `${c.name} — ${c.note}`),
          note: res.data.disclaimer,
        },
      })
      setCentreStatus(`Showing centres for ${res.data.locationUsed}`)
    } catch {
      setCentreStatus('Unable to search centres right now.')
    }
  }

  const proactiveTip =
    proactiveDismissed || !snapshot.sessionActive
      ? null
      : contextState.page === '/certificates'
        ? {
          text: 'My Certificates shows dates confirmed in ScholarEase. Open a reminder to see the guide.',
          prompt: 'How do I apply for an income certificate?',
        }
        : contextState.page === '/scholarship'
          ? {
            text: 'Tip: Ask me to check your scholarship eligibility or required documents.',
            prompt: 'Find scholarships for me',
          }
          : null

  const stateMeta = STATE_BADGE_MAP[snapshot.state] || STATE_BADGE_MAP[VOICE_STATES.IDLE]
  const canInterrupt =
    snapshot.sessionActive &&
    (snapshot.state === VOICE_STATES.SPEAKING || snapshot.state === VOICE_STATES.PROCESSING)
  const currentLangCapabilities = snapshot.capabilities.languages[snapshot.language]

  const assistantStatusText = !snapshot.capabilities.isOnline
    ? snapshot.llmStatus.ok
      ? 'No internet • Text mode ready'
      : 'Offline'
    : !snapshot.llmStatus.checked
      ? 'SevaMitra Assistant • Connecting…'
      : snapshot.llmStatus.ok
        ? 'SevaMitra Assistant • Ready'
        : 'SevaMitra Assistant • Unavailable'

  const panelContent = (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-2xl flex flex-col overflow-hidden h-full">
      {/* Header */}
      <div className="bg-gradient-to-r from-primary-600 to-primary-700 text-white px-4 py-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 bg-white/15 rounded-full flex items-center justify-center flex-shrink-0">
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold truncate">SevaMitra Voice</h3>
              <span
                className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium ${stateMeta.badge}`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${stateMeta.dot}`} />
                {stateMeta.label}
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-primary-100 mt-0.5">
              {snapshot.capabilities.isOnline && snapshot.llmStatus.ok ? (
                <Wifi className="w-3 h-3 text-emerald-300 flex-shrink-0" />
              ) : (
                <WifiOff className="w-3 h-3 text-amber-300 flex-shrink-0" />
              )}
              <span className="truncate">{assistantStatusText}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setShowPrivacyHelp((v) => !v)}
            title="Privacy & help"
            aria-label="Toggle privacy and help info"
            className="p-1.5 rounded-lg hover:bg-white/15 text-white transition-colors"
          >
            <HelpCircle className="w-4 h-4" />
          </button>
          {floating && (
            <button
              type="button"
              onClick={() => setIsExpanded((v) => !v)}
              title={isExpanded ? 'Compact size' : 'Expand view'}
              aria-label={isExpanded ? 'Compact voice panel' : 'Expand voice panel'}
              className="hidden sm:inline-flex p-1.5 rounded-lg hover:bg-white/15 text-white transition-colors"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
          )}
          {snapshot.sessionActive && (
            <button
              type="button"
              onClick={() => managerRef.current.endSession()}
              title="End voice session"
              aria-label="End voice session"
              className="p-1.5 rounded-lg bg-red-500/90 hover:bg-red-600 text-white transition-colors"
            >
              <PhoneOff className="w-4 h-4" />
            </button>
          )}
          {floating && (
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              title="Minimize panel"
              aria-label="Minimize voice panel"
              className="p-1.5 rounded-lg hover:bg-white/15 text-white transition-colors"
            >
              <Minimize2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Language Selector */}
      <div className="px-3 py-2 bg-gray-50 border-b border-gray-200 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 flex-wrap">
          {Object.values(VOICE_LANGUAGES).map((lang) => {
            const active = snapshot.language === lang.code
            const voiceInfo = snapshot.capabilities.languages[lang.code]
            const ttsMissing = voiceInfo?.voicesLoaded && !voiceInfo?.supported && lang.code !== 'en'

            return (
              <button
                key={lang.code}
                type="button"
                onClick={() => managerRef.current.setLanguage(lang.code)}
                title={
                  ttsMissing
                    ? `${lang.label}: speech output voice unavailable in this browser (text works)`
                    : `${lang.label} (${lang.bcp47})`
                }
                className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors flex items-center gap-1 ${active
                  ? 'bg-primary-600 text-white'
                  : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-100'
                  }`}
              >
                <span>{lang.nativeLabel}</span>
                {ttsMissing && (
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${active ? 'bg-amber-300' : 'bg-amber-500'}`}
                    aria-label="Voice output unavailable"
                  />
                )}
              </button>
            )
          })}
        </div>
        <span className="text-[11px] text-gray-500 whitespace-nowrap">
          {VOICE_LANGUAGES[snapshot.language]?.bcp47}
        </span>
      </div>

      {/* Optional Privacy & Help Info (hidden by default) */}
      {showPrivacyHelp && (
        <div className="px-4 py-2.5 bg-slate-50 border-b border-gray-200 text-gray-700 text-xs flex items-start gap-2">
          <p className="flex-1 leading-relaxed">
            Browser voice recognition may use your browser/OS speech service. Please avoid dictating Aadhaar numbers, bank details, passwords, or OTPs — use text input for sensitive details.
          </p>
          <button
            type="button"
            onClick={() => setShowPrivacyHelp(false)}
            aria-label="Close privacy info"
            className="text-gray-500 hover:text-gray-800 p-0.5"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Capability / Error / Status Alert */}
      {(snapshot.errorMessage ||
        snapshot.statusNotice ||
        (snapshot.llmStatus.checked && !snapshot.llmStatus.ok) ||
        (currentLangCapabilities?.voicesLoaded &&
          !currentLangCapabilities?.supported &&
          snapshot.language !== 'en')) && (
          <div
            className={`px-3 py-2 text-xs border-b flex items-start justify-between gap-2 ${snapshot.errorMessage
              ? 'bg-red-50 border-red-200 text-red-800'
              : 'bg-blue-50 border-blue-200 text-blue-800'
              }`}
          >
            <div className="flex items-start gap-2 flex-1 min-w-0">
              <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <p className="leading-snug">
                {snapshot.errorMessage ||
                  snapshot.statusNotice ||
                  (!snapshot.llmStatus.ok && snapshot.llmStatus.message) ||
                  currentLangCapabilities?.reason}
              </p>
            </div>
            {snapshot.lastErrorCanRetry && (
              <button
                type="button"
                onClick={() => managerRef.current.retryLastMessage()}
                className="px-2 py-1 rounded bg-red-600 hover:bg-red-700 text-white text-[11px] font-medium flex items-center gap-1 flex-shrink-0"
              >
                <RotateCcw className="w-3 h-3" />
                Retry
              </button>
            )}
          </div>
        )}

      {/* Live Voice Stage */}
      <div className="px-4 py-3 bg-slate-50 border-b border-gray-200 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <Waveform state={snapshot.state} isListening={snapshot.state === VOICE_STATES.LISTENING} />
          <div className="min-w-0 flex-1">
            {snapshot.state === VOICE_STATES.LISTENING && (
              <p className="text-xs text-gray-700 truncate">
                {snapshot.interimTranscript ? (
                  <span className="italic text-primary-700">“{snapshot.interimTranscript}”</span>
                ) : (
                  'Listening… speak in English, ಕನ್ನಡ, or हिन्दी'
                )}
              </p>
            )}
            {snapshot.state === VOICE_STATES.SPEAKING && (
              <p className="text-xs font-medium text-emerald-700 flex items-center gap-1.5">
                <Volume2 className="w-3.5 h-3.5 flex-shrink-0" />
                <span>Speaking… tap Interrupt anytime</span>
              </p>
            )}
            {snapshot.state === VOICE_STATES.PROCESSING && (
              <p className="text-xs font-medium text-amber-700 flex items-center gap-1.5">
                <Loader2 className="w-3.5 h-3.5 animate-spin flex-shrink-0" />
                <span>Thinking with local Ollama…</span>
              </p>
            )}
            {(snapshot.state === VOICE_STATES.IDLE ||
              snapshot.state === VOICE_STATES.INTERRUPTED ||
              snapshot.state === VOICE_STATES.ERROR ||
              snapshot.state === VOICE_STATES.DISCONNECTED) && (
                <p className="text-xs text-gray-600 truncate">
                  {!snapshot.sessionActive
                    ? 'Click Start Voice or type below'
                    : snapshot.isMuted
                      ? 'Microphone muted — tap Unmute or type'
                      : 'Ready'}
                </p>
              )}
          </div>
        </div>

        {canInterrupt && (
          <button
            type="button"
            onClick={() => managerRef.current.interrupt()}
            className="px-2.5 py-1.5 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-medium flex items-center gap-1 flex-shrink-0 shadow-sm transition-colors"
          >
            <Hand className="w-3.5 h-3.5" />
            Interrupt
          </button>
        )}
      </div>

      {/* Conversation History / Captions */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-white min-h-[180px]">
        {snapshot.messages.map((msg) => {
          const isUser = msg.role === 'user'
          return (
            <div
              key={msg.id}
              className={`flex ${isUser ? 'justify-end' : 'justify-start'} gap-2`}
            >
              {!isUser && (
                <div className="w-7 h-7 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <Sparkles className="w-3.5 h-3.5" />
                </div>
              )}

              <div
                className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${isUser
                  ? 'bg-primary-600 text-white rounded-br-sm'
                  : 'bg-gray-100 text-gray-800 rounded-bl-sm'
                  }`}
              >
                <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                {!isUser && msg.serviceGuidance && (
                  <div className="mt-3 space-y-3 text-xs">
                    {msg.serviceGuidance.requiredDocuments?.length > 0 && (
                      <details className="bg-white rounded-lg border border-gray-200 p-2.5">
                        <summary className="cursor-pointer font-semibold text-primary-900">Required documents</summary>
                        <ul className="mt-2 list-disc pl-4 space-y-1">
                          {msg.serviceGuidance.requiredDocuments.map(doc => <li key={doc}>{doc}</li>)}
                        </ul>
                      </details>
                    )}
                    {msg.serviceGuidance.onlineSteps?.length > 0 && (
                      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
                        <div className="px-2.5 py-1.5 bg-primary-50 border-b border-primary-100 font-semibold text-primary-900">
                          Online Application Procedure
                        </div>
                        <div className="overflow-x-auto">
                          <table className="w-full text-left border-collapse text-[11px]">
                            <thead>
                              <tr className="bg-gray-50 border-b border-gray-200 text-gray-600">
                                <th className="py-1.5 px-2 w-10">Step</th>
                                <th className="py-1.5 px-2 w-1/3">What to do</th>
                                <th className="py-1.5 px-2">Details</th>
                              </tr>
                            </thead>
                            <tbody>
                              {msg.serviceGuidance.onlineSteps.map((row) => (
                                <tr key={row.step} className="border-b border-gray-100 last:border-0 align-top">
                                  <td className="py-1.5 px-2 font-semibold text-primary-700">{row.step}</td>
                                  <td className="py-1.5 px-2 font-medium text-gray-800">{row.action}</td>
                                  <td className="py-1.5 px-2 text-gray-700">{row.details}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}

                    {msg.serviceGuidance.offlineSteps?.length > 0 && (
                      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
                        <div className="px-2.5 py-1.5 bg-emerald-50 border-b border-emerald-100 font-semibold text-emerald-900">
                          Offline Application Procedure
                        </div>
                        <div className="overflow-x-auto">
                          <table className="w-full text-left border-collapse text-[11px]">
                            <thead>
                              <tr className="bg-gray-50 border-b border-gray-200 text-gray-600">
                                <th className="py-1.5 px-2 w-10">Step</th>
                                <th className="py-1.5 px-2 w-1/3">What to do</th>
                                <th className="py-1.5 px-2">Details</th>
                              </tr>
                            </thead>
                            <tbody>
                              {msg.serviceGuidance.offlineSteps.map((row) => (
                                <tr key={row.step} className="border-b border-gray-100 last:border-0 align-top">
                                  <td className="py-1.5 px-2 font-semibold text-emerald-700">{row.step}</td>
                                  <td className="py-1.5 px-2 font-medium text-gray-800">{row.action}</td>
                                  <td className="py-1.5 px-2 text-gray-700">{row.details}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                  </div>
                )}
                {!isUser && Array.isArray(msg.groundedServices) && msg.groundedServices.length > 0 && (
                  <div className="mt-2 pt-2 border-t border-gray-200/80 space-y-1">
                    {msg.groundedServices.map((svc) => (
                      <div key={svc.id} className="flex flex-wrap items-center gap-1.5 text-[11px]">
                        <a
                          href={svc.officialWebsite}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-primary-50 text-primary-700 hover:bg-primary-100 font-medium"
                        >
                          <span>{svc.serviceName} Portal</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                        <span className="text-[10px] text-gray-500">
                          {svc.verificationStatus === 'partially_verified'
                            ? 'Official portal verified • verify fees/SLA'
                            : svc.verificationStatus}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
                {!isUser && msg.scholarshipPreview?.matches?.length > 0 && (
                  <div className="mt-2 pt-2 border-t border-gray-200/80 space-y-1">
                    <div className="flex flex-wrap gap-1">
                      {msg.scholarshipPreview.matches.map((sch) => (
                        <a
                          key={sch.id}
                          href={sch.officialWebsite}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-[11px] font-medium"
                        >
                          <span>{sch.name}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      ))}
                    </div>
                    {msg.scholarshipPreview.isMockData && (
                      <p className="text-[10px] text-amber-700">
                        Mock scholarship preview — verify live deadlines on SSP/NSP
                      </p>
                    )}
                  </div>
                )}
                {!isUser && msg.actionResult && (
                  <div
                    className={`mt-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium ${msg.actionResult.ok
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-amber-50 text-amber-800'
                      }`}
                  >
                    <CheckCircle2 className="w-3 h-3" />
                    <span>{msg.actionResult.message}</span>
                  </div>
                )}
                <div
                  className={`flex items-center gap-2 mt-1 text-[10px] ${isUser ? 'text-primary-100 justify-end' : 'text-gray-400'
                    }`}
                >
                  <span className="uppercase">{msg.language || 'en'}</span>
                  <span>{msg.timestamp}</span>
                </div>
              </div>

              {isUser && (
                <div className="w-7 h-7 rounded-full bg-primary-600 text-white flex items-center justify-center flex-shrink-0 mt-0.5">
                  <User className="w-3.5 h-3.5" />
                </div>
              )}
            </div>
          )
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* Active Structured Action Card (Checklist / Steps / Centres / Field Help) */}
      {activeActionCard && (
        <div className="px-4 py-3 bg-indigo-50 border-t border-indigo-200 text-xs text-gray-800 max-h-60 overflow-y-auto">
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <span className="font-semibold text-indigo-900">
              {activeActionCard.payload?.title || activeActionCard.label}
            </span>
            <button
              type="button"
              onClick={dismissActionCard}
              aria-label="Close action panel"
              className="text-indigo-700 hover:text-indigo-900 p-0.5"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {activeActionCard.type === 'SHOW_CHECKLIST' && (
            <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-gray-700">
              {activeActionCard.payload.items.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          )}

          {activeActionCard.type === 'SHOW_APPLICATION_STEPS' && (
            <div className="space-y-1.5 text-[11px] text-gray-700">
              {activeActionCard.payload.mode !== 'offline' &&
                activeActionCard.payload.onlineSteps?.length > 0 && (
                  <div>
                    <p className="font-medium text-indigo-800">Online:</p>
                    <ol className="list-decimal pl-4 space-y-0.5">
                      {activeActionCard.payload.onlineSteps.map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ol>
                  </div>
                )}
              {activeActionCard.payload.mode !== 'online' &&
                activeActionCard.payload.offlineSteps?.length > 0 && (
                  <div>
                    <p className="font-medium text-indigo-800">Offline:</p>
                    <ol className="list-decimal pl-4 space-y-0.5">
                      {activeActionCard.payload.offlineSteps.map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ol>
                  </div>
                )}
            </div>
          )}

          {activeActionCard.type === 'SHOW_SERVICE_CENTRES' && (
            <div className="space-y-1.5 text-[11px] text-gray-700">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleUseLocationForCentres}
                  className="px-2 py-0.5 rounded bg-indigo-600 text-white text-[10px] font-medium hover:bg-indigo-700"
                >
                  Use My Location
                </button>
                <input
                  type="text"
                  value={centreDistrict}
                  onChange={(e) => setCentreDistrict(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSearchCentresByDistrict()}
                  placeholder="Or enter District / Taluk"
                  className="flex-1 min-w-[120px] px-2 py-0.5 rounded border border-indigo-200 bg-white text-[11px]"
                />
                <button
                  type="button"
                  onClick={handleSearchCentresByDistrict}
                  className="px-2 py-0.5 rounded bg-white border border-indigo-300 text-indigo-700 text-[10px] font-medium hover:bg-indigo-100"
                >
                  Search
                </button>
              </div>
              {centreStatus && <p className="text-[10px] text-indigo-700">{centreStatus}</p>}
              {activeActionCard.payload.centres.map((c, i) => (
                <div key={i} className="flex items-start gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-indigo-600 flex-shrink-0 mt-0.5" />
                  <span>{c}</span>
                </div>
              ))}
              {activeActionCard.payload.note && (
                <p className="text-[10px] text-gray-500 mt-1">{activeActionCard.payload.note}</p>
              )}
            </div>
          )}

          {activeActionCard.type === 'EXPLAIN_FIELD' && (
            <p className="text-[11px] text-gray-700">{activeActionCard.payload.explanation}</p>
          )}

          {activeActionCard.type === 'SHOW_APPLICATION_STATUS' && (
            <div className="space-y-1 text-[11px]">
              <p className="text-gray-700">{activeActionCard.payload.note}</p>
              <a
                href={activeActionCard.payload.portalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-indigo-700 font-medium underline"
              >
                Open Official Status Portal
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          )}

          {activeActionCard.type === 'OPEN_OFFICIAL_URL' && (
            <a
              href={activeActionCard.payload.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-indigo-600 text-white font-medium hover:bg-indigo-700"
            >
              Open {activeActionCard.payload.url}
              <ExternalLink className="w-3 h-3" />
            </a>
          )}

          {activeActionCard.type === 'PREVIEW_AUTOFILL' && (
            <div className="space-y-2 text-[11px] text-gray-700">
              <p className="text-[10px] text-indigo-800 font-medium">
                Source: {activeActionCard.payload.source || 'Authorized user-provided context'}
              </p>
              {Object.keys(activeActionCard.payload.matchedFields || {}).length > 0 ? (
                <div className="bg-white rounded border border-indigo-200 p-2 space-y-1">
                  {Object.entries(activeActionCard.payload.matchedFields).map(([k, v]) => (
                    <div key={k} className="flex justify-between gap-2">
                      <span className="font-medium text-gray-600">{k}:</span>
                      <span className="text-gray-900">{String(v)}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-600">No saved values available; all fields remain blank.</p>
              )}
              {activeActionCard.payload.missingFields?.length > 0 && (
                <p className="text-[10px] text-amber-800">
                  Still needed: {activeActionCard.payload.missingFields.join(', ')}
                </p>
              )}
              <div className="flex items-center gap-2 pt-1">
                {Object.keys(activeActionCard.payload.matchedFields || {}).length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      window.dispatchEvent(
                        new CustomEvent('jansetu:apply-autofill', { detail: activeActionCard.payload })
                      )
                      syncContext({
                        lastActionResult: {
                          ok: true,
                          actionType: 'PREVIEW_AUTOFILL',
                          message: 'Applied approved autofill fields (review before submitting).',
                        },
                      })
                      dismissActionCard()
                    }}
                    className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white font-medium"
                  >
                    Approve & Apply
                  </button>
                )}
                <button
                  type="button"
                  onClick={dismissActionCard}
                  className="px-2.5 py-1 rounded bg-white border border-gray-300 text-gray-700 hover:bg-gray-100"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Proactive Assistance (Nonintrusive & Dismissible) */}
      {proactiveTip && (
        <div className="px-3 py-1.5 bg-emerald-50 border-t border-emerald-200 text-emerald-900 text-[11px] flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => managerRef.current.submitText(proactiveTip.prompt)}
            className="text-left hover:underline flex-1 truncate"
          >
            {proactiveTip.text}
          </button>
          <button
            type="button"
            onClick={() => setProactiveDismissed(true)}
            aria-label="Dismiss tip"
            className="text-emerald-700 hover:text-emerald-900 p-0.5"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      )}

      {/* Voice Controls & Text Fallback */}
      <div className="p-3 border-t border-gray-200 bg-gray-50 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          {!snapshot.sessionActive ? (
            <button
              type="button"
              onClick={handleStartOrResume}
              className="flex-1 py-2 px-3 rounded-lg bg-primary-600 hover:bg-primary-700 text-white text-xs font-medium flex items-center justify-center gap-1.5 transition-colors"
            >
              <Mic className="w-4 h-4" />
              Start Voice Session
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => managerRef.current.toggleMute()}
                disabled={!snapshot.capabilities.sttSupported}
                className={`flex-1 py-2 px-3 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 transition-colors ${snapshot.isMuted
                  ? 'bg-primary-600 hover:bg-primary-700 text-white'
                  : 'bg-white border border-gray-300 hover:bg-gray-100 text-gray-700'
                  } disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                {snapshot.isMuted ? (
                  <>
                    <Mic className="w-4 h-4" />
                    Unmute Mic
                  </>
                ) : (
                  <>
                    <MicOff className="w-4 h-4" />
                    Mute Mic
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => managerRef.current.endSession()}
                className="py-2 px-3 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-medium flex items-center justify-center gap-1.5 transition-colors"
              >
                <PhoneOff className="w-4 h-4" />
                End
              </button>
            </>
          )}
        </div>

        <div className="flex gap-2">
          <input
            type="text"
            value={textInput}
            onChange={(e) => setTextInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                handleSendText()
              }
            }}
            placeholder="Type your question (text fallback)..."
            aria-label="Type your message to SevaMitra Voice Assistant"
            className="flex-1 px-3 py-2 bg-white border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none text-sm"
          />
          <button
            type="button"
            onClick={handleSendText}
            disabled={!textInput.trim()}
            aria-label="Send message"
            className="px-3.5 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  )

  if (!floating) {
    return <div className="h-full">{panelContent}</div>
  }

  return (
    <>
      {isOpen && (
        <div
          className={`fixed bottom-24 right-3 sm:right-6 z-50 w-[calc(100vw-1.5rem)] ${isExpanded ? 'sm:w-[680px] md:w-[760px] h-[85vh]' : 'sm:w-[460px] md:w-[500px] h-[620px] max-h-[82vh]'
            } animate-fade-in transition-all duration-200`}
          role="dialog"
          aria-label="SevaMitra Voice Assistant"
        >
          {panelContent}
        </div>
      )}

      <div className="fixed bottom-5 right-4 sm:right-6 z-50 flex items-center gap-2">
        {!isOpen && snapshot.sessionActive && (
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white border border-gray-200 shadow-md text-xs font-medium text-gray-700 hover:bg-gray-50"
          >
            <span className={`w-2 h-2 rounded-full ${stateMeta.dot}`} />
            {stateMeta.label}
          </button>
        )}
        <VoiceButton
          isActive={snapshot.sessionActive}
          isListening={snapshot.state === VOICE_STATES.LISTENING}
          isMuted={snapshot.isMuted}
          isOpen={isOpen}
          state={snapshot.state}
          onClick={handleFloatingToggle}
        />
      </div>
    </>
  )
}
