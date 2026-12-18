import { useEffect, useState } from 'react'
import { useLanguage } from '../../context/AppContext'
import {
  FileText,
  ExternalLink,
  Clock,
  CheckSquare,
  IndianRupee,
  Users,
  MapPin,
  Baby,
  Home,
  Fingerprint,
  ShoppingBasket,
  Sprout,
  CreditCard,
  Car,
  Accessibility,
  HardHat,
  Tractor,
  Vote,
  Wheat,
  Scale,
  HeartHandshake,
  Landmark,
  ChevronDown,
  ChevronUp,
  Globe,
  Building2,
  ListChecks
} from 'lucide-react'

const CERTIFICATE_ICONS = {
  1: { Icon: IndianRupee, bg: 'bg-emerald-100', color: 'text-emerald-600' },
  2: { Icon: Users, bg: 'bg-blue-100', color: 'text-blue-600' },
  3: { Icon: MapPin, bg: 'bg-purple-100', color: 'text-purple-600' },
  4: { Icon: Baby, bg: 'bg-pink-100', color: 'text-pink-600' },
  5: { Icon: Home, bg: 'bg-amber-100', color: 'text-amber-600' },
  6: { Icon: Fingerprint, bg: 'bg-red-100', color: 'text-red-600' },
  7: { Icon: ShoppingBasket, bg: 'bg-orange-100', color: 'text-orange-600' },
  8: { Icon: Sprout, bg: 'bg-lime-100', color: 'text-lime-700' },
  9: { Icon: CreditCard, bg: 'bg-indigo-100', color: 'text-indigo-600' },
  10: { Icon: Car, bg: 'bg-cyan-100', color: 'text-cyan-600' },
  11: { Icon: Accessibility, bg: 'bg-teal-100', color: 'text-teal-600' },
  12: { Icon: HardHat, bg: 'bg-yellow-100', color: 'text-yellow-700' },
  13: { Icon: Tractor, bg: 'bg-green-100', color: 'text-green-700' },
  14: { Icon: Vote, bg: 'bg-sky-100', color: 'text-sky-600' },
  15: { Icon: Wheat, bg: 'bg-amber-100', color: 'text-amber-700' },
  16: { Icon: Scale, bg: 'bg-violet-100', color: 'text-violet-600' },
  17: { Icon: HeartHandshake, bg: 'bg-rose-100', color: 'text-rose-600' },
  18: { Icon: Landmark, bg: 'bg-emerald-100', color: 'text-emerald-700' }
}

const DEFAULT_ICON = { Icon: FileText, bg: 'bg-emerald-100', color: 'text-emerald-600' }

