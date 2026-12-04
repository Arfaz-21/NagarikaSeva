import { CheckCircle, XCircle, ExternalLink, Clock, IndianRupee, Calendar } from 'lucide-react'

export default function ScholarshipCard({ scholarship, onApply }) {
  return (
    <div
      className={`p-4 rounded-lg border-2 transition-all ${
        scholarship.status === 'eligible'
          ? 'border-green-200 bg-green-50 hover:border-green-300'
          : 'border-gray-200 bg-gray-50'
      }`}
    >
      <div className="flex items-start justify-between">
        <div>
          <h3 className="font-semibold text-gray-800">{scholarship.name}</h3>
          <p className="text-sm text-gray-500">{scholarship.provider}</p>
        </div>
        {scholarship.status === 'eligible' ? (
          <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm font-medium flex items-center gap-1">
            <CheckCircle className="w-4 h-4" />
            Eligible
          </span>
        ) : (
          <span className="px-3 py-1 bg-red-100 text-red-700 rounded-full text-sm font-medium flex items-center gap-1">
            <XCircle className="w-4 h-4" />
            Not Eligible
          </span>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-4 text-sm">
        <span className="text-gray-600 flex items-center gap-1">
          <IndianRupee className="w-4 h-4" />
          {scholarship.amount}
        </span>
        <span className="text-gray-600 flex items-center gap-1">
          <Calendar className="w-4 h-4" />
          {scholarship.deadline}
        </span>
        <span className="text-gray-600 flex items-center gap-1">
          <CheckCircle className="w-4 h-4" />
          {scholarship.matchScore}% Match
        </span>
      </div>

      {scholarship.requiredDocs && (
        <div className="mt-3">
          <p className="text-xs text-gray-500 mb-2">Required Documents:</p>
          <div className="flex flex-wrap gap-1">
            {scholarship.requiredDocs.map((doc, i) => (
              <span
                key={i}
                className="px-2 py-0.5 bg-gray-100 text-gray-600 text-xs rounded"
              >
                {doc}
              </span>
            ))}
          </div>
        </div>
      )}

      {scholarship.status === 'eligible' && (
        <button
          onClick={() => onApply?.(scholarship.id)}
          className="mt-3 w-full px-4 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 transition-colors flex items-center justify-center gap-2"
        >
          <ExternalLink className="w-4 h-4" />
          Apply Now
        </button>
      )}
    </div>
  )
}