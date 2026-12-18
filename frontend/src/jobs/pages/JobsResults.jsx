import React, { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ExternalLink, AlertCircle, Eye, Calendar, ChevronDown } from 'lucide-react'
import { useLanguage } from '../../context/AppContext'
import { getJobs } from '../services/jobsService'
import { getGeneralProfile } from '../services/profileStorage'
import { evaluateJobEligibility, isJobExpired, todayIST } from '../engine/matchJobs'
import JobDetailsModal from '../components/JobDetailsModal'

export default function JobsResults() {
  const [searchParams, setSearchParams] = useSearchParams()
  const jobId = searchParams.get('job')
  const [jobs, setJobs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [modalJob, setModalJob] = useState(null)
  const today = todayIST()
  const language = useLanguage()
  const isKn = language === 'kn'
  const profile = useMemo(() => getGeneralProfile(), [])

  const matchedJobs = useMemo(() => {
    const hasProfileAnswers = Boolean(profile && (profile.dob || profile.qualification || profile.state || profile.socialCategory))
    if (!hasProfileAnswers) return jobs
    return jobs.filter(job => {
      const result = evaluateJobEligibility(job, profile)
      return result.status !== 'not_eligible'
    })
  }, [jobs, profile])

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
    loadJobs()
  }, [])

  useEffect(() => {
    if (jobId && jobs.length > 0) {
      const found = jobs.find(j => j.id === jobId)
      if (found) setModalJob(found)
    }
  }, [jobId, jobs])

  const closeModal = () => {
    setModalJob(null)
    if (jobId) setSearchParams({})
  }

  const { activeJobs, expiredJobs } = useMemo(() => {
    const active = []
    const expired = []
    matchedJobs.forEach(job => {
      if (isJobExpired(job, today)) {
        expired.push(job)
      } else {
        active.push(job)
      }
    })
    return { activeJobs: active, expiredJobs: expired }
  }, [matchedJobs, today])

  const visibleActiveJobs = statusFilter === 'expired' ? [] : activeJobs
  const visibleExpiredJobs = statusFilter === 'active' ? [] : expiredJobs

  const renderJobCard = (job, expired = false) => {
    const statusText = job.statusOverride || (expired ? 'Expired' : 'Open Now')
    const isClosed = expired || statusText.toLowerCase().includes('closed')
    const applyHref = job.applyUrl || job.notificationUrl

    return (
      <div
        key={job.id}
        onClick={() => setModalJob(job)}
        className={`rounded-xl border p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between space-y-4 cursor-pointer ${
          expired
            ? 'bg-gray-50 border-gray-200 hover:border-gray-300 opacity-90'
            : 'bg-white border-gray-200 hover:border-primary-300'
        }`}
      >
        <div className="space-y-1.5">
          <h4 className="text-lg font-bold text-gray-900 leading-snug">{job.title}</h4>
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
                setModalJob(job)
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
    <div className="max-w-7xl mx-auto space-y-8 animate-fade-in pb-16 px-4">
      <div className="bg-white rounded-2xl border border-gray-200 p-8 shadow-sm flex flex-col md:flex-row items-center justify-between gap-6">
        <div>
          <span className="text-xs font-bold uppercase px-3 py-1 bg-green-100 text-green-800 rounded-full">
            {isKn ? 'ಅರ್ಹತಾ ಫಲಿತಾಂಶಗಳು' : 'Eligibility Results'}
          </span>
          <h2 className="text-3xl font-bold text-gray-900 mt-2">
            {isKn ? 'ಹೊಂದಿಕೆಯಾಗುವ ಸರ್ಕಾರಿ ನೇಮಕಾತಿಗಳು' : 'Matching Government Recruitments'}
          </h2>
          <p className="text-gray-600 mt-1">
            {profile?.qualification
              ? (isKn
                ? `ನಿಮ್ಮ ಉತ್ತರಗಳಿಗೆ ಹೊಂದಿಕೆಯಾಗುವ ${matchedJobs.length} ನೇಮಕಾತಿಗಳನ್ನು ತೋರಿಸಲಾಗುತ್ತಿದೆ.`
                : `Showing ${matchedJobs.length} recruitments matching your answers.`)
              : (isKn
                ? 'ಸಕ್ರಿಯ ಮತ್ತು ಮುಂಬರುವ ಕೇಂದ್ರ ಹಾಗೂ ಕರ್ನಾಟಕ ನೇಮಕಾತಿಗಳನ್ನು ತೋರಿಸಲಾಗುತ್ತಿದೆ.'
                : 'Showing active & upcoming Central and Karnataka recruitments.')}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {!loading && !error && (
            <div className="relative">
              <select
                aria-label="Filter active or expired exams"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="pl-3.5 pr-9 py-3 border border-gray-300 rounded-xl text-sm font-medium text-gray-700 bg-white focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none appearance-none cursor-pointer"
              >
                <option value="all">{isKn ? 'ಎಲ್ಲಾ ದಿನಾಂಕಗಳು' : 'All Dates'} ({matchedJobs.length})</option>
                <option value="active">{isKn ? 'ಸಕ್ರಿಯ ಮತ್ತು ಮುಂಬರುವ' : 'Active & Upcoming'} ({activeJobs.length})</option>
                <option value="expired">{isKn ? 'ಅವಧಿ ಮುಗಿದವು' : 'Already Expired'} ({expiredJobs.length})</option>
              </select>
              <ChevronDown className="w-4 h-4 text-gray-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          )}
          <Link
            to="/jobs/eligibility"
            className="px-6 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold rounded-xl transition-colors"
          >
            {isKn ? 'ಉತ್ತರಗಳನ್ನು ನವೀಕರಿಸಿ' : 'Update Answers'}
          </Link>
        </div>
      </div>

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
          No recruitments match the selected date status.
        </div>
      ) : (
        <div className="space-y-8">
          {visibleActiveJobs.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {visibleActiveJobs.map(job => renderJobCard(job, false))}
            </div>
          )}

          {visibleExpiredJobs.length > 0 && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-gray-200">
                <h3 className="text-base font-bold text-gray-700">
                  Already Expired Exams ({visibleExpiredJobs.length})
                </h3>
                <span className="text-xs font-medium text-gray-500">
                  Closing date before {today}
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {visibleExpiredJobs.map(job => renderJobCard(job, true))}
              </div>
            </div>
          )}
        </div>
      )}

      <JobDetailsModal job={modalJob} onClose={closeModal} />
    </div>
  )
}