function CertificateCard({ certificate, onVisitSite, defaultExpanded = false, isHighlighted = false }) {
  const language = useLanguage()
  const isKn = language === 'kn'
  const [showDetails, setShowDetails] = useState(defaultExpanded)
  const [procedureMode, setProcedureMode] = useState('online')

  useEffect(() => {
    if (defaultExpanded) setShowDetails(true)
  }, [defaultExpanded])

  const { Icon: IconComponent, bg, color } = CERTIFICATE_ICONS[certificate.id] || DEFAULT_ICON
  const steps = certificate.procedure?.[procedureMode] || []

  return (
    <div
      className={`group p-4 sm:p-5 border rounded-2xl hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 bg-white ${
        isHighlighted
          ? 'border-emerald-500 ring-2 ring-emerald-200 shadow-md'
          : 'border-gray-200/90 hover:border-emerald-300'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3.5">
          <div className={`w-12 h-12 ${bg} rounded-xl flex items-center justify-center flex-shrink-0 shadow-sm ring-1 ring-black/5`}>
            <IconComponent className={`w-6 h-6 ${color}`} />
          </div>
          <div>
            <h3 className="font-bold text-gray-900 group-hover:text-emerald-700 transition-colors">
              {isKn && certificate.nameKn ? certificate.nameKn : certificate.name}
            </h3>
            {isKn ? (
              <p className="text-xs text-gray-500 mt-0.5">{certificate.name}</p>
            ) : (
              certificate.nameKn && (
                <p className="text-xs text-gray-500 mt-0.5">{certificate.nameKn}</p>
              )
            )}
            <div className="flex flex-wrap items-center gap-2 mt-1.5">
              <span className="inline-block text-[11px] font-medium px-2.5 py-0.5 bg-gray-100 text-gray-700 rounded-full">
                {certificate.category}
              </span>
              {certificate.validity && (
                <span className="inline-block text-[11px] font-medium px-2.5 py-0.5 bg-emerald-50 text-emerald-700 rounded-full">
                  Validity: {certificate.validity}
                </span>
              )}
            </div>
          </div>
        </div>
        <a
          href={certificate.website}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => onVisitSite?.(certificate)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-xl text-xs sm:text-sm font-semibold shadow-sm hover:from-emerald-700 hover:to-teal-700 transition-all flex-shrink-0"
        >
          <ExternalLink className="w-4 h-4" />
          {isHighlighted
            ? (isKn ? 'ಇಲ್ಲಿ ಅರ್ಜಿ ಸಲ್ಲಿಸಿ' : 'Apply Here')
            : (isKn ? 'ವೆಬ್‌ಸೈಟ್ ತೆರೆಯಿರಿ' : 'Visit Site')}
        </a>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3 text-xs sm:text-sm">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-gray-50 text-gray-600">
          <Clock className="w-4 h-4 text-emerald-600" />
          <span>Processing: <strong className="font-medium text-gray-800">{certificate.processingTime}</strong></span>
        </div>
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-gray-50 text-gray-600">
          <CheckSquare className="w-4 h-4 text-emerald-600" />
          <span><strong className="font-medium text-gray-800">{certificate.requiredDocs.length}</strong> docs required</span>
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5 min-w-0">
          {certificate.requiredDocs.map((doc) => (
            <span
              key={doc}
              className="text-xs px-2 py-0.5 bg-gray-50 border border-gray-200 text-gray-600 rounded-full"
            >
              {doc}
            </span>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setShowDetails((prev) => !prev)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition-colors flex-shrink-0 whitespace-nowrap"
        >
          <ListChecks className="w-4 h-4" />
          {showDetails
            ? (isKn ? 'ದಾಖಲೆ ಮತ್ತು ವಿಧಾನ ಮರೆಮಾಡಿ' : 'Hide Docs & Procedure')
            : (isKn ? 'ದಾಖಲೆಗಳು ಮತ್ತು ವಿಧಾನ' : 'Docs & Procedure')}
          {showDetails ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      </div>

      {showDetails && (
        <div className="mt-4 pt-4 border-t border-gray-100 space-y-4">
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-2">
              Required Documents
            </h4>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {certificate.requiredDocs.map((doc) => (
                <li key={doc} className="flex items-center gap-2 text-sm text-gray-700">
                  <CheckSquare className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                  <span>{doc}</span>
                </li>
              ))}
            </ul>
          </div>

          {certificate.procedure && (
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Application Procedure
                </h4>
                <div className="inline-flex rounded-lg bg-gray-100 p-0.5">
                  <button
                    type="button"
                    onClick={() => setProcedureMode('online')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                      procedureMode === 'online'
                        ? 'bg-white text-emerald-700 shadow-sm'
                        : 'text-gray-600 hover:text-gray-800'
                    }`}
                  >
                    <Globe className="w-3.5 h-3.5" />
                    Online
                  </button>
                  <button
                    type="button"
                    onClick={() => setProcedureMode('offline')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                      procedureMode === 'offline'
                        ? 'bg-white text-emerald-700 shadow-sm'
                        : 'text-gray-600 hover:text-gray-800'
                    }`}
                  >
                    <Building2 className="w-3.5 h-3.5" />
                    Offline
                  </button>
                </div>
              </div>

              <ol className="space-y-2 bg-gray-50 rounded-lg p-3 border border-gray-100">
                {steps.map((step, index) => (
                  <li key={index} className="flex items-start gap-2.5 text-sm text-gray-700">
                    <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 text-xs font-semibold flex items-center justify-center flex-shrink-0 mt-0.5">
                      {index + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default CertificateCard
