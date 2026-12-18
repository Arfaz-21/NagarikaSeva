import React, { useState, useEffect, useMemo } from 'react'
import { useSearchParams, useNavigate, Link } from 'react-router-dom'
import { Search, Filter, CheckCircle2, XCircle, HelpCircle, ExternalLink, ArrowRight, ShieldCheck, ChevronDown, ChevronUp, Phone, Globe } from 'lucide-react'
import { useT } from '../i18n/useT'
import { useLanguage } from '../../context/AppContext'
import schemesDataRaw from '../data/schemes.json'
import { getProfile, hasProfileAnswers } from '../services/profileStorage'
import { matchSchemes } from '../engine/matchSchemes'
import categoriesData from '../data/categories.json'

const allSchemes = schemesDataRaw.schemes

export default function ResultsPage() {
  const { t } = useT()
  const language = useLanguage()
  const isKn = language === 'kn'
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()

  const profile = getProfile()
  const hasAnswers = hasProfileAnswers(profile)

  // Filters from URL
  const queryParam = searchParams.get('q') || ''
  const categoryParam = searchParams.get('category') || ''
  const ministryParam = searchParams.get('ministry') || ''
  const levelParam = searchParams.get('level') || 'all'
  const schemeParam = searchParams.get('scheme') || ''
  const sortParam = searchParams.get('sort') || 'best'

  const [search, setSearch] = useState(queryParam)
  const [selectedCategory, setSelectedCategory] = useState(categoryParam)
  const [selectedMinistry, setSelectedMinistry] = useState(ministryParam)
  const [selectedLevel, setSelectedLevel] = useState(levelParam)
  const [sortBy, setSortBy] = useState(sortParam)
  const [showNotEligible, setShowNotEligible] = useState(false)
  const [page, setPage] = useState(1)
  const [selectedScheme, setSelectedScheme] = useState(null)
  const [modalInitialTab, setModalInitialTab] = useState('overview')

  // Open details modal if ?scheme=id in URL
  useEffect(() => {
    if (schemeParam) {
      const found = allSchemes.find(s => s.id === schemeParam)
      if (found) {
        setModalInitialTab('overview')
        setSelectedScheme(matchSchemes(profile, [found])[0])
      }
    }
  }, [schemeParam])

  // Computed scored schemes
  const scoredSchemes = useMemo(() => {
    if (hasAnswers) {
      return matchSchemes(profile, allSchemes)
    } else {
      // If no profile answers, evaluate all with default empty profile
      return matchSchemes({}, allSchemes)
    }
  }, [profile, hasAnswers])

  // Filtered schemes
  const filteredSchemes = useMemo(() => {
    return scoredSchemes.filter(item => {
      const s = item.scheme
      if (selectedLevel !== 'all' && s.level !== selectedLevel) return false
      if (selectedCategory && s.category !== selectedCategory) return false
      if (selectedMinistry && s.ministry !== selectedMinistry) return false
      if (search.trim()) {
        const q = search.toLowerCase()
        const matchesName = s.name_en.toLowerCase().includes(q) || (s.name_kn && s.name_kn.includes(q))
        const matchesTag = s.tags && s.tags.some(tag => tag.toLowerCase().includes(q))
        const matchesMinistry = s.ministry && s.ministry.toLowerCase().includes(q)
        if (!matchesName && !matchesTag && !matchesMinistry) return false
      }
      if (!hasAnswers) return true // show all if no profile
      if (!showNotEligible && item.status === 'not_eligible') return false
      return true
    }).sort((a, b) => {
      if (sortBy === 'alphabetical') {
        return a.scheme.name_en.localeCompare(b.scheme.name_en)
      }
      return 0 // default engine sort (best match)
    })
  }, [scoredSchemes, selectedLevel, selectedCategory, selectedMinistry, search, showNotEligible, hasAnswers, sortBy])

  const paginatedSchemes = filteredSchemes.slice(0, page * 12)

  const openModal = (item, tab = 'overview') => {
    setModalInitialTab(tab)
    setSelectedScheme(item)
  }

  const getPortalUrl = (scheme) =>
    scheme.apply_url ||
    (scheme.level === 'state' && scheme.state === 'KA'
      ? 'https://sevasindhu.karnataka.gov.in'
      : 'https://www.myscheme.gov.in')

  const clearAllFilters = () => {
    setSearch('')
    setSelectedCategory('')
    setSelectedMinistry('')
    setSelectedLevel('all')
    setSortBy('best')
    setSearchParams({})
  }

  return (
    <div className="max-w-7xl mx-auto space-y-8 animate-fade-in pb-16 px-4">
      {/* Non-Karnataka state notice banner */}
      {profile.state && profile.state !== 'KA' && (
        <div className="bg-amber-50 border border-amber-200 p-4 rounded-xl text-amber-900 text-sm font-medium flex items-center gap-3">
          <HelpCircle className="w-5 h-5 text-amber-600 flex-shrink-0" />
          <span>State schemes for {profile.state} are not available yet. Showing Central schemes.</span>
        </div>
      )}

      {/* Banner if no profile answers vs Update Answers header when answers exist */}
      {!hasAnswers ? (
        <div className="bg-gradient-to-r from-primary-600 to-primary-800 rounded-2xl p-6 text-white shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <HelpCircle className="w-9 h-9 text-primary-100 flex-shrink-0" />
            <div>
              <h3 className="text-lg font-bold">
                {isKn ? 'ನಿಮಗೆ ಅರ್ಹವಿರುವ ಯೋಜನೆಗಳನ್ನು ಕಂಡುಕೊಳ್ಳಿ' : "Discover Schemes You're Eligible For"}
              </h3>
              <p className="text-primary-100 text-sm mt-0.5">
                {isKn
                  ? 'ನಿಮ್ಮ ಅರ್ಹತೆಗೆ ಹೊಂದುವ ಸರ್ಕಾರಿ ಯೋಜನೆಗಳನ್ನು ಕಂಡುಕೊಳ್ಳಲು ಕೆಲವು ಸರಳ ಪ್ರಶ್ನೆಗಳಿಗೆ ಉತ್ತರಿಸಿ.'
                  : 'Answer a few simple questions to find matching government schemes.'}
              </p>
            </div>
          </div>
          <Link
            to="/schemes/find"
            className="px-5 py-2.5 bg-white text-primary-700 rounded-lg font-medium hover:bg-primary-50 transition-colors whitespace-nowrap"
          >
            {t('find_schemes')}
          </Link>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase px-3 py-1 bg-green-100 text-green-800 rounded-full">
              {isKn ? 'ಅರ್ಹತಾ ಫಲಿತಾಂಶಗಳು' : 'Eligibility Results'}
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mt-2">
              {isKn ? 'ಹೊಂದಾಣಿಕೆಯಾಗುವ ಸರ್ಕಾರಿ ಯೋಜನೆಗಳು' : 'Matching Government Schemes'}
            </h2>
            <p className="text-gray-600 text-sm mt-1">
              {isKn
                ? `ನಿಮ್ಮ ಉಳಿಸಿದ ಉತ್ತರಗಳ ಆಧಾರದ ಮೇಲೆ ${filteredSchemes.length} ಯೋಜನೆಗಳನ್ನು ಮೌಲ್ಯಮಾಪನ ಮಾಡಲಾಗಿದೆ.`
                : `Showing ${filteredSchemes.length} schemes evaluated against your saved answers.`}
            </p>
          </div>
          <Link
            to="/schemes/find?step=6"
            className="px-6 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold rounded-xl transition-colors whitespace-nowrap text-center"
          >
            {isKn ? 'ಉತ್ತರಗಳನ್ನು ನವೀಕರಿಸಿ' : 'Update Answers'}
          </Link>
        </div>
      )}

      {/* Search & Filter Bar */}
      <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row gap-3 items-center justify-between">
          <div className="relative flex-1 w-full">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isKn ? 'ಯೋಜನೆಯ ಹೆಸರು, ಕೀವರ್ಡ್ ಅಥವಾ ಸಚಿವಾಲಯದ ಮೂಲಕ ಹುಡುಕಿ...' : 'Search schemes by name, keyword, or ministry...'}
              className="w-full pl-11 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none text-sm"
            />
          </div>

          <div className="flex flex-wrap gap-2.5 w-full md:w-auto">
            <select
              value={selectedLevel}
              onChange={(e) => setSelectedLevel(e.target.value)}
              className="px-3.5 py-2.5 border border-gray-300 rounded-lg bg-white text-sm font-medium text-gray-700 outline-none focus:ring-2 focus:ring-primary-500"
            >
              <option value="all">{isKn ? 'ಎಲ್ಲಾ ಹಂತಗಳು' : 'All Levels'}</option>
              <option value="central">{isKn ? 'ಕೇಂದ್ರ ಯೋಜನೆಗಳು' : 'Central Schemes'}</option>
              <option value="state">{isKn ? 'ಕರ್ನಾಟಕ ಯೋಜನೆಗಳು' : 'Karnataka Schemes'}</option>
            </select>

            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-3.5 py-2.5 border border-gray-300 rounded-lg bg-white text-sm font-medium text-gray-700 outline-none focus:ring-2 focus:ring-primary-500"
            >
              <option value="">{isKn ? 'ಎಲ್ಲಾ ವರ್ಗಗಳು' : 'All Categories'}</option>
              {categoriesData.categories.map(cat => (
                <option key={cat} value={cat}>{cat.replace('-', ' ').toUpperCase()}</option>
              ))}
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-3.5 py-2.5 border border-gray-300 rounded-lg bg-white text-sm font-medium text-gray-700 outline-none focus:ring-2 focus:ring-primary-500"
            >
              <option value="best">{isKn ? 'ಉತ್ತಮ ಹೊಂದಾಣಿಕೆ' : 'Best Match'}</option>
              <option value="alphabetical">{isKn ? 'ಅ - ಆ (A - Z)' : 'A - Z'}</option>
            </select>
          </div>
        </div>

        {/* Active Filter Chips & Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-gray-100">
          <div className="flex flex-wrap items-center gap-2">
            {(search || selectedCategory || selectedMinistry || selectedLevel !== 'all') && (
              <button
                onClick={clearAllFilters}
                className="text-xs font-semibold text-red-600 bg-red-50 px-3 py-1.5 rounded-lg hover:bg-red-100 transition-colors"
              >
                {t('clear_all')}
              </button>
            )}
            {selectedLevel !== 'all' && (
              <span className="text-xs font-semibold bg-primary-50 text-primary-700 px-3 py-1 rounded-full uppercase">
                Level: {selectedLevel}
              </span>
            )}
            {selectedCategory && (
              <span className="text-xs font-semibold bg-blue-100 text-blue-800 px-3 py-1 rounded-full uppercase">
                Category: {selectedCategory}
              </span>
            )}
            {selectedMinistry && (
              <span className="text-xs font-semibold bg-amber-100 text-amber-800 px-3 py-1 rounded-full uppercase">
                Ministry: {selectedMinistry}
              </span>
            )}
          </div>

          {hasAnswers && (
            <label className="flex items-center gap-2 cursor-pointer font-medium text-sm text-gray-700 select-none">
              <input
                type="checkbox"
                checked={showNotEligible}
                onChange={(e) => setShowNotEligible(e.target.checked)}
                className="w-4 h-4 text-primary-600 rounded focus:ring-primary-500"
              />
              <span>{isKn ? 'ಅರ್ಹವಲ್ಲದ ಯೋಜನೆಗಳನ್ನೂ ತೋರಿಸಿ' : 'Show not eligible schemes'}</span>
            </label>
          )}
        </div>
      </div>

      {/* Schemes Grid */}
      {paginatedSchemes.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-xl border border-gray-200 shadow-sm space-y-4">
          <HelpCircle className="w-12 h-12 text-gray-300 mx-auto" />
          <h3 className="text-lg font-semibold text-gray-800">
            {isKn ? 'ಯಾವುದೇ ಯೋಜನೆಗಳು ಹೊಂದಾಣಿಕೆಯಾಗಲಿಲ್ಲ. ಫಿಲ್ಟರ್‌ಗಳನ್ನು ಬದಲಾಯಿಸಿ ನೋಡಿ.' : 'No schemes match. Try changing filters.'}
          </h3>
          <button
            onClick={clearAllFilters}
            className="px-5 py-2.5 bg-primary-600 text-white rounded-lg font-medium hover:bg-primary-700 transition-colors"
          >
            {isKn ? 'ಫಿಲ್ಟರ್‌ಗಳನ್ನು ಮರುಹೊಂದಿಸಿ' : 'Reset Filters'}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {paginatedSchemes.map(item => {
            const s = item.scheme

            return (
              <div
                key={s.id}
                onClick={() => openModal(item, 'overview')}
                className="group bg-white rounded-xl border border-gray-200 p-5 shadow-sm hover:shadow-md hover:border-primary-300 transition-all flex flex-col justify-between cursor-pointer relative overflow-hidden"
              >
                <div>
                  {/* Badges */}
                  <div className="flex justify-between items-start gap-2 mb-3">
                    <span className={`text-[11px] font-semibold uppercase px-2.5 py-0.5 rounded-full ${
                      s.level === 'central' ? 'bg-blue-100 text-blue-700' : 'bg-orange-100 text-orange-700'
                    }`}>
                      {isKn
                        ? (s.level === 'central' ? 'ಕೇಂದ್ರ ಯೋಜನೆ' : 'ಕರ್ನಾಟಕ ರಾಜ್ಯ')
                        : (s.level === 'central' ? 'Central Scheme' : 'Karnataka State')}
                    </span>
                    <span className="text-[11px] font-medium uppercase tracking-wider text-gray-500 bg-gray-100 px-2.5 py-0.5 rounded-full">
                      {s.category}
                    </span>
                  </div>

                  <h4 className="text-lg font-semibold text-gray-800 group-hover:text-primary-700 transition-colors mb-1 leading-snug">
                    {isKn ? (s.name_kn || s.name_en) : s.name_en}
                  </h4>

                  <p className="text-xs font-medium text-gray-500 mb-3">
                    {s.ministry || (isKn ? 'ಭಾರತ ಸರ್ಕಾರ / ಕರ್ನಾಟಕ ಸರ್ಕಾರ' : 'Government of India / Karnataka')}
                  </p>

                  <p className="text-gray-600 text-sm line-clamp-2 leading-relaxed mb-4">
                    {isKn ? (s.benefits_kn || s.benefits_en) : s.benefits_en}
                  </p>
                </div>

                <div className="space-y-3 pt-3 border-t border-gray-100">
                  {/* Eligibility Counts (met / to check / failed) */}
                  {hasAnswers && (() => {
                    const met = item.matched.length
                    const toCheck = item.unknown.length
                    const failed = item.failed.length
                    const total = met + toCheck + failed
                    const metPct = total === 0 ? (item.status === 'eligible' ? 100 : 0) : (met / total) * 100
                    const checkPct = total === 0 ? 0 : (toCheck / total) * 100
                    const failPct = total === 0 ? 0 : (failed / total) * 100

                    return (
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-1 text-xs font-semibold mb-1.5">
                          <span className={
                            item.status === 'eligible' ? 'text-green-700' : item.status === 'partial' ? 'text-amber-600' : 'text-red-600'
                          }>
                            {isKn
                              ? (item.status === 'eligible' ? 'ಅರ್ಹರು' : item.status === 'partial' ? 'ಭಾಗಶಃ ಅರ್ಹರು' : 'ಅರ್ಹರಲ್ಲ')
                              : (item.status === 'eligible' ? 'Eligible' : item.status === 'partial' ? 'Partially Eligible' : 'Not Eligible')}
                          </span>
                          <span className="text-gray-600">
                            {total === 0
                              ? (isKn ? 'ಎಲ್ಲರಿಗೂ ಮುಕ್ತವಾಗಿದೆ' : 'Open to all')
                              : (isKn
                                  ? `${met} ಪೂರೈಸಿದೆ · ${toCheck} ಪರಿಶೀಲಿಸಬೇಕು · ${failed} ವಿಫಲವಾಗಿದೆ`
                                  : `${met} met · ${toCheck} to check · ${failed} failed`)}
                          </span>
                        </div>
                        <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden flex">
                          {metPct > 0 && (
                            <div className="h-full bg-green-500 transition-all duration-500" style={{ width: `${metPct}%` }} />
                          )}
                          {checkPct > 0 && (
                            <div className="h-full bg-amber-400 transition-all duration-500" style={{ width: `${checkPct}%` }} />
                          )}
                          {failPct > 0 && (
                            <div className="h-full bg-red-500 transition-all duration-500" style={{ width: `${failPct}%` }} />
                          )}
                        </div>
                      </div>
                    )
                  })()}

                  {/* Buttons */}
                  <div className="flex items-center gap-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        openModal(item, 'overview')
                      }}
                      className="flex-1 py-2 bg-primary-50 text-primary-700 rounded-lg font-medium text-sm hover:bg-primary-100 transition-colors text-center"
                    >
                      {t('view_details')}
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        openModal(item, 'apply')
                      }}
                      className="px-4 py-2 rounded-lg font-medium text-sm transition-colors flex items-center justify-center gap-1.5 bg-primary-600 text-white hover:bg-primary-700"
                    >
                      <span>{isKn ? 'ಅರ್ಜಿ ಸಲ್ಲಿಸಿ' : 'Apply'}</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Load More */}
      {paginatedSchemes.length < filteredSchemes.length && (
        <div className="text-center pt-6">
          <button
            onClick={() => setPage(p => p + 1)}
            className="px-6 py-2.5 bg-white border border-primary-600 text-primary-600 rounded-lg font-medium hover:bg-primary-600 hover:text-white transition-colors"
          >
            {isKn
              ? `ಇನ್ನಷ್ಟು ಯೋಜನೆಗಳನ್ನು ಲೋಡ್ ಮಾಡಿ (${filteredSchemes.length - paginatedSchemes.length} ಬಾಕಿ ಇದೆ)`
              : `Load More Schemes (${filteredSchemes.length - paginatedSchemes.length} remaining)`}
          </button>
        </div>
      )}

      {/* Details Modal */}
      {selectedScheme && (
        <SchemeModal
          item={selectedScheme}
          initialTab={modalInitialTab}
          portalUrl={getPortalUrl(selectedScheme.scheme)}
          onClose={() => {
            setSelectedScheme(null)
            if (schemeParam) setSearchParams({})
          }}
          hasAnswers={hasAnswers}
          navigate={navigate}
          isKn={isKn}
        />
      )}
    </div>
  )
}

