import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Briefcase, Building2, Landmark, ArrowRight, ShieldCheck, AlertCircle } from 'lucide-react'
import { useJobT } from '../i18n/useJobT'
import { getJobs } from '../services/jobsService'

export default function JobsHome() {
  const { t, language } = useJobT()
  const isKn = language === 'kn'
  const [jobs, setJobs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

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

  const centralCount = jobs.filter(j => j.level === 'central').length
  const karnatakaCount = jobs.filter(j => j.level === 'karnataka').length

  return (
    <div className="max-w-7xl mx-auto space-y-8 animate-fade-in pb-12">
      {/* Hero Strip */}
      <section className="bg-gradient-to-r from-primary-600 to-primary-800 rounded-2xl p-8 text-white shadow-lg">
        <div className="max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 bg-white/20 rounded-full text-xs font-semibold tracking-wider uppercase">
            <Briefcase className="w-4 h-4" />
            <span>#{t('jobs_title').replace(/\s+/g, '')}</span>
          </div>
          <h2 className="text-3xl lg:text-4xl font-bold">
            {t('explore_jobs')}
          </h2>
          <p className="text-primary-100 text-base lg:text-lg leading-relaxed">
            {isKn
              ? 'ಕೇಂದ್ರ ಮತ್ತು ಕರ್ನಾಟಕ ರಾಜ್ಯ ಸರ್ಕಾರದ ನೇಮಕಾತಿ ಅಧಿಸೂಚನೆಗಳನ್ನು ಹುಡುಕಿ ಮತ್ತು ನಿಮ್ಮ ಅರ್ಹತೆಯನ್ನು ತಕ್ಷಣ ಪರಿಶೀಲಿಸಿ.'
              : 'Discover Central and Karnataka State government recruitment notifications and check your personalized eligibility instantly.'}
          </p>
          <div className="pt-2 flex flex-wrap gap-4">
            <Link
              to="/jobs/eligibility"
              className="px-6 py-3.5 bg-white text-primary-700 rounded-xl font-bold shadow-md hover:bg-primary-50 transition-colors inline-flex items-center gap-2"
            >
              {t('check_eligibility')}
              <ArrowRight className="w-5 h-5" />
            </Link>
          </div>
        </div>
      </section>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-red-800 text-sm flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={loadJobs}
            className="px-4 py-1.5 bg-red-600 text-white rounded-lg font-medium hover:bg-red-700 transition-colors"
          >
            Retry
          </button>
        </div>
      )}

      {/* Two Large Entry Cards */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Link
          to="/jobs/central"
          className="group bg-white p-8 rounded-2xl border border-gray-200 shadow-sm hover:shadow-xl hover:border-primary-300 transition-all flex items-center justify-between"
        >
          <div className="space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center shadow-inner group-hover:scale-110 transition-transform">
              <Building2 className="w-7 h-7" />
            </div>
            <h3 className="text-2xl font-bold text-gray-900 group-hover:text-primary-700 transition-colors">{t('central_jobs')}</h3>
            <p className="text-gray-500 text-sm">
              {isKn ? 'ರೈಲ್ವೆ, ಬ್ಯಾಂಕಿಂಗ್, ರಕ್ಷಣಾ ಮತ್ತು ಕ್ರೀಡಾ ಕೋಟಾ ನೇಮಕಾತಿಗಳು' : 'Railways, SSC, UPSC, Banking, Defence & Central PSUs'}
            </p>
            <div className="inline-block px-3 py-1 bg-emerald-50 text-emerald-800 text-xs font-black uppercase rounded-full">
              {loading ? (isKn ? 'ಲೋಡ್ ಆಗುತ್ತಿದೆ...' : 'Loading...') : `${centralCount} ${isKn ? 'ನೇಮಕಾತಿಗಳು' : 'Open Recruitments'}`}
            </div>
          </div>
          <ArrowRight className="w-6 h-6 text-gray-400 group-hover:text-primary-600 group-hover:translate-x-1 transition-all" />
        </Link>

        <Link
          to="/jobs/karnataka"
          className="group bg-white p-8 rounded-2xl border border-gray-200 shadow-sm hover:shadow-xl hover:border-primary-300 transition-all flex items-center justify-between"
        >
          <div className="space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-orange-100 text-orange-700 flex items-center justify-center shadow-inner group-hover:scale-110 transition-transform">
              <Landmark className="w-7 h-7" />
            </div>
            <h3 className="text-2xl font-bold text-gray-900 group-hover:text-primary-700 transition-colors">{t('karnataka_jobs')}</h3>
            <p className="text-gray-500 text-sm">
              {isKn ? 'KEA, ಅರಣ್ಯ ಇಲಾಖೆ, ಶಾಲಾ ಶಿಕ್ಷಣ, ನ್ಯಾಯಾಂಗ ಮತ್ತು KPTCL' : 'KPSC, KEA, Karnataka Police & State Departments'}
            </p>
            <div className="inline-block px-3 py-1 bg-orange-50 text-orange-800 text-xs font-black uppercase rounded-full">
              {loading ? (isKn ? 'ಲೋಡ್ ಆಗುತ್ತಿದೆ...' : 'Loading...') : `${karnatakaCount} ${isKn ? 'ನೇಮಕಾತಿಗಳು' : 'Open Recruitments'}`}
            </div>
          </div>
          <ArrowRight className="w-6 h-6 text-gray-400 group-hover:text-primary-600 group-hover:translate-x-1 transition-all" />
        </Link>
      </section>

      {/* Safety Notice */}
      <section className="bg-amber-50 border border-amber-200 rounded-xl p-5 text-amber-900 text-sm flex items-center gap-3">
        <ShieldCheck className="w-6 h-6 text-amber-700 flex-shrink-0" />
        <p><strong>{isKn ? 'ಸುರಕ್ಷತಾ ಸೂಚನೆ:' : 'Safety Notice:'}</strong> {t('safety_notice')}</p>
      </section>
    </div>
  )
}
