import { FileText, CheckCircle, Edit2 } from 'lucide-react'

const mockFormFields = [
  { label: 'Full Name', value: 'Rajesh Kumar', filled: true },
  { label: 'Aadhaar Number', value: '1234-5678-9012', filled: true },
  { label: 'Date of Birth', value: '15/08/2000', filled: true },
  { label: 'Annual Family Income', value: '₹2,50,000', filled: true },
  { label: 'Category', value: 'OBC', filled: true },
  { label: 'SSLC Percentage', value: '85%', filled: true },
  { label: 'PUC Percentage', value: '82%', filled: true },
  { label: 'Bank Account Number', value: '', filled: false },
  { label: 'IFSC Code', value: '', filled: false },
  { label: 'Mobile Number', value: '', filled: false },
]

export default function AutoFillDemo({ isVisible = true }) {
  if (!isVisible) return null

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6 animate-fade-in">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
          <FileText className="w-5 h-5 text-primary-600" />
          Auto-Fill Demo (SSP/NSP)
        </h2>
        <span className="text-xs px-2 py-1 bg-yellow-100 text-yellow-700 rounded">
          Proof of Concept
        </span>
      </div>

      <p className="text-sm text-gray-500 mb-4">
        This demo shows how OCR-extracted data can pre-fill scholarship application forms.
        Fields with green checkmarks are auto-filled from your uploaded documents.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-80 overflow-y-auto">
        {mockFormFields.map((field, i) => (
          <div key={i} className={`p-3 rounded-lg border ${
            field.filled ? 'bg-green-50 border-green-200' : 'bg-gray-50 border-gray-200'
          }`}>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-medium text-gray-600">{field.label}</label>
              {field.filled && (
                <CheckCircle className="w-4 h-4 text-green-500" />
              )}
            </div>
            <input
              type="text"
              value={field.value}
              className="w-full px-3 py-1.5 bg-white border border-gray-300 rounded text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
              disabled={field.filled}
            />
          </div>
        ))}
      </div>

      <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
        <p className="text-xs text-blue-800">
          <strong>Note:</strong> This is a Proof-of-Concept demonstration. Live submission to SSP/NSP
          portals requires official API authorization. Data shown here is from your OCR extraction.
        </p>
      </div>
    </div>
  )
}