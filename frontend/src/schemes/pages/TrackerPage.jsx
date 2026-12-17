import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { BookmarkCheck, Trash2, ExternalLink, AlertCircle, CheckCircle2, Clock, FileText, ChevronDown } from 'lucide-react'
import { useT } from '../i18n/useT'
import { getTrackedSchemes, updateTrackedScheme, removeTrackedScheme, getStages } from '../services/trackerService'

export default function TrackerPage() {
  const { t } = useT()
  const [tracked, setTracked] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const stages = getStages()

  const loadTracked = async () => {
    try {
      setLoading(true)
      const data = await getTrackedSchemes()
      setTracked(data)
    } catch (err) {
      setError('Failed to load tracked applications.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadTracked()
  }, [])

  const handleStageChange = async (id, newStage) => {
    try {
      await updateTrackedScheme(id, { stage: newStage })
      setTracked(prev => prev.map(item => item.id === id ? { ...item, stage: newStage } : item))
      setSuccess('Application stage updated successfully.')
      setTimeout(() => setSuccess(''), 3000)
    } catch (err) {
      setError(err.message)
      setTimeout(() => setError(''), 3000)
    }
  }

  const handleUpdateField = async (id, field, value) => {
    try {
      await updateTrackedScheme(id, { [field]: value })
      setTracked(prev => prev.map(item => item.id === id ? { ...item, [field]: value } : item))
    } catch (err) {
      setError(err.message)
      setTimeout(() => setError(''), 3000)
    }
  }

  const handleRemove = async (id) => {
    try {
      await removeTrackedScheme(id)
      setTracked(prev => prev.filter(item => item.id !== id))
      setSuccess('Application removed from tracker.')
      setTimeout(() => setSuccess(''), 3000)
    } catch (err) {
      setError(err.message)
      setTimeout(() => setError(''), 3000)
    }
  }

  return (
    <div className="max-w-7xl mx-auto space-y-8 animate-fade-in pb-16 px-4">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-green-800 to-green-900 rounded-2xl p-8 text-white shadow-xl flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/20 rounded-full text-xs font-bold uppercase tracking-wider backdrop-blur-md">
            <BookmarkCheck className="w-4 h-4" />
            <span>Tracker Dashboard</span>
          </div>
          <h2 className="text-3xl font-black">Application Tracker</h2>
          <p className="text-green-100 text-lg">Monitor your scheme application stages, reference IDs, and notes.</p>
        </div>
        <Link
          to="/schemes/results"
          className="px-6 py-3.5 bg-white text-green-900 rounded-xl font-bold hover:bg-green-50 transition-colors shadow-lg whitespace-nowrap"
        >
          Explore More Schemes
        </Link>
      </div>

      {/* Notifications */}
      {success && (
        <div className="bg-green-50 border border-green-200 text-green-800 px-6 py-4 rounded-2xl font-bold flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 text-green-600" />
          <span>{success}</span>
        </div>
      )}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-800 px-6 py-4 rounded-2xl font-bold flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-red-600" />
          <span>{error}</span>
        </div>
      )}

      {/* Tracker List */}
      {loading ? (
        <div className="text-center py-20 text-gray-400 font-bold">Loading tracked applications...</div>
      ) : tracked.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-200 p-16 text-center space-y-4 shadow-sm">
          <FileText className="w-16 h-16 text-gray-300 mx-auto" />
          <h3 className="text-2xl font-bold text-gray-800">No applications tracked yet</h3>
          <p className="text-gray-500 max-w-md mx-auto">Browse government schemes and click "Track Application" to monitor your progress here.</p>
          <Link
            to="/schemes/results"
            className="inline-block px-8 py-3.5 bg-green-700 text-white rounded-xl font-bold hover:bg-green-800 shadow-md transition-all mt-4"
          >
            Browse Schemes
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6">
          {tracked.map(item => (
            <div
              key={item.id}
              className="bg-white rounded-2xl border border-gray-200 p-6 md:p-8 shadow-sm hover:shadow-md transition-all space-y-6"
            >
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-gray-100 pb-6">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-green-700 bg-green-50 px-3 py-1 rounded-full">
                    Tracked Scheme
                  </span>
                  <h3 className="text-2xl font-black text-gray-900 mt-2">{item.schemeName}</h3>
                </div>
                <button
                  onClick={() => handleRemove(item.id)}
                  className="flex items-center gap-2 text-red-600 hover:text-red-700 font-bold text-sm bg-red-50 hover:bg-red-100 px-4 py-2 rounded-xl transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Remove</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                {/* Stage Select */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider">Application Stage</label>
                  <select
                    value={item.stage}
                    onChange={(e) => handleStageChange(item.id, e.target.value)}
                    className="w-full p-3 border border-gray-300 rounded-xl bg-white font-bold text-gray-800 outline-none focus:ring-4 focus:ring-green-500/10 focus:border-green-500"
                  >
                    {stages.map(st => (
                      <option key={st.value} value={st.value}>{st.label}</option>
                    ))}
                  </select>
                </div>

                {/* Reference ID */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider">Acknowledgement ID (max 40)</label>
                  <input
                    type="text"
                    maxLength={40}
                    value={item.referenceId || ''}
                    placeholder="e.g. ACK-2026-9812"
                    onChange={(e) => handleUpdateField(item.id, 'referenceId', e.target.value)}
                    className="w-full p-3 border border-gray-300 rounded-xl bg-white font-bold text-gray-800 outline-none focus:ring-4 focus:ring-green-500/10 focus:border-green-500"
                  />
                </div>

                {/* Applied Date */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider">Applied Date</label>
                  <input
                    type="date"
                    value={item.appliedDate || ''}
                    onChange={(e) => handleUpdateField(item.id, 'appliedDate', e.target.value)}
                    className="w-full p-3 border border-gray-300 rounded-xl bg-white font-bold text-gray-800 outline-none focus:ring-4 focus:ring-green-500/10 focus:border-green-500"
                  />
                </div>

                {/* Notes */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider">Notes</label>
                  <input
                    type="text"
                    value={item.notes || ''}
                    placeholder="Add personal notes..."
                    onChange={(e) => handleUpdateField(item.id, 'notes', e.target.value)}
                    className="w-full p-3 border border-gray-300 rounded-xl bg-white font-bold text-gray-800 outline-none focus:ring-4 focus:ring-green-500/10 focus:border-green-500"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
