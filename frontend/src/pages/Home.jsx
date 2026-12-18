import { useState, useEffect } from 'react'
import './home.css'
import { Link } from 'react-router-dom'
import {
  GraduationCap,
  FileText,
  Building2,
  BriefcaseBusiness,
  ArrowRight,
  Mic,
  HelpCircle,
  X,
} from 'lucide-react'
import { useLanguage } from '../context/AppContext'

const dashboardCards = [
  {
    title: 'Scholarships',
    titleKn: 'ವಿದ್ಯಾರ್ಥಿವೇತನಗಳು',
    description: 'Check eligibility and prepare your scholarship applications.',
    descriptionKn:
      'ದಾಖಲೆಗಳನ್ನು ಅಪ್‌ಲೋಡ್ ಮಾಡಿ, ಅರ್ಹತೆ ಪರಿಶೀಲಿಸಿ, ಸೂಕ್ತ ವಿದ್ಯಾರ್ಥಿವೇತನಗಳನ್ನು ಹುಡುಕಿ',
    icon: GraduationCap,
    path: '/scholarship',
  },
  {
    title: 'Certificates',
    titleKn: 'ಪ್ರಮಾಣಪತ್ರ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್',
    description: 'Get application guidance and track certificate renewals.',
    descriptionKn:
      'ಪ್ರಮಾಣಪತ್ರಗಳನ್ನು ಹುಡುಕಿ, ನವೀಕರಣ ಟ್ರ್ಯಾಕ್ ಮಾಡಿ, ಅಧಿಕೃತ ಲಿಂಕ್‌ಗಳನ್ನು ಪಡೆಯಿರಿ',
    icon: FileText,
    path: '/certificates',
  },
  {
    title: 'Government Schemes',
    titleKn: 'ಸರ್ಕಾರಿ ಯೋಜನೆಗಳು',
    description: 'Discover welfare schemes and benefits for your household.',
    descriptionKn: 'ಮೌಲ್ಯಮಾಪನ ಪೂರ್ಣಗೊಳಿಸಿ, ವೈಯಕ್ತಿಕ ಯೋಜನೆ ಶಿಫಾರಸುಗಳನ್ನು ಪಡೆಯಿರಿ',
    icon: Building2,
    path: '/schemes',
  },
  {
    title: 'Government Jobs',
    titleKn: 'ಸರ್ಕಾರಿ ಉದ್ಯೋಗಗಳು',
    description: 'Explore Karnataka and central government vacancies.',
    descriptionKn: 'ಕೇಂದ್ರ ಮತ್ತು ಕರ್ನಾಟಕ ಸರ್ಕಾರಿ ಉದ್ಯೋಗ ನೇಮಕಾತಿಗಳನ್ನು ಹುಡುಕಿ',
    icon: BriefcaseBusiness,
    path: '/jobs',
  },
]

