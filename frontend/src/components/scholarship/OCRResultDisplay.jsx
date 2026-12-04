import { Eye, CheckCircle } from 'lucide-react'

export default function OCRResultDisplay({ extractedData }) {
  if (!extractedData) return null

  const fields = [
    { label: 'Name', value: extractedData.name },
    { label: 'Aadhaar Number', value: extractedData.aadhaarNumber },
    { label: 'Annual Income', value: extractedData.income },
    { label: 'Percentage', value: extractedData.percentage },
  ]

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6 animate-fade-in">
      <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
        <Eye className="w-5 h-5 text-primary-600" />
        Extracted Information
      </h2>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {fields.map((field, i) => (
          <div key={i} className="bg-gray-50 rounded-lg p-4">
            <p className="text-xs text-gray-500 mb-1">{field.label}</p>
            <p className="font-medium text-gray-800">{field.value}</p>
          </div>
        ))}
      </div>
    </div>
  )
}