import { useEffect, useMemo, useState } from 'react'
import { FileText, Search, AlertTriangle, ShieldCheck, X, Layers, BookmarkCheck } from 'lucide-react'
import {
  certificatesFeatureAPI,
  FALLBACK_CERTIFICATES,
  FALLBACK_USER_CERTIFICATES,
  enrichUserCertificate
} from './certificateApi'
import CertificateCard from './components/CertificateCard'
import MyCertificatesList from './components/MyCertificatesList'
import AddCertificateModal from './components/AddCertificateModal'

function CertificateDashboard() {
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [certificates, setCertificates] = useState(FALLBACK_CERTIFICATES)
  const [userCertificates, setUserCertificates] = useState(() =>
    FALLBACK_USER_CERTIFICATES.map(enrichUserCertificate)
  )
  const [showAddModal, setShowAddModal] = useState(false)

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

  const filteredCertificates = useMemo(() => {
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
  }, [certificates, searchQuery, selectedCategory])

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
                Certificate Dashboard
              </h1>
              <p className="text-emerald-50/90 mt-1.5 max-w-xl text-sm sm:text-base leading-relaxed">
                Browse official government certificates &amp; IDs, check required documents, follow online or offline application steps, and track your renewals.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-white/10 backdrop-blur-md border border-white/20 shadow-sm">
              <div className="w-9 h-9 rounded-lg bg-white/15 flex items-center justify-center">
                <Layers className="w-4 h-4 text-emerald-100" />
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wider text-emerald-100/80 font-medium">Services</p>
                <p className="text-xl font-bold leading-tight">{certificates.length}</p>
              </div>
            </div>

            <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-white/10 backdrop-blur-md border border-white/20 shadow-sm">
              <div className="w-9 h-9 rounded-lg bg-white/15 flex items-center justify-center">
                <BookmarkCheck className="w-4 h-4 text-emerald-100" />
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wider text-emerald-100/80 font-medium">Tracked</p>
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
                Government Certificates &amp; IDs
              </h2>
              <p className="text-xs text-gray-500 mt-0.5">
                Showing {filteredCertificates.length} of {certificates.length} services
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
              placeholder="Search by name (e.g., PAN, Ration, Birth), category, or required document..."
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
              filteredCertificates.map((cert) => (
                <CertificateCard
                  key={cert.id}
                  certificate={cert}
                  onVisitSite={handleAutoTrackCertificate}
                />
              ))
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
    </div>
  )
}

export default CertificateDashboard