const HOW_IT_WORKS_TABS = [
  {
    id: 'scholarship',
    label: 'Scholarship',
    labelKn: 'ವಿದ್ಯಾರ್ಥಿವೇತನ',
    title: 'How Scholarships (ScholarEase) Work',
    titleKn: 'ವಿದ್ಯಾರ್ಥಿವೇತನ (ScholarEase) ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ',
    summary:
      'Find matching scholarships, auto-fill forms from uploaded documents, and track expiry dates.',
    summaryKn:
      'ಸೂಕ್ತ ವಿದ್ಯಾರ್ಥಿವೇತನಗಳನ್ನು ಹುಡುಕಿ, ದಾಖಲೆಗಳಿಂದ ಫಾರ್ಮ್‌ಗಳನ್ನು ಸ್ವಯಂ-ಭರ್ತಿ ಮಾಡಿ ಮತ್ತು ಅವಧಿ ಮುಗಿಯುವ ದಿನಾಂಕಗಳನ್ನು ಟ್ರ್ಯಾಕ್ ಮಾಡಿ.',
    icon: GraduationCap,
    path: '/scholarship',
    cta: 'Go to Scholarships',
    ctaKn: 'ವಿದ್ಯಾರ್ಥಿವೇತನಗಳಿಗೆ ಹೋಗಿ',
    steps: [
      'Register or sign in to browse all scholarships. Choose Check my eligibility beside Search to filter the list.',
      'Upload Aadhaar, Income/Caste Certificate, and Marks Card once — OCR extracts your details automatically.',
      'Auto-fill your scholarship draft, review extracted fields, and submit on the official portal.',
    ],
    stepsKn: [
      'ಎಲ್ಲಾ ವಿದ್ಯಾರ್ಥಿವೇತನಗಳನ್ನು ನೋಡಲು ನೋಂದಾಯಿಸಿ ಅಥವಾ ಸೈನ್ ಇನ್ ಮಾಡಿ. ಪಟ್ಟಿಯನ್ನು ಫಿಲ್ಟರ್ ಮಾಡಲು ನನ್ನ ಅರ್ಹತೆ ಪರಿಶೀಲಿಸಿ ಆಯ್ಕೆಮಾಡಿ.',
      'ಆಧಾರ್, ಆದಾಯ ಮತ್ತು ಜಾತಿ ಪ್ರಮಾಣಪತ್ರ ಹಾಗೂ ಅಂಕಪಟ್ಟಿಯನ್ನು ಅಪ್‌ಲೋಡ್ ಮಾಡಿ. ನಿಮ್ಮ ವಿವರಗಳನ್ನು ಸ್ವಯಂಚಾಲಿತವಾಗಿ ಪಡೆಯಲಾಗುತ್ತದೆ.',
      'ನಿಮ್ಮ ಅರ್ಜಿಯನ್ನು ಸ್ವಯಂ-ಭರ್ತಿ ಮಾಡಿ, ವಿವರಗಳನ್ನು ಪರಿಶೀಲಿಸಿ ಮತ್ತು ಅಧಿಕೃತ ಪೋರ್ಟಲ್‌ನಲ್ಲಿ ಸಲ್ಲಿಸಿ.',
    ],
  },
  {
    id: 'certificate',
    label: 'Certificate',
    labelKn: 'ಪ್ರಮಾಣಪತ್ರ',
    title: 'How Certificates Work',
    titleKn: 'ಪ್ರಮಾಣಪತ್ರ ಸೇವೆ ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ',
    summary:
      'Look up official application steps for required certificates and get renewal alerts before expiry.',
    summaryKn:
      'ಅಗತ್ಯವಿರುವ ಪ್ರಮಾಣಪತ್ರಗಳ ಅರ್ಜಿ ವಿಧಾನವನ್ನು ನೋಡಿ ಮತ್ತು ಅವಧಿ ಮುಗಿಯುವ ಮುನ್ನ ನವೀಕರಣ ಎಚ್ಚರಿಕೆಗಳನ್ನು ಪಡೆಯಿರಿ.',
    icon: FileText,
    path: '/certificates',
    cta: 'Go to Certificates',
    ctaKn: 'ಪ್ರಮಾಣಪತ್ರಗಳಿಗೆ ಹೋಗಿ',
    steps: [
      'Search Karnataka & Central certificates, or click "Get Certificate" directly from any Scheme or Govt Job.',
      'Check required documents, processing time, online/offline steps, and open the official portal (Nadakacheri / Seva Sindhu).',
      'My Certificates shows expiry dates confirmed in ScholarEase. Select a reminder to open the relevant guide.',
    ],
    stepsKn: [
      'ಕರ್ನಾಟಕ ಮತ್ತು ಕೇಂದ್ರ ಪ್ರಮಾಣಪತ್ರಗಳನ್ನು ಹುಡುಕಿ, ಅಥವಾ ಯಾವುದೇ ಯೋಜನೆ/ಉದ್ಯೋಗದಿಂದ ನೇರವಾಗಿ "ಪ್ರಮಾಣಪತ್ರ ಪಡೆಯಿರಿ" ಕ್ಲಿಕ್ ಮಾಡಿ.',
      'ಅಗತ್ಯ ದಾಖಲೆಗಳು, ಪ್ರಕ್ರಿಯೆಯ ಸಮಯ, ಆನ್‌ಲೈನ್/ಆಫ್‌ಲೈನ್ ಹಂತಗಳನ್ನು ಪರಿಶೀಲಿಸಿ ಅಧಿಕೃತ ಪೋರ್ಟಲ್ ತೆರೆಯಿರಿ.',
      'ScholarEase ನಲ್ಲಿ ದೃಢೀಕರಿಸಿದ ಮುಕ್ತಾಯ ದಿನಾಂಕಗಳು ನನ್ನ ಪ್ರಮಾಣಪತ್ರಗಳಲ್ಲಿ ಕಾಣಿಸುತ್ತವೆ. ಮಾರ್ಗದರ್ಶಿ ತೆರೆಯಲು ಜ್ಞಾಪನೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ.',
    ],
  },
  {
    id: 'scheme',
    label: 'Scheme',
    labelKn: 'ಯೋಜನೆ',
    title: 'How Government Schemes Work',
    titleKn: 'ಸರ್ಕಾರಿ ಯೋಜನೆಗಳು ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತವೆ',
    summary:
      'Discover Central and Karnataka State welfare schemes tailored to your household profile.',
    summaryKn:
      'ನಿಮ್ಮ ಕುಟುಂಬದ ವಿವರಗಳಿಗೆ ಹೊಂದುವ ಕೇಂದ್ರ ಮತ್ತು ಕರ್ನಾಟಕ ರಾಜ್ಯ ಸರ್ಕಾರಿ ಯೋಜನೆಗಳನ್ನು ಕಂಡುಕೊಳ್ಳಿ.',
    icon: Building2,
    path: '/schemes',
    cta: 'Go to Gov Schemes',
    ctaKn: 'ಸರ್ಕಾರಿ ಯೋಜನೆಗಳಿಗೆ ಹೋಗಿ',
    steps: [
      'Browse Central and Karnataka schemes by category, ministry, or department, or search by keyword.',
      'Complete the 6-step eligibility wizard (your answers stay on this device) and update them anytime.',
      'Inspect matched criteria, missing certificates via "Get Certificate", and apply on the official portal.',
    ],
    stepsKn: [
      'ವರ್ಗ, ಸಚಿವಾಲಯ ಅಥವಾ ಇಲಾಖೆಯ ಪ್ರಕಾರ ಕೇಂದ್ರ ಮತ್ತು ಕರ್ನಾಟಕ ಯೋಜನೆಗಳನ್ನು ನೋಡಿ ಅಥವಾ ಕೀವರ್ಡ್ ಮೂಲಕ ಹುಡುಕಿ.',
      '6-ಹಂತದ ಅರ್ಹತಾ ಪ್ರಶ್ನಾವಳಿಯನ್ನು ಪೂರ್ಣಗೊಳಿಸಿ (ನಿಮ್ಮ ಉತ್ತರಗಳು ನಿಮ್ಮ ಸಾಧನದಲ್ಲೇ ಇರುತ್ತವೆ) ಮತ್ತು ಬೇಕಾದಾಗ ನವೀಕರಿಸಿ.',
      'ಪೂರೈಸಿದ ಮಾನದಂಡಗಳು, ಬೇಕಾದ ಪ್ರಮಾಣಪತ್ರಗಳನ್ನು ಪರಿಶೀಲಿಸಿ ಮತ್ತು ಅಧಿಕೃತ ಪೋರ್ಟಲ್‌ನಲ್ಲಿ ಅರ್ಜಿ ಸಲ್ಲಿಸಿ.',
    ],
  },
  {
    id: 'job',
    label: 'Govt Job',
    labelKn: 'ಸರ್ಕಾರಿ ಉದ್ಯೋಗ',
    title: 'How Government Jobs Work',
    titleKn: 'ಸರ್ಕಾರಿ ಉದ್ಯೋಗಗಳು ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತವೆ',
    summary:
      'Track active Central and Karnataka recruitments and check eligibility by age and qualification.',
    summaryKn:
      'ಸಕ್ರಿಯ ಕೇಂದ್ರ ಮತ್ತು ಕರ್ನಾಟಕ ಸರ್ಕಾರಿ ನೇಮಕಾತಿಗಳನ್ನು ಟ್ರ್ಯಾಕ್ ಮಾಡಿ ಮತ್ತು ವಯಸ್ಸು ಹಾಗೂ ವಿದ್ಯಾರ್ಹತೆಯ ಆಧಾರದಲ್ಲಿ ಅರ್ಹತೆ ಪರಿಶೀಲಿಸಿ.',
    icon: BriefcaseBusiness,
    path: '/jobs',
    cta: 'Go to Govt Jobs',
    ctaKn: 'ಸರ್ಕಾರಿ ಉದ್ಯೋಗಗಳಿಗೆ ಹೋಗಿ',
    steps: [
      'Explore open Central and Karnataka job notifications — already expired exams are separated automatically.',
      'Run the 6-step eligibility checker for education, age, category, and preference to see matching openings.',
      'Open View Details for vacancies, salary, required documents, and Apply on the official recruitment portal.',
    ],
    stepsKn: [
      'ತೆರೆದಿರುವ ಕೇಂದ್ರ ಮತ್ತು ಕರ್ನಾಟಕ ಉದ್ಯೋಗ ಅಧಿಸೂಚನೆಗಳನ್ನು ನೋಡಿ — ಅವಧಿ ಮೀರಿದ ಪರೀಕ್ಷೆಗಳನ್ನು ಸ್ವಯಂಚಾಲಿತವಾಗಿ ಪ್ರತ್ಯೇಕಿಸಲಾಗುತ್ತದೆ.',
      'ವಿದ್ಯಾರ್ಹತೆ, ವಯಸ್ಸು, ವರ್ಗ ಮತ್ತು ಆದ್ಯತೆಯ ಆಧಾರದ ಮೇಲೆ 6-ಹಂತದ ಅರ್ಹತಾ ಪರೀಕ್ಷೆಯನ್ನು ಬಳಸಿ.',
      'ಹುದ್ದೆಗಳು, ವೇತನ, ದಾಖಲೆಗಳಿಗಾಗಿ ವಿವರಗಳನ್ನು ತೆರೆಯಿರಿ ಮತ್ತು ಅಧಿಕೃತ ನೇಮಕಾತಿ ಪೋರ್ಟಲ್‌ನಲ್ಲಿ ಅರ್ಜಿ ಸಲ್ಲಿಸಿ.',
    ],
  },
]

