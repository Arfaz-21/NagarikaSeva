import { useEffect, useState } from 'react'
import { X } from 'lucide-react'
import Input from '../../components/common/Input'
import { useWebsiteContext } from '../../context/WebsiteContext'

function AddCertificateModal({ isOpen, onClose, onAdd, certificateOptions = [] }) {
  const [name, setName] = useState(certificateOptions[0]?.name || 'Income Certificate')
  const [certificateNumber, setCertificateNumber] = useState('')
  const [issueDate, setIssueDate] = useState('')
  const [expiryDate, setExpiryDate] = useState('')
  const [autofilledNotice, setAutofilledNotice] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const { syncContext } = useWebsiteContext()

  useEffect(() => {
    if (isOpen) {
      syncContext({ activeForm: 'add-certificate' })
    }
  }, [isOpen, syncContext])

  useEffect(() => {
    const handleApplyAutofill = (e) => {
      if (e?.detail?.formId !== 'add-certificate') return
      const fields = e.detail.matchedFields || {}
      if (fields.certificateNumber) setCertificateNumber(fields.certificateNumber)
      if (fields.issueDate) setIssueDate(fields.issueDate)
      if (fields.expiryDate) setExpiryDate(fields.expiryDate)
      setAutofilledNotice(true)
    }
    window.addEventListener('jansetu:apply-autofill', handleApplyAutofill)
    return () => window.removeEventListener('jansetu:apply-autofill', handleApplyAutofill)
  }, [])

  if (!isOpen) return null

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!name.trim() || !certificateNumber.trim() || !issueDate || !expiryDate) {
      setError('Please fill in all fields.')
      return
    }
    setError('')
    setSubmitting(true)
    try {
      await onAdd({
        name: name.trim(),
        certificateNumber: certificateNumber.trim(),
        issueDate,
        expiryDate
      })
      setCertificateNumber('')
      setIssueDate('')
      setExpiryDate('')
      onClose()
    } catch (err) {
      setError(err?.message || 'Failed to add certificate')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl border border-gray-100 animate-fade-in">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold text-gray-800">Add Certificate</h2>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <p className="text-gray-500 text-sm mb-4">
          Add a certificate to track its expiry date and get renewal alerts.
        </p>

        {autofilledNotice && (
          <div className="mb-3 p-2 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-lg">
            Autofilled from your approved preview — please review and edit before submitting.
          </div>
        )}

        {error && (
          <div className="mb-4 p-2.5 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Certificate Type
            </label>
            <select
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              {certificateOptions.map((opt) => (
                <option key={opt.id} value={opt.name}>
                  {opt.name}
                </option>
              ))}
              <option value="Other Certificate">Other Certificate</option>
            </select>
          </div>

          <Input
            label="Certificate Number"
            placeholder="e.g., INC-2026-12345"
            value={certificateNumber}
            onChange={(e) => setCertificateNumber(e.target.value)}
          />
          <Input
            label="Issue Date"
            type="date"
            value={issueDate}
            onChange={(e) => setIssueDate(e.target.value)}
          />
          <Input
            label="Expiry Date"
            type="date"
            value={expiryDate}
            onChange={(e) => setExpiryDate(e.target.value)}
          />

          <div className="flex gap-2 mt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors font-medium disabled:opacity-50"
            >
              {submitting ? 'Saving...' : 'Add Certificate'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default AddCertificateModal
