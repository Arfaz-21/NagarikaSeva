import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLanguage } from '../../context/AppContext'
import {
  X,
  ExternalLink,
  Calendar,
  IndianRupee,
  GraduationCap,
  Users,
  CheckCircle2,
  FileText,
  ShieldCheck,
  Clock,
} from 'lucide-react'

const MODAL_TABS = [
  { id: 'overview', labelEn: 'Overview', labelKn: 'ಅವಲೋಕನ' },
  { id: 'qualification', labelEn: 'Qualification & Age Limit', labelKn: 'ವಿದ್ಯಾರ್ಹತೆ ಮತ್ತು ವಯೋಮಿತಿ' },
  { id: 'documents', labelEn: 'Required Documents', labelKn: 'ಅಗತ್ಯ ದಾಖಲೆಗಳು' },
  { id: 'apply', labelEn: 'How to Apply', labelKn: 'ಅರ್ಜಿ ಸಲ್ಲಿಸುವ ವಿಧಾನ' },
]

export default function JobDetailsModal({ job, onClose }) {
  const navigate = useNavigate()
  const language = useLanguage()
  const isKn = language === 'kn'
  const [activeTab, setActiveTab] = useState('overview')

  useEffect(() => {
    setActiveTab('overview')
  }, [job?.id])

  useEffect(() => {
    if (!job) return
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.()
    }
    window.addEventListener('keydown', onKeyDown)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = 'auto'
    }
  }, [job, onClose])

  if (!job) return null

  const statusText = job.statusOverride || 'Open Now'
  const isClosed = statusText.toLowerCase().includes('closed')
  const applyHref = job.applyUrl || job.notificationUrl

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-3xl max-h-[90vh] rounded-2xl shadow-xl overflow-hidden flex flex-col border border-gray-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-6 bg-gradient-to-r from-primary-600 to-primary-800 text-white flex justify-between items-start gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold uppercase px-3 py-0.5 bg-white/15 rounded-full">
                {job.level === 'central' ? 'Central Government' : 'Karnataka State'}
              </span>
              <span className="text-xs font-medium uppercase px-2.5 py-0.5 bg-white/10 rounded-full">
                {job.category}
              </span>
              <span
                className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                  isClosed
                    ? 'bg-amber-400 text-amber-950'
                    : 'bg-green-400 text-green-950'
                }`}
              >
                {statusText}
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold leading-snug">{job.title}</h2>
            <p className="text-sm text-primary-100">
              {job.organisation}
              {job.advtNo ? ` · ${job.advtNo}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors"
            aria-label="Close details"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Selector */}
        <div
          role="tablist"
          aria-label="Job details sections"
          className="px-6 bg-white border-b border-gray-200 flex items-center gap-1 overflow-x-auto"
        >
          {MODAL_TABS.map((tab) => {
            const isActive = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-3 text-xs sm:text-sm font-semibold whitespace-nowrap border-b-2 transition-colors ${
                  isActive
                    ? 'border-primary-600 text-primary-700'
                    : 'border-transparent text-gray-500 hover:text-gray-800 hover:border-gray-300'
                }`}
              >
                {isKn ? tab.labelKn : tab.labelEn}
              </button>
            )
          })}
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {activeTab === 'overview' && (
            <div className="space-y-5">
              {/* Posts & Vacancies and Expected Salary */}
              <div className="space-y-4">
                <div className="p-4 bg-primary-50 border border-primary-100 rounded-xl space-y-1">
                  <span className="text-xs font-bold uppercase text-primary-700 flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5" />
                    Posts &amp; Vacancies
                  </span>
                  <p className="text-sm font-semibold text-gray-900">
                    {job.vacanciesText || (job.vacancies ? `${job.vacancies} Posts` : 'Multiple Posts')}
                  </p>
                  <p className="text-xs text-gray-600">{job.post}</p>
                </div>

                <div className="p-4 bg-green-50 border border-green-100 rounded-xl space-y-1">
                  <span className="text-xs font-bold uppercase text-green-700 flex items-center gap-1.5">
                    <IndianRupee className="w-3.5 h-3.5" />
                    Expected Salary / Stipend
                  </span>
                  <p className="text-sm font-semibold text-gray-900">
                    {job.salary?.text || 'As per government norms'}
                  </p>
                  {job.salary?.payLevel && (
                    <p className="text-xs text-gray-600">{job.salary.payLevel}</p>
                  )}
                </div>
              </div>

              {/* Open & Close Dates */}
              <div className="p-4 bg-gray-50 border border-gray-200 rounded-xl space-y-1.5">
                <span className="text-xs font-bold uppercase text-gray-500 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5" />
                  Open &amp; Close Dates
                </span>
                <p className="text-sm font-medium text-gray-900">
                  {job.openCloseText || `Last Date: ${job.lastDate}`}
                </p>
                {job.examDate && (
                  <p className="text-xs text-gray-600 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    Exam / Schedule: {job.examDate}
                  </p>
                )}
              </div>

              {/* Apply Mode & Fee */}
              <div className="p-4 bg-blue-50 border border-blue-100 rounded-xl text-sm text-blue-900 space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-blue-700" />
                    Apply Mode: {job.applyMode || 'Online'}
                  </span>
                  {job.sourceNote && <span className="text-xs text-blue-700">{job.sourceNote}</span>}
                </div>
                {job.fee?.notes && <p className="text-xs text-blue-800">Fee: {job.fee.notes}</p>}
              </div>

              {/* Selection Process */}
              {job.selectionStages?.length > 0 && (
                <div>
                  <h3 className="text-sm font-bold text-gray-800 mb-2">Selection Process</h3>
                  <div className="flex flex-wrap gap-2">
                    {job.selectionStages.map((stage, i) => (
                      <span
                        key={i}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 text-gray-800 text-xs font-medium rounded-lg"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-primary-600" />
                        {stage}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'qualification' && (
            <div className="space-y-4">
              <div className="p-4 bg-gray-50 border border-gray-200 rounded-xl space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase text-gray-600 flex items-center gap-1.5">
                    <GraduationCap className="w-4 h-4 text-primary-600" />
                    Educational Qualification
                  </span>
                  {job.qualification?.minLevel && (
                    <span className="text-[11px] font-semibold uppercase px-2.5 py-0.5 bg-primary-50 text-primary-700 rounded-full">
                      Min Level: {job.qualification.minLevel}
                    </span>
                  )}
                </div>
                <p className="text-sm text-gray-800 leading-relaxed">
                  {job.qualification?.notes || 'Refer to the official notification for detailed qualification requirements.'}
                </p>
              </div>

              <div className="p-4 bg-gray-50 border border-gray-200 rounded-xl space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase text-gray-600 flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-primary-600" />
                    Age Limit
                  </span>
                  {job.age?.cutoffDate && (
                    <span className="text-xs text-gray-500">
                      As on {job.age.cutoffDate}
                    </span>
                  )}
                </div>

                {job.age ? (
                  <>
                    <p className="text-sm font-semibold text-gray-900">
                      Age: {job.age.min}–{job.age.max} years
                    </p>
                    {job.age.notes && <p className="text-xs text-gray-600">{job.age.notes}</p>}
                    {job.age.relaxation && Object.keys(job.age.relaxation).length > 0 && (
                      <div className="pt-1 flex flex-wrap gap-2">
                        {Object.entries(job.age.relaxation).map(([cat, yrs]) => (
                          <span
                            key={cat}
                            className="text-xs font-medium px-2.5 py-1 bg-white border border-gray-200 rounded-lg text-gray-700 uppercase"
                          >
                            {cat}: +{yrs} yrs
                          </span>
                        ))}
                      </div>
                    )}
                  </>
                ) : (
                  <p className="text-sm text-gray-700">As per official recruitment notification.</p>
                )}
              </div>

              {job.sports?.notes && (
                <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl space-y-1">
                  <span className="text-xs font-bold uppercase text-amber-800">Sports Quota Requirement</span>
                  <p className="text-xs text-amber-900">{job.sports.notes}</p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'documents' && (
            <div>
              <h3 className="text-sm font-bold text-gray-800 mb-3 flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-primary-600" />
                Required Documents
              </h3>
              {job.documents?.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {job.documents.map((doc, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between gap-2 p-3 bg-gray-50 border border-gray-200 rounded-xl text-xs"
                    >
                      <span className="font-medium text-gray-800">{doc}</span>
                      <button
                        type="button"
                        onClick={() => {
                          onClose?.()
                          navigate(`/certificates?doc=${encodeURIComponent(doc)}`)
                        }}
                        className="text-primary-700 bg-primary-50 hover:bg-primary-100 px-2.5 py-1 rounded-md font-semibold whitespace-nowrap"
                      >
                        {isKn ? 'ಪ್ರಮಾಣಪತ್ರ ಪಡೆಯಿರಿ →' : 'Get Certificate →'}
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-gray-600">No specific document list provided. Refer to the official notification.</p>
              )}
            </div>
          )}

          {activeTab === 'apply' && (
            <div>
              <h3 className="text-sm font-bold text-gray-800 mb-3">How to Apply</h3>
              {job.howToApply?.length > 0 ? (
                <ol className="space-y-2.5">
                  {job.howToApply.map((step, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-3 p-3.5 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-700"
                    >
                      <span className="w-6 h-6 rounded-full bg-primary-600 text-white text-xs font-bold flex items-center justify-center flex-shrink-0">
                        {i + 1}
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="text-sm text-gray-600">Use the official platform link below to complete your application.</p>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 sm:p-5 bg-gray-50 border-t border-gray-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            {applyHref && (
              <a
                href={applyHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary-600 text-white rounded-lg text-sm font-semibold hover:bg-primary-700 transition-colors"
              >
                <span>
                  {isClosed
                    ? (isKn ? 'ಸ್ಥಿತಿ / ಪೋರ್ಟಲ್ ಪರಿಶೀಲಿಸಿ' : 'Check Status / Portal')
                    : (isKn ? 'ಅಧಿಕೃತ ಪೋರ್ಟಲ್‌ನಲ್ಲಿ ಅರ್ಜಿ ಸಲ್ಲಿಸಿ' : 'Apply on Official Platform')}
                </span>
                <ExternalLink className="w-4 h-4" />
              </a>
            )}
            {job.notificationUrl && job.notificationUrl !== applyHref && (
              <a
                href={job.notificationUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-white border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-100 transition-colors"
              >
                <span>{isKn ? 'ಅಧಿಸೂಚನೆ' : 'Notification'}</span>
                <ExternalLink className="w-4 h-4" />
              </a>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 bg-gray-200 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-300 transition-colors"
          >
            {isKn ? 'ಮುಚ್ಚಿ' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  )
}