function Home() {
  const [showHowItWorks, setShowHowItWorks] = useState(false)
  const [activeGuideTab, setActiveGuideTab] = useState('scholarship')
  const language = useLanguage()
  const isKn = language === 'kn'

  useEffect(() => {
    if (!showHowItWorks) return
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setShowHowItWorks(false)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [showHowItWorks])

  const selectedGuide =
    HOW_IT_WORKS_TABS.find((tab) => tab.id === activeGuideTab) ||
    HOW_IT_WORKS_TABS[0]

  return (
    <div className="ns-home">
      <section className="ns-hero">
        <img className="ns-landmark" src="/bengaluru.svg" alt="" />
        <div className="ns-intro">
          <div className="ns-eyebrow">
            {isKn ? 'ನಾಗರಿಕ ಸೇವೆ' : 'NagarikaSeva'}
          </div>
          <h1>
            {isKn ? 'ನಾಗರಿಕ ಸೇವೆಗಳು,' : 'Citizen services,'}
            <br />
            <em>{isKn ? 'ಒಂದೇ ಸ್ಥಳದಲ್ಲಿ.' : 'all in one place.'}</em>
          </h1>
          <p>
            {isKn
              ? 'ವಿದ್ಯಾರ್ಥಿವೇತನ, ಪ್ರಮಾಣಪತ್ರ, ಸರ್ಕಾರಿ ಯೋಜನೆಗಳು ಮತ್ತು ಉದ್ಯೋಗಗಳನ್ನು ಕನ್ನಡ ಅಥವಾ ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ಹುಡುಕಿ.'
              : 'Find scholarships, certificates, government schemes and jobs in English or Kannada.'}
          </p>
          <div className="ns-cta">
            <button
              onClick={() =>
                window.dispatchEvent(
                  new CustomEvent('jansetu:open-voice', {
                    detail: { autoStart: true },
                  }),
                )
              }
            >
              <Mic size={18} />
              {isKn ? 'ಸೇವಾಮಿತ್ರ ಜೊತೆ ಮಾತನಾಡಿ' : 'Talk to SevaMitra'}
            </button>
            <button onClick={() => setShowHowItWorks(true)}>
              <HelpCircle size={18} />
              {isKn ? 'ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ' : 'How it Works'}
            </button>
          </div>
        </div>
      </section>
      <section className="ns-services">
        <h2>{isKn ? 'ಸೇವೆಗಳನ್ನು ಅನ್ವೇಷಿಸಿ' : 'Explore services'}</h2>
        <div className="ns-grid">
          {dashboardCards.map((card) => (
            <Link key={card.path} to={card.path} className="ns-tile">
              <span className="ns-symbol">
                <card.icon size={29} strokeWidth={1.8} />
              </span>
              <h3>{isKn ? card.titleKn : card.title}</h3>
              <p>{isKn ? card.descriptionKn : card.description}</p>
              <span className="ns-go">
                {isKn ? 'ಮುಂದುವರಿಸಿ' : 'Explore'}
                <ArrowRight size={17} />
              </span>
            </Link>
          ))}
        </div>
      </section>
      {/* How it Works Medium Modal */}
      {showHowItWorks && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in"
          onClick={() => setShowHowItWorks(false)}
          role="dialog"
          aria-modal="true"
          aria-label={isKn ? 'ಇದು ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ' : 'How it Works'}
        >
          <div
            className="bg-white w-full max-h-[90dvh] overflow-y-auto max-w-2xl rounded-2xl shadow-2xl border border-gray-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-primary-600 to-primary-800 text-white px-6 py-4 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold">
                  {isKn
                    ? 'ನಾಗರಿಕ ಸೇವೆ ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ'
                    : 'How NagarikaSeva Works'}
                </h3>
                <p className="text-xs text-primary-100 mt-0.5">
                  {isKn
                    ? 'ಪ್ರತಿ ಸೇವೆಯ ಹಂತಗಳನ್ನು ನೋಡಲು ವಿಭಾಗವನ್ನು ಆಯ್ಕೆಮಾಡಿ'
                    : 'Select a section below to see how each service works'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowHowItWorks(false)}
                aria-label={isKn ? 'ಮುಚ್ಚಿ' : 'Close'}
                className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Section Tabs */}
            <div className="grid grid-cols-2 sm:grid-cols-4 border-b border-gray-200 bg-gray-50">
              {HOW_IT_WORKS_TABS.map((tab) => {
                const Icon = tab.icon
                const active = activeGuideTab === tab.id
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveGuideTab(tab.id)}
                    className={`flex items-center justify-center gap-2 py-3 px-3 text-sm font-medium border-b-2 transition-colors ${
                      active
                        ? 'border-primary-600 text-primary-700 bg-white'
                        : 'border-transparent text-gray-600 hover:text-gray-900 hover:bg-gray-100/70'
                    }`}
                  >
                    <Icon className="w-4 h-4 flex-shrink-0" />
                    <span className="truncate">
                      {isKn ? tab.labelKn : tab.label}
                    </span>
                  </button>
                )
              })}
            </div>

            {/* Active Tab Content */}
            <div className="p-6 space-y-4">
              <div>
                <h4 className="text-lg font-semibold text-gray-900">
                  {isKn ? selectedGuide.titleKn : selectedGuide.title}
                </h4>
                <p className="text-sm text-gray-600 mt-1">
                  {isKn ? selectedGuide.summaryKn : selectedGuide.summary}
                </p>
              </div>

              <div className="space-y-2.5">
                {(isKn ? selectedGuide.stepsKn : selectedGuide.steps).map(
                  (stepText, idx) => (
                    <div
                      key={idx}
                      className="flex items-start gap-3 p-3.5 bg-gray-50 rounded-xl border border-gray-200"
                    >
                      <span className="w-6 h-6 rounded-full bg-primary-600 text-white text-xs font-semibold flex items-center justify-center flex-shrink-0 mt-0.5">
                        {idx + 1}
                      </span>
                      <p className="text-sm text-gray-700 leading-relaxed">
                        {stepText}
                      </p>
                    </div>
                  ),
                )}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex items-center justify-between gap-3">
              <Link
                to={selectedGuide.path}
                onClick={() => setShowHowItWorks(false)}
                className="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 transition-colors"
              >
                <span>{isKn ? selectedGuide.ctaKn : selectedGuide.cta}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <button
                type="button"
                onClick={() => setShowHowItWorks(false)}
                className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-300 transition-colors"
              >
                {isKn ? 'ಮುಚ್ಚಿ' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default Home
