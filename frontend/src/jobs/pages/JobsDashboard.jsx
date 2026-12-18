import React, { useEffect, useMemo, useState } from 'react'
import { useLocation, Link } from 'react-router-dom'
import {
  Building2,
  Landmark,
  ExternalLink,
  AlertCircle,
  Eye,
  Search,
  Calendar,
  ChevronDown,
} from 'lucide-react'
import { useJobT } from '../i18n/useJobT'
import { getJobs } from '../services/jobsService'
import { isJobExpired, todayIST } from '../engine/matchJobs'
import JobDetailsModal from '../components/JobDetailsModal'

export default function JobsDashboard() {
  const location = useLocation()
  const { t, language } = useJobT()
  const isKn = language === 'kn'
  const isCentral = location.pathname.includes('/jobs/central')
  const [jobs, setJobs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [selectedJob, setSelectedJob] = useState(null)
  const today = todayIST()

  const loadJobs = async () => {
    try {
      setLoading(true)
      setError('')
      const data = await getJobs()
      setJobs(data)
    } catch (err) {
      setError('Unable to load recruitment notifications.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    setCategoryFilter('all')
    setStatusFilter('all')
    setSearchQuery('')
  }, [isCentral])

  useEffect(() => {
    loadJobs()
  }, [])

  const levelJobs = useMemo(
    () => jobs.filter(j => j.level === (isCentral ? 'central' : 'karnataka')),
    [jobs, isCentral]
  )

  const baseFilteredJobs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return levelJobs.filter(job => {
      if (categoryFilter === 'sports') {
        if (!job.sportsQuota) return false
      } else if (categoryFilter !== 'all' && job.category !== categoryFilter) {
        return false
      }
      if (q) {
        const hay = `${job.title} ${job.organisation} ${job.post} ${job.advtNo || ''} ${(job.tags || []).join(' ')}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [levelJobs, categoryFilter, searchQuery])

  const { activeJobs, expiredJobs } = useMemo(() => {
    const active = []
    const expired = []
    baseFilteredJobs.forEach(job => {
      if (isJobExpired(job, today)) {
        expired.push(job)
      } else {
        active.push(job)
      }
    })
    return { activeJobs: active, expiredJobs: expired }
  }, [baseFilteredJobs, today])

  const visibleActiveJobs = statusFilter === 'expired' ? [] : activeJobs
  const visibleExpiredJobs = statusFilter === 'active' ? [] : expiredJobs

  const renderJobCard = (job, expired = false) => {
    const statusText = job.statusOverride || (expired ? 'Expired' : 'Open Now')
    const isClosed = expired || statusText.toLowerCase().includes('closed')
    const applyHref = job.applyUrl || job.notificationUrl

    return (
      <div
        key={job.id}
        onClick={() => setSelectedJob(job)}
        className={`rounded-xl border p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between space-y-4 cursor-pointer ${
          expired
            ? 'bg-gray-50 border-gray-200 hover:border-gray-300 opacity-90'
            : 'bg-white border-gray-200 hover:border-primary-300'
        }`}
      >
        <div className="space-y-1.5">
          <h3 className="text-lg font-bold text-gray-900 leading-snug">{job.title}</h3>
          <p className="text-xs font-semibold text-gray-500 uppercase">{job.organisation}</p>
        </div>

        <div className="pt-3 border-t border-gray-100 space-y-3">
          <div className="flex items-start gap-1.5 text-xs text-gray-600 font-medium">
            <Calendar className={`w-3.5 h-3.5 mt-0.5 flex-shrink-0 ${expired ? 'text-amber-600' : 'text-primary-600'}`} />
            <span>{job.openCloseText || `Open: ${job.applicationStart || '-'} · Close: ${job.lastDate}`}</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                setSelectedJob(job)
              }}
              className="flex-1 py-2 bg-primary-50 text-primary-700 rounded-lg font-semibold text-sm hover:bg-primary-100 transition-colors inline-flex items-center justify-center gap-1.5"
            >
              <Eye className="w-4 h-4" />
              <span>{isKn ? 'ವಿವರಗಳನ್ನು ನೋಡಿ' : 'View Details'}</span>
            </button>

            <a
              href={applyHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className={`px-4 py-2 rounded-lg font-semibold text-sm transition-colors inline-flex items-center justify-center gap-1.5 ${
                isClosed
                  ? 'bg-gray-700 text-white hover:bg-gray-800'
                  : 'bg-primary-600 text-white hover:bg-primary-700'
              }`}
            >
              <span>{isClosed ? (isKn ? 'ಪೋರ್ಟಲ್' : 'Portal') : (isKn ? 'ಅರ್ಜಿ ಸಲ್ಲಿಸಿ' : 'Apply')}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-fade-in pb-12">
      <div className="bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-primary-50 text-primary-700 rounded-full text-xs font-bold uppercase tracking-wider">
            {isCentral ? <Building2 className="w-4 h-4" /> : <Landmark className="w-4 h-4" />}
            <span>{isCentral ? (isKn ? 'ಕೇಂದ್ರ ಸರ್ಕಾರ' : 'Central Government') : (isKn ? 'ಕರ್ನಾಟಕ ರಾಜ್ಯ' : 'Karnataka State')}</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-gray-900">
            {isCentral ? t('central_jobs') : t('karnataka_jobs')}
          </h2>
          <p className="text-gray-600 text-sm">
            {isCentral
              ? (isKn
                ? 'ಸಕ್ರಿಯ ಬ್ಯಾಂಕಿಂಗ್, ರೈಲ್ವೆ, ರಕ್ಷಣಾ ಮತ್ತು ಕ್ರೀಡಾ ಕೋಟಾ ನೇಮಕಾತಿಗಳನ್ನು ನೋಡಿ, ವಿವರಗಳನ್ನು ಪರಿಶೀಲಿಸಿ ಮತ್ತು ಅಧಿಕೃತ ಪೋರ್ಟಲ್‌ಗಳಲ್ಲಿ ಅರ್ಜಿ ಸಲ್ಲಿಸಿ.'
                : 'Browse active banking, railways, defence, and sports quota recruitments, inspect full details, and apply on official portals.')
              : (isKn
                ? 'ಸಕ್ರಿಯ KEA, ಅರಣ್ಯ, ಶಾಲಾ ಶಿಕ್ಷಣ, ನ್ಯಾಯಾಂಗ ಮತ್ತು KPTCL ಕರ್ನಾಟಕ ರಾಜ್ಯ ನೇಮಕಾತಿಗಳನ್ನು ನೋಡಿ, ವಿವರಗಳನ್ನು ಪರಿಶೀಲಿಸಿ ಮತ್ತು ಅಧಿಕೃತ ಪೋರ್ಟಲ್‌ಗಳಲ್ಲಿ ಅರ್ಜಿ ಸಲ್ಲಿಸಿ.'
                : 'Browse active KEA, Forest, School Education, Judiciary, and KPTCL Karnataka state recruitments, inspect full details, and apply on official portals.')}
          </p>
        </div>
        <Link
          to="/jobs/eligibility"
          className="px-5 py-3 bg-primary-600 text-white rounded-xl font-semibold text-sm hover:bg-primary-700 transition-colors whitespace-nowrap"
        >
          {t('check_eligibility')}
        </Link>
      </div>

      {/* Filter Bar */}
      {!loading && !error && (
        <div className="bg-white rounded-xl border border-gray-200 p-4 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                isCentral
                  ? (isKn ? 'ಪರೀಕ್ಷೆ, ಬ್ಯಾಂಕ್, ರೈಲ್ವೆ ಅಥವಾ ಹುದ್ದೆಯ ಮೂಲಕ ಹುಡುಕಿ...' : 'Search by exam, bank, railway, or post...')
                  : (isKn ? 'ಪರೀಕ್ಷೆ, KEA, KPTCL, ನ್ಯಾಯಾಲಯ ಅಥವಾ ಹುದ್ದೆಯ ಮೂಲಕ ಹುಡುಕಿ...' : 'Search by exam, KEA, KPTCL, court, or post...')
              }
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
            />
          </div>
          <div className="relative md:w-56">
            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full pl-3.5 pr-9 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none appearance-none cursor-pointer"
            >
              <option value="all">{isKn ? 'ಎಲ್ಲಾ' : 'All'} ({levelJobs.length})</option>
              {isCentral ? (
                <>
                  <option value="banking">{isKn ? 'ಬ್ಯಾಂಕಿಂಗ್' : 'Banking'}</option>
                  <option value="railways">{isKn ? 'ರೈಲ್ವೆ' : 'Railways'}</option>
                  <option value="police-defence">{isKn ? 'ರಕ್ಷಣಾ' : 'Defence'}</option>
                  <option value="sports">{isKn ? 'ಕ್ರೀಡಾ ಕೋಟಾ' : 'Sports Quota'}</option>
                </>
              ) : (
                <>
                  <option value="fire-services">{isKn ? 'ಅಗ್ನಿಶಾಮಕ ಮತ್ತು ತುರ್ತು ಸೇವೆ' : 'Fire & Emergency'}</option>
                  <option value="forest">{isKn ? 'ಅರಣ್ಯ ಇಲಾಖೆ' : 'Forest Department'}</option>
                  <option value="education">{isKn ? 'ಶಾಲಾ ಶಿಕ್ಷಣ' : 'School Education'}</option>
                  <option value="judiciary">{isKn ? 'ನ್ಯಾಯಾಂಗ / ನ್ಯಾಯಾಲಯಗಳು' : 'Judiciary / Courts'}</option>
                  <option value="energy">{isKn ? 'ವಿದ್ಯುತ್ / KPTCL' : 'Power / KPTCL'}</option>
                </>
              )}
            </select>
            <ChevronDown className="w-4 h-4 text-gray-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
          <div className="relative md:w-56">
            <select
              aria-label="Filter active or expired exams"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full pl-3.5 pr-9 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none appearance-none cursor-pointer"
            >
              <option value="all">{isKn ? 'ಎಲ್ಲಾ ದಿನಾಂಕಗಳು' : 'All Dates'} ({baseFilteredJobs.length})</option>
              <option value="active">{isKn ? 'ಸಕ್ರಿಯ ಮತ್ತು ಮುಂಬರುವ' : 'Active & Upcoming'} ({activeJobs.length})</option>
              <option value="expired">{isKn ? 'ಅವಧಿ ಮುಗಿದವು' : 'Already Expired'} ({expiredJobs.length})</option>
            </select>
            <ChevronDown className="w-4 h-4 text-gray-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>
      )}

      {loading ? (
        <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center text-gray-500 font-medium">
          Loading recruitments...
        </div>
      ) : error ? (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-8 text-center space-y-3 text-red-800">
          <AlertCircle className="w-10 h-10 text-red-600 mx-auto" />
          <p className="font-semibold">{error}</p>
          <button
            type="button"
            onClick={loadJobs}
            className="px-5 py-2 bg-red-600 text-white rounded-lg font-medium hover:bg-red-700 transition-colors"
          >
            Retry
          </button>
        </div>
      ) : visibleActiveJobs.length === 0 && visibleExpiredJobs.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center text-gray-500">
          No recruitments match your filters.
        </div>
      ) : (
        <div className="space-y-8">
          {visibleActiveJobs.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {visibleActiveJobs.map(job => renderJobCard(job, false))}
            </div>
          )}

          {visibleExpiredJobs.length > 0 && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-gray-200">
                <h3 className="text-base font-bold text-gray-700">
                  {isKn ? `ಅವಧಿ ಮುಗಿದ ಪರೀಕ್ಷೆಗಳು (${visibleExpiredJobs.length})` : `Already Expired Exams (${visibleExpiredJobs.length})`}
                </h3>
                <span className="text-xs font-medium text-gray-500">
                  {isKn ? `${today} ಕ್ಕಿಂತ ಮುಂಚಿನ ಕೊನೆಯ ದಿನಾಂಕ` : `Closing date before ${today}`}
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {visibleExpiredJobs.map(job => renderJobCard(job, true))}
              </div>
            </div>
          )}
        </div>
      )}

      <JobDetailsModal job={selectedJob} onClose={() => setSelectedJob(null)} />
    </div>
  )
}
