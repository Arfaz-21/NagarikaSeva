import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useLanguage } from '../context/AppContext'
import {
  FileText,
  Search,
  AlertTriangle,
  ShieldCheck,
  X,
  Layers,
  BookmarkCheck,
  ExternalLink,
  Clock,
  CheckSquare,
  Globe,
  Building2,
} from 'lucide-react'
import {
  certificatesFeatureAPI,
  FALLBACK_CERTIFICATES,
  FALLBACK_USER_CERTIFICATES,
  enrichUserCertificate,
  findMatchingCertificates,
} from './certificateApi'
import CertificateCard from './components/CertificateCard'
import MyCertificatesList from './components/MyCertificatesList'
import AddCertificateModal from './components/AddCertificateModal'

function CertificateDashboard() {
  const language = useLanguage()
  const isKn = language === 'kn'
  const [searchParams, setSearchParams] = useSearchParams()
  const requestedDoc = searchParams.get('doc') || ''
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [certificates, setCertificates] = useState(FALLBACK_CERTIFICATES)
  const [userCertificates, setUserCertificates] = useState(() =>
    FALLBACK_USER_CERTIFICATES.map(enrichUserCertificate)
  )
  const [showAddModal, setShowAddModal] = useState(false)
  const [focusedCertificate, setFocusedCertificate] = useState(null)
  const [popupMode, setPopupMode] = useState('online')

  useEffect(() => {
    let active = true

    async function loadData() {
      try {
        const [catalogData, userData] = await Promise.all([
          certificatesFeatureAPI.getCertificates(),
          certificatesFeatureAPI.getUserCertificates()
        ])
        if (active) {
          if (Array.isArray(catalogData)) setCertificates(catalogData)
          if (Array.isArray(userData)) setUserCertificates(userData)
        }
      } catch {
        // Backend offline: keep fallback data active so the UI remains fully functional
      }
    }

    loadData()
    return () => {
      active = false
    }
  }, [])

  const categories = useMemo(() => {
    const unique = Array.from(new Set(certificates.map((c) => c.category)))
    return ['all', ...unique]
  }, [certificates])

  const matchedByDoc = useMemo(
    () => findMatchingCertificates(certificates, requestedDoc),
    [certificates, requestedDoc]
  )

  useEffect(() => {
    if (!requestedDoc) {
      setFocusedCertificate(null)
      return
    }
    if (matchedByDoc.length > 0) {
      setFocusedCertificate(matchedByDoc[0])
      setPopupMode('online')
      setSelectedCategory('all')
      setSearchQuery('')
    } else {
      setFocusedCertificate(null)
    }
  }, [requestedDoc, matchedByDoc])

  const clearDocFocus = () => {
    setFocusedCertificate(null)
    if (requestedDoc) {
      const next = new URLSearchParams(searchParams)
      next.delete('doc')
      setSearchParams(next)
    }
  }

  const filteredCertificates = useMemo(() => {
    if (requestedDoc && matchedByDoc.length > 0 && !searchQuery.trim() && selectedCategory === 'all') {
      return matchedByDoc
    }
    const q = searchQuery.trim().toLowerCase()
    return certificates.filter((cert) => {
      const matchesCategory =
        selectedCategory === 'all' || cert.category === selectedCategory
      const matchesQuery =
        !q ||
        cert.name.toLowerCase().includes(q) ||
        cert.category.toLowerCase().includes(q) ||
        cert.requiredDocs.some((doc) => doc.toLowerCase().includes(q))
      return matchesCategory && matchesQuery
    })
  }, [certificates, searchQuery, selectedCategory, requestedDoc, matchedByDoc])

  const renewalAlerts = useMemo(
    () => userCertificates.filter((c) => c.status === 'expiring' || c.status === 'expired'),
    [userCertificates]
  )

  const handleAddCertificate = async (formData) => {
    try {
      const created = await certificatesFeatureAPI.addUserCertificate(formData)
      setUserCertificates((prev) => [...prev, created])
    } catch {
      const localCert = enrichUserCertificate({
        id: Date.now(),
        ...formData
      })
      setUserCertificates((prev) => [...prev, localCert])
    }
  }

  const handleDeleteCertificate = async (id) => {
    try {
      await certificatesFeatureAPI.deleteUserCertificate(id)
    } catch {
      // Ignore backend error and update local state
    }
    setUserCertificates((prev) => prev.filter((c) => c.id !== id))
  }

  const handleAutoTrackCertificate = async (cert) => {
    const alreadyTracked = userCertificates.some(
      (c) => c.name.toLowerCase() === cert.name.toLowerCase()
    )
    if (alreadyTracked) return

    const today = new Date()
    const issueDate = today.toISOString().split('T')[0]
    const yearsMatch = String(cert.validity || '').match(/(\d+)\s*(?:financial\s*)?year/i)
    const yearsToAdd = yearsMatch
      ? Number(yearsMatch[1])
      : /lifetime|permanent/i.test(cert.validity || '')
        ? 10
        : 1

    const expiry = new Date(today)
    expiry.setFullYear(expiry.getFullYear() + yearsToAdd)
    const expiryDate = expiry.toISOString().split('T')[0]

    const prefix = cert.name
      .replace(/[^A-Za-z]/g, '')
      .slice(0, 4)
      .toUpperCase() || 'CERT'
    const certificateNumber = `${prefix}-${today.getFullYear()}-${String(Date.now()).slice(-5)}`

    await handleAddCertificate({
      name: cert.name,
      certificateNumber,
      issueDate,
      expiryDate
    })
  }

  return (
    <div className="animate-fade-in space-y-6">
      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-800 via-teal-700 to-cyan-700 p-6 sm:p-8 text-white shadow-xl ring-1 ring-black/5">
        {/* Decorative background accents */}
        <div
          className="absolute inset-0 opacity-10 pointer-events-none"
          style={{
            backgroundImage: 'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.8) 1px, transparent 0)',
            backgroundSize: '20px 20px'
          }}
        />
        <div className="absolute -right-12 -top-12 w-64 h-64 rounded-full bg-emerald-300/20 blur-3xl pointer-events-none" />
        <div className="absolute right-1/3 -bottom-16 w-56 h-56 rounded-full bg-cyan-300/20 blur-3xl pointer-events-none" />

        <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-2xl bg-white/15 backdrop-blur-md ring-1 ring-white/30 shadow-lg flex items-center justify-center flex-shrink-0">
              <FileText className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                {isKn ? 'ಪ್ರಮಾಣಪತ್ರ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್' : 'Certificate Dashboard'}
              </h1>
              <p className="text-emerald-50/90 mt-1.5 max-w-xl text-sm sm:text-base leading-relaxed">
                {isKn
                  ? 'ಅಧಿಕೃತ ಸರ್ಕಾರಿ ಪ್ರಮಾಣಪತ್ರಗಳು ಮತ್ತು ಗುರುತಿನ ಚೀಟಿಗಳನ್ನು ನೋಡಿ, ಅಗತ್ಯ ದಾಖಲೆಗಳು ಹಾಗೂ ಆನ್‌ಲೈನ್/ಆಫ್‌ಲೈನ್ ಹಂತಗಳನ್ನು ಅನುಸರಿಸಿ ಮತ್ತು ನವೀಕರಣಗಳನ್ನು ಟ್ರ್ಯಾಕ್ ಮಾಡಿ.'
                  : 'Browse official government certificates & IDs, check required documents, follow online or offline application steps, and track your renewals.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-white/10 backdrop-blur-md border border-white/20 shadow-sm">
              <div className="w-9 h-9 rounded-lg bg-white/15 flex items-center justify-center">
                <Layers className="w-4 h-4 text-emerald-100" />
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wider text-emerald-100/80 font-medium">
                  {isKn ? 'ಸೇವೆಗಳು' : 'Services'}
                </p>
                <p className="text-xl font-bold leading-tight">{certificates.length}</p>
              </div>
            </div>

            <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-white/10 backdrop-blur-md border border-white/20 shadow-sm">
              <div className="w-9 h-9 rounded-lg bg-white/15 flex items-center justify-center">
                <BookmarkCheck className="w-4 h-4 text-emerald-100" />
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wider text-emerald-100/80 font-medium">
                  {isKn ? 'ಟ್ರ್ಯಾಕ್ ಮಾಡಿದವು' : 'Tracked'}
                </p>
                <p className="text-xl font-bold leading-tight">{userCertificates.length}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Renewal Alerts Banner */}
      {renewalAlerts.length > 0 && (
        <div className="p-4 bg-gradient-to-r from-orange-50 to-amber-50 border border-orange-200 border-l-4 border-l-orange-500 rounded-xl flex items-start gap-3 shadow-sm">
          <div className="w-9 h-9 rounded-lg bg-orange-100 flex items-center justify-center flex-shrink-0">
            <AlertTriangle className="w-5 h-5 text-orange-600" />
          </div>
          <div>
            <p className="text-sm font-semibold text-orange-900">
              {renewalAlerts.length} {renewalAlerts.length === 1 ? 'certificate needs' : 'certificates need'} renewal attention
            </p>
            <p className="text-xs text-orange-700 mt-0.5">
              {renewalAlerts.map((c) => c.name).join(', ')}
            </p>
          </div>
        </div>
      )}

      {/* Main Dashboard Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Catalog Section */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-gray-200/80 shadow-sm p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-600" />
                {isKn ? 'ಸರ್ಕಾರಿ ಪ್ರಮಾಣಪತ್ರಗಳು ಮತ್ತು ಗುರುತಿನ ಚೀಟಿಗಳು' : 'Government Certificates & IDs'}
              </h2>
              <p className="text-xs text-gray-500 mt-0.5">
                {isKn ? `${certificates.length} ರಲ್ಲಿ ${filteredCertificates.length} ಸೇವೆಗಳನ್ನು ತೋರಿಸಲಾಗುತ್ತಿದೆ` : `Showing ${filteredCertificates.length} of ${certificates.length} services`}
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {categories.map((cat) => {
                const count =
                  cat === 'all'
                    ? certificates.length
                    : certificates.filter((c) => c.category === cat).length
                return (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${
                      selectedCategory === cat
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    {cat === 'all' ? 'All' : cat} ({count})
                  </button>
                )
              })}
            </div>
          </div>

          <div className="relative mb-5">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                isKn
                  ? 'ಹೆಸರು (ಉದಾ., PAN, ರೇಷನ್, ಆದಾಯ) ಅಥವಾ ಅಗತ್ಯ ದಾಖಲೆಯ ಮೂಲಕ ಹುಡುಕಿ...'
                  : 'Search by name (e.g., PAN, Ration, Birth), category, or required document...'
              }
              className="w-full pl-10 pr-10 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                title="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {requestedDoc && (
            <div
              className={`mb-4 p-3.5 rounded-xl border flex flex-wrap items-center justify-between gap-3 text-sm ${
                matchedByDoc.length > 0
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-amber-50 border-amber-200 text-amber-900'
              }`}
            >
              <div>
                {matchedByDoc.length > 0 ? (
                  <span>
                    Showing application guide for <strong>&ldquo;{requestedDoc}&rdquo;</strong> — click <strong>Apply Here</strong> on the certificate below.
                  </span>
                ) : (
                  <span>
                    No specific certificate service matched <strong>&ldquo;{requestedDoc}&rdquo;</strong>. Browse all certificates below or obtain it from the issuing institution.
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={clearDocFocus}
                className="px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-xs font-semibold text-gray-700 hover:bg-gray-50 whitespace-nowrap"
              >
                View All Certificates
              </button>
            </div>
          )}

          <div className="space-y-4">
            {filteredCertificates.length === 0 ? (
              <div className="text-center py-10 px-4 bg-gray-50 rounded-xl border border-dashed border-gray-200">
                <Search className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                <p className="text-gray-600 font-medium text-sm">
                  No certificates match &ldquo;{searchQuery}&rdquo;.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('')
                    setSelectedCategory('all')
                  }}
                  className="mt-2 text-xs font-semibold text-emerald-600 hover:underline"
                >
                  Reset filters
                </button>
              </div>
            ) : (
              filteredCertificates.map((cert) => {
                const isDocMatch = matchedByDoc.some((m) => m.id === cert.id)
                return (
                  <CertificateCard
                    key={cert.id}
                    certificate={cert}
                    onVisitSite={handleAutoTrackCertificate}
                    defaultExpanded={isDocMatch}
                    isHighlighted={isDocMatch}
                  />
                )
              })
            )}
          </div>
        </div>

        {/* My Certificates Sidebar */}
        <div className="lg:col-span-4 lg:sticky lg:top-6">
          <MyCertificatesList
            userCertificates={userCertificates}
            onOpenAddModal={() => setShowAddModal(true)}
            onDeleteCertificate={handleDeleteCertificate}
          />
        </div>
      </div>

      {/* Add Certificate Modal */}
      <AddCertificateModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        onAdd={handleAddCertificate}
        certificateOptions={certificates}
      />

      {/* Focused Certificate Popup (when redirected from Schemes / Govt Jobs Get Certificate) */}
      {focusedCertificate && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in"
          onClick={() => setFocusedCertificate(null)}
        >
          <div
            className="bg-white w-full max-w-2xl max-h-[90vh] rounded-2xl shadow-2xl overflow-hidden flex flex-col border border-gray-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6 bg-gradient-to-r from-emerald-700 to-teal-700 text-white flex justify-between items-start gap-4">
              <div className="space-y-1">
                {requestedDoc && (
                  <span className="inline-block text-[11px] font-semibold uppercase tracking-wider px-2.5 py-0.5 bg-white/20 rounded-full">
                    Apply Here · Requested for {requestedDoc}
                  </span>
                )}
                <h2 className="text-2xl font-bold leading-snug">{focusedCertificate.name}</h2>
                {focusedCertificate.nameKn && (
                  <p className="text-sm text-emerald-100">{focusedCertificate.nameKn}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setFocusedCertificate(null)}
                className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white transition-colors"
                aria-label="Close certificate popup"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5 flex-1">
              <div className="flex flex-wrap gap-3 text-xs sm:text-sm">
                <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-100 text-gray-700">
                  <Clock className="w-4 h-4 text-emerald-600" />
                  <span>Processing: <strong>{focusedCertificate.processingTime}</strong></span>
                </div>
                {focusedCertificate.validity && (
                  <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-800">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    <span>Validity: <strong>{focusedCertificate.validity}</strong></span>
                  </div>
                )}
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">
                  Documents Required to Apply
                </h3>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {focusedCertificate.requiredDocs.map((doc) => (
                    <li
                      key={doc}
                      className="flex items-center gap-2 p-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-800"
                    >
                      <CheckSquare className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                      <span>{doc}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {focusedCertificate.procedure && (
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500">
                      How to Apply
                    </h3>
                    <div className="inline-flex rounded-lg bg-gray-100 p-0.5">
                      <button
                        type="button"
                        onClick={() => setPopupMode('online')}
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
                          popupMode === 'online'
                            ? 'bg-white text-emerald-700 shadow-sm'
                            : 'text-gray-600 hover:text-gray-800'
                        }`}
                      >
                        <Globe className="w-3.5 h-3.5" />
                        Online
                      </button>
                      <button
                        type="button"
                        onClick={() => setPopupMode('offline')}
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
                          popupMode === 'offline'
                            ? 'bg-white text-emerald-700 shadow-sm'
                            : 'text-gray-600 hover:text-gray-800'
                        }`}
                      >
                        <Building2 className="w-3.5 h-3.5" />
                        Offline
                      </button>
                    </div>
                  </div>
                  <ol className="space-y-2 bg-gray-50 rounded-xl p-3.5 border border-gray-200">
                    {(focusedCertificate.procedure[popupMode] || []).map((step, index) => (
                      <li key={index} className="flex items-start gap-2.5 text-sm text-gray-700">
                        <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 text-xs font-bold flex items-center justify-center flex-shrink-0 mt-0.5">
                          {index + 1}
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </div>

            <div className="p-4 sm:p-5 bg-gray-50 border-t border-gray-200 flex flex-wrap items-center justify-between gap-3">
              <a
                href={focusedCertificate.website}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => handleAutoTrackCertificate(focusedCertificate)}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-xl text-sm font-semibold shadow-sm hover:from-emerald-700 hover:to-teal-700 transition-all"
              >
                <span>{isKn ? 'ಇಲ್ಲಿ ಅರ್ಜಿ ಸಲ್ಲಿಸಿ — ಅಧಿಕೃತ ಪೋರ್ಟಲ್' : 'Apply Here — Official Portal'}</span>
                <ExternalLink className="w-4 h-4" />
              </a>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={clearDocFocus}
                  className="px-4 py-2.5 bg-white border border-gray-300 text-gray-700 rounded-xl text-sm font-medium hover:bg-gray-100 transition-colors"
                >
                  {isKn ? 'ಎಲ್ಲಾ ಪ್ರಮಾಣಪತ್ರಗಳನ್ನು ನೋಡಿ' : 'View All Certificates'}
                </button>
                <button
                  type="button"
                  onClick={() => setFocusedCertificate(null)}
                  className="px-4 py-2.5 bg-gray-200 text-gray-700 rounded-xl text-sm font-medium hover:bg-gray-300 transition-colors"
                >
                  {isKn ? 'ಮುಚ್ಚಿ' : 'Close'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default CertificateDashboard
