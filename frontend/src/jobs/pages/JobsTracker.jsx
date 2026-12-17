import React from 'react'
import { Link } from 'react-router-dom'
import { Briefcase, Calendar, CheckCircle2 } from 'lucide-react'
import { useJobT } from '../i18n/useJobT'

export default function JobsTracker() {
  const { t } = useJobT()

  return (
    <div className="max-w-7xl mx-auto space-y-8 animate-fade-in pb-16 px-4">
      <div className="bg-gradient-to-r from-primary-800 to-primary-900 rounded-2xl p-8 text-white shadow-xl flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/20 rounded-full text-xs font-bold uppercase tracking-wider">
            <Briefcase className="w-4 h-4" />
            <span>Tracker Dashboard</span>
          </div>
          <h2 className="text-3xl font-black">{t('application_tracker')}</h2>
          <p className="text-primary-100 text-lg">Monitor your job application stages, registration numbers, and exam dates.</p>
        </div>
        <Link
          to="/jobs/central"
          className="px-6 py-3.5 bg-white text-primary-900 rounded-xl font-bold hover:bg-primary-50 transition-colors shadow-lg whitespace-nowrap"
        >
          Explore Jobs
        </Link>
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 p-16 text-center space-y-4 shadow-sm">
        <Briefcase className="w-16 h-16 text-gray-300 mx-auto" />
        <h3 className="text-2xl font-bold text-gray-800">No job applications tracked yet</h3>
        <p className="text-gray-500 max-w-md mx-auto">Browse Central and Karnataka government recruitments and click "Track" to monitor your progress here.</p>
        <Link
          to="/jobs/central"
          className="inline-block px-8 py-3.5 bg-primary-600 text-white rounded-xl font-bold hover:bg-primary-700 shadow-md transition-all mt-4"
        >
          Browse Central Jobs
        </Link>
      </div>
    </div>
  )
}