// Scheme Details Modal Component
function SchemeModal({ item, initialTab = 'overview', portalUrl, onClose, hasAnswers, navigate, isKn }) {
  const s = item.scheme
  const [activeTab, setActiveTab] = useState(initialTab)
  const tabLabels = isKn
    ? { overview: 'ಸಾರಾಂಶ', eligibility: 'ಅರ್ಹತೆ', documents: 'ದಾಖಲೆಗಳು', apply: 'ಅರ್ಜಿ ಸಲ್ಲಿಸಿ' }
    : { overview: 'overview', eligibility: 'eligibility', documents: 'documents', apply: 'apply' }

  useEffect(() => {
    setActiveTab(initialTab)
  }, [initialTab, s.id])

  // Accessible focus trap & Escape key listener
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = 'auto'
    }
  }, [onClose])

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div
        className="bg-white w-full max-w-4xl max-h-[90vh] rounded-3xl shadow-2xl overflow-hidden flex flex-col border border-gray-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="p-6 bg-gradient-to-r from-primary-600 to-primary-800 text-white flex justify-between items-start">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5">
              <span className="text-xs font-semibold uppercase px-3 py-0.5 bg-white/15 rounded-full">
                {isKn
                  ? (s.level === 'central' ? 'ಕೇಂದ್ರ ಯೋಜನೆ' : 'ಕರ್ನಾಟಕ ರಾಜ್ಯ')
                  : (s.level === 'central' ? 'Central Scheme' : 'Karnataka State')}
              </span>
              <span className="text-xs font-medium uppercase tracking-wider text-primary-100">
                {s.category}
              </span>
            </div>
            <h2 className="text-2xl font-bold leading-tight">{isKn ? (s.name_kn || s.name_en) : s.name_en}</h2>
            {!isKn && s.name_kn && <h3 className="text-base font-medium text-primary-100">{s.name_kn}</h3>}
            {isKn && s.name_kn && s.name_en && <h3 className="text-base font-medium text-primary-100">{s.name_en}</h3>}
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center font-semibold text-lg transition-colors"
          >
            ✕
          </button>
        </div>

        {/* Modal Tabs */}
        <div className="flex border-b border-gray-200 bg-gray-50 px-6">
          {['overview', 'eligibility', 'documents', 'apply'].map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`py-3.5 px-5 font-semibold text-xs sm:text-sm uppercase tracking-wider border-b-2 transition-colors ${
                activeTab === tab
                  ? 'border-primary-600 text-primary-700 bg-white'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              {tabLabels[tab]}
            </button>
          ))}
        </div>

        {/* Modal Body */}
        <div className="p-8 overflow-y-auto space-y-6 flex-1">
          {activeTab === 'overview' && (
            <div className="space-y-6 animate-fade-in">
              {/* Scheme Tag & Title Summary */}
              <div className="bg-gray-50 px-5 py-3.5 rounded-xl border border-gray-200 flex flex-wrap items-center justify-between gap-2 text-xs font-bold tracking-wide text-gray-700 uppercase">
                <span>
                  {s.level === 'central' ? 'CENTRAL SCHEME' : 'KARNATAKA STATE'} · {s.category} ·{' '}
                  <span className="normal-case text-gray-900">
                    {s.name_en}
                    {s.name_kn ? ` (${s.name_kn})` : ''}
                  </span>
                </span>
              </div>

              <div>
                <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">
                  {isKn ? 'ಪ್ರಯೋಜನಗಳ ಸಾರಾಂಶ' : 'Benefits Summary'}
                </h4>
                <p className="text-base font-medium text-gray-900 leading-relaxed bg-primary-50 p-5 rounded-xl border border-primary-100">
                  {isKn ? (s.benefits_kn || s.benefits_en) : s.benefits_en}
                </p>
                {!isKn && s.benefits_kn && (
                  <p className="text-sm text-primary-700 mt-2 px-1">{s.benefits_kn}</p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-6">
                <div className="bg-gray-50 p-6 rounded-2xl border border-gray-200 space-y-2">
                  <span className="text-xs font-bold text-gray-400 uppercase">
                    {isKn ? 'ಸಚಿವಾಲಯ / ಇಲಾಖೆ' : 'Ministry / Department'}
                  </span>
                  <p className="font-bold text-gray-800 text-lg">
                    {s.ministry || (isKn ? 'ಭಾರತ ಸರ್ಕಾರ / ಕರ್ನಾಟಕ ಸರ್ಕಾರ' : 'Government of India / Karnataka')}
                  </p>
                </div>
              </div>

              {/* Quick Eligibility & Key Details */}
              <div className="bg-gray-50 p-5 rounded-2xl border border-gray-200 space-y-3">
                <span className="text-xs font-bold text-gray-400 uppercase block">
                  {isKn ? 'ಪ್ರಮುಖ ವ್ಯಾಪ್ತಿ ಮತ್ತು ಮುಖ್ಯಾಂಶಗಳು' : 'Key Coverage & Highlights'}
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="bg-white p-3 rounded-xl border border-gray-200">
                    <span className="text-gray-400 uppercase block">{isKn ? 'ವ್ಯಾಪ್ತಿ' : 'Coverage'}</span>
                    <span className="font-bold text-gray-800">
                      {isKn
                        ? (s.level === 'central' ? 'ಭಾರತದಾದ್ಯಂತ' : 'ಕರ್ನಾಟಕ')
                        : (s.level === 'central' ? 'All India' : 'Karnataka')}
                    </span>
                  </div>
                  <div className="bg-white p-3 rounded-xl border border-gray-200">
                    <span className="text-gray-400 uppercase block">{isKn ? 'ವಯೋಮಿತಿ' : 'Age Limit'}</span>
                    <span className="font-bold text-gray-800">
                      {s.eligibility?.minAge || s.eligibility?.maxAge
                        ? `${s.eligibility?.minAge ?? 0}–${s.eligibility?.maxAge ?? (isKn ? 'ಯಾವುದೇ' : 'Any')} ${isKn ? 'ವರ್ಷ' : 'yrs'}`
                        : (isKn ? 'ಎಲ್ಲಾ ವಯಸ್ಸಿನವರು' : 'All ages')}
                    </span>
                  </div>
                  <div className="bg-white p-3 rounded-xl border border-gray-200">
                    <span className="text-gray-400 uppercase block">{isKn ? 'ದಾಖಲೆಗಳು' : 'Documents'}</span>
                    <span className="font-bold text-gray-800">
                      {s.documents?.length || 0} {isKn ? 'ಅಗತ್ಯವಿದೆ' : 'required'}
                    </span>
                  </div>
                  <div className="bg-white p-3 rounded-xl border border-gray-200">
                    <span className="text-gray-400 uppercase block">{isKn ? 'ಅರ್ಜಿ ವಿಧಾನ' : 'Apply Mode'}</span>
                    <span className="font-bold text-gray-800">
                      {isKn
                        ? (s.apply_url ? 'ಆನ್‌ಲೈನ್ ಪೋರ್ಟಲ್' : 'ಪೋರ್ಟಲ್ / ಸಿಎಸ್‌ಸಿ')
                        : (s.apply_url ? 'Online Portal' : 'Portal / CSC')}
                    </span>
                  </div>
                </div>
                {s.tags && s.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {s.tags.map((tag, i) => (
                      <span key={i} className="px-2.5 py-0.5 bg-white border border-gray-200 text-gray-600 rounded-full text-xs font-medium">
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Source Note, Official Portal & Helpline */}
              {(s.sourceNote || s.apply_url || s.helpline) && (
                <div className="bg-blue-50 p-4 rounded-xl text-blue-900 text-sm space-y-2 border border-blue-100">
                  {s.sourceNote && (
                    <div>
                      <strong>Source Note &amp; Helpline:</strong> {s.sourceNote}
                    </div>
                  )}
                  <div className="flex flex-wrap items-center gap-4 text-xs font-semibold">
                    {s.apply_url && (
                      <a
                        href={s.apply_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-blue-700 hover:underline"
                      >
                        <Globe className="w-3.5 h-3.5" />
                        <span>Official portal: {s.apply_url.replace(/^https?:\/\//, '')}</span>
                      </a>
                    )}
                    {s.helpline && (
                      <span className="inline-flex items-center gap-1.5 text-blue-800">
                        <Phone className="w-3.5 h-3.5" />
                        <span>Toll-free helpline: {s.helpline}</span>
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'eligibility' && (
            <div className="space-y-6 animate-fade-in">
              <h4 className="text-lg font-bold text-gray-900">
                {isKn ? 'ಅರ್ಹತಾ ವಿವರಣೆ' : 'Eligibility Breakdown'}
              </h4>

              {!hasAnswers ? (
                <div className="bg-amber-50 border border-amber-200 p-6 rounded-2xl text-center space-y-3">
                  <p className="font-bold text-amber-900">
                    {isKn
                      ? 'ನಿಮ್ಮ ವೈಯಕ್ತಿಕ ಅರ್ಹತಾ ವಿವರಣೆಯನ್ನು ನೋಡಲು ಪ್ರೊಫೈಲ್ ಮೌಲ್ಯಮಾಪನವನ್ನು ಪೂರ್ಣಗೊಳಿಸಿ.'
                      : 'Complete the profile assessment to see your personalized eligibility breakdown.'}
                  </p>
                  <Link to="/schemes/find" className="inline-block px-6 py-2.5 bg-amber-600 text-white rounded-xl font-bold shadow-md">
                    {isKn ? 'ನಿಮಗಾಗಿ ಯೋಜನೆಗಳನ್ನು ಹುಡುಕಿ' : 'Find Schemes For You'}
                  </Link>
                </div>
              ) : item.matched.length + item.failed.length + item.unknown.length === 0 ? (
                <p className="text-gray-500">
                  {isKn ? 'ಈ ಯೋಜನೆಗೆ ಯಾವುದೇ ನಿರ್ದಿಷ್ಟ ಅರ್ಹತಾ ಮಾನದಂಡಗಳನ್ನು ನಿಗದಿಪಡಿಸಿಲ್ಲ.' : 'This scheme has no specific eligibility criteria defined.'}
                </p>
              ) : (
                <div className="space-y-3">
                  {item.matched.map((m, i) => (
                    <div key={i} className="flex items-center justify-between p-4 bg-green-50 rounded-xl border border-green-200">
                      <div className="flex items-center gap-3">
                        <CheckCircle2 className="w-6 h-6 text-green-600 flex-shrink-0" />
                        <div>
                          <strong className="text-green-900 capitalize block">{m.criterion}</strong>
                          <span className="text-xs text-green-700">Expected: {JSON.stringify(m.expected)} | Your answer: {JSON.stringify(m.actual)}</span>
                        </div>
                      </div>
                      <span className="text-xs font-black uppercase bg-green-200 text-green-800 px-3 py-1 rounded-full">Matched</span>
                    </div>
                  ))}

                  {item.failed.map((f, i) => (
                    <div key={i} className="flex items-center justify-between p-4 bg-red-50 rounded-xl border border-red-200">
                      <div className="flex items-center gap-3">
                        <XCircle className="w-6 h-6 text-red-600 flex-shrink-0" />
                        <div>
                          <strong className="text-red-900 capitalize block">{f.criterion}</strong>
                          <span className="text-xs text-red-700">Expected: {JSON.stringify(f.expected)} | Your answer: {JSON.stringify(f.actual)}</span>
                        </div>
                      </div>
                      <span className="text-xs font-black uppercase bg-red-200 text-red-800 px-3 py-1 rounded-full">Failed</span>
                    </div>
                  ))}

                  {item.unknown.map((u, i) => (
                    <div key={i} className="flex items-center justify-between p-4 bg-amber-50 rounded-xl border border-amber-200">
                      <div className="flex items-center gap-3">
                        <HelpCircle className="w-6 h-6 text-amber-600 flex-shrink-0" />
                        <div>
                          <strong className="text-amber-900 capitalize block">{u.criterion}</strong>
                          <span className="text-xs text-amber-700">Question skipped or not answered</span>
                        </div>
                      </div>
                      <span className="text-xs font-black uppercase bg-amber-200 text-amber-800 px-3 py-1 rounded-full">Unknown</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'documents' && (
            <div className="space-y-6 animate-fade-in">
              <h4 className="text-lg font-bold text-gray-900">
                {isKn ? 'ಅಗತ್ಯವಿರುವ ದಾಖಲೆಗಳು' : 'Documents Required'}
              </h4>
              {!s.documents || s.documents.length === 0 ? (
                <p className="text-gray-500">
                  {isKn ? 'ಯಾವುದೇ ನಿರ್ದಿಷ್ಟ ದಾಖಲೆಗಳನ್ನು ಪಟ್ಟಿ ಮಾಡಲಾಗಿಲ್ಲ.' : 'No specific documents listed.'}
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {s.documents.map((doc, i) => {
                    const lowerDoc = doc.toLowerCase()
                    const isCert =
                      lowerDoc.includes('certificate') ||
                      lowerDoc.includes('aadhaar') ||
                      lowerDoc.includes('adhar') ||
                      lowerDoc.includes('ration') ||
                      lowerDoc.includes('udid') ||
                      lowerDoc.includes('pan card') ||
                      lowerDoc.includes('rtc') ||
                      lowerDoc.includes('fruits') ||
                      lowerDoc.includes('voter')
                    return (
                      <div key={i} className="flex items-center justify-between gap-3 p-4 bg-gray-50 rounded-2xl border border-gray-200">
                        <span className="font-bold text-gray-800">{doc}</span>
                        {isCert && (
                          <button
                            onClick={() => {
                              onClose()
                              navigate(`/certificates?doc=${encodeURIComponent(doc)}`)
                            }}
                            className="text-xs font-semibold text-primary-700 bg-primary-50 hover:bg-primary-100 px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap"
                          >
                            {isKn ? 'ಪ್ರಮಾಣಪತ್ರ ಪಡೆಯಿರಿ →' : 'Get Certificate →'}
                          </button>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )}

          {activeTab === 'apply' && (
            <div className="space-y-5 animate-fade-in">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h4 className="text-lg font-semibold text-gray-800">
                  {isKn ? 'ಅರ್ಜಿ ಸಲ್ಲಿಸುವ ವಿಧಾನ' : 'How to Apply'}
                </h4>
                <a
                  href={portalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 transition-colors"
                >
                  <span>
                    {isKn
                      ? (s.apply_url ? 'ಅಧಿಕೃತ ಪೋರ್ಟಲ್‌ನಲ್ಲಿ ಅರ್ಜಿ ಸಲ್ಲಿಸಿ' : 'ಪೋರ್ಟಲ್ ಮೂಲಕ ಅರ್ಜಿ ಸಲ್ಲಿಸಿ')
                      : (s.apply_url ? 'Apply on Official Portal' : 'Apply via Portal')}
                  </span>
                  <ExternalLink className="w-4 h-4" />
                </a>
              </div>
              {!s.steps || s.steps.length === 0 ? (
                <p className="text-gray-500">
                  {isKn ? 'ಅರ್ಜಿ ಹಂತಗಳನ್ನು ನಿರ್ದಿಷ್ಟಪಡಿಸಲಾಗಿಲ್ಲ.' : 'Application steps not specified.'}
                </p>
              ) : (
                <div className="space-y-3">
                  {s.steps.map((step, i) => (
                    <div key={i} className="flex items-start gap-3.5 p-4 bg-gray-50 rounded-xl border border-gray-200">
                      <div className="w-7 h-7 rounded-full bg-primary-600 text-white text-sm font-semibold flex items-center justify-center flex-shrink-0">
                        {i + 1}
                      </div>
                      <p className="font-medium text-gray-800 pt-0.5 text-sm">{step}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-5 bg-gray-50 border-t border-gray-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <a
              href={portalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 px-5 py-2.5 bg-primary-600 text-white rounded-lg font-medium hover:bg-primary-700 transition-colors"
            >
              <span>{isKn ? 'ಈಗಲೇ ಅರ್ಜಿ ಸಲ್ಲಿಸಿ' : 'Apply Now'}</span>
              <ExternalLink className="w-4 h-4" />
            </a>
            {activeTab !== 'apply' && (
              <button
                onClick={() => setActiveTab('apply')}
                className="px-4 py-2.5 bg-white border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-100 transition-colors"
              >
                {isKn ? 'ಅರ್ಜಿ ಸಲ್ಲಿಸುವ ವಿಧಾನ' : 'How to Apply'}
              </button>
            )}
          </div>

          <button
            onClick={onClose}
            className="px-5 py-2.5 bg-gray-200 text-gray-700 rounded-lg font-medium hover:bg-gray-300 transition-colors"
          >
            {isKn ? 'ಮುಚ್ಚಿ' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  )
}
