import { useState } from 'react'
import { Upload, FileText, CheckCircle, XCircle, AlertCircle, Loader2, Trash2, Eye, GraduationCap, ArrowRight } from 'lucide-react'
import { useWebsiteContext } from '../context/WebsiteContext'
import DocumentUpload from '../components/scholarship/DocumentUpload'
import FilePreview from '../components/scholarship/FilePreview'
import OCRResultDisplay from '../components/scholarship/OCRResultDisplay'
import ScholarshipCard from '../components/scholarship/ScholarshipCard'
import DocumentChecklist from '../components/scholarship/DocumentChecklist'
import AutoFillDemo from '../components/scholarship/AutoFillDemo'
import { CheckCircle as CC } from 'lucide-react'

function ScholarshipDashboard() {
  const [uploadedFiles, setUploadedFiles] = useState([])
  const [isDragging, setIsDragging] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const { syncContext } = useWebsiteContext()

  const handleDragOver = (e) => {
    e.preventDefault()
    setIsDragging(true)
  }

  const handleDragLeave = (e) => {
    e.preventDefault()
    setIsDragging(false)
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setIsDragging(false)
    const files = Array.from(e.dataTransfer.files)
    handleFiles(files)
  }

  const handleFileSelect = (e) => {
    const files = Array.from(e.target.files)
    handleFiles(files)
  }

  const handleFiles = (files) => {
    const newFiles = files.map(file => ({
      id: Date.now() + Math.random(),
      name: file.name,
      size: file.size,
      type: file.type,
      file: file,
      status: 'pending',
      extractedData: null
    }))
    setUploadedFiles(prev => [...prev, ...newFiles])
  }

  const removeFile = (id) => {
    setUploadedFiles(prev => prev.filter(f => f.id !== id))
  }

  const processOCR = async () => {
    setIsProcessing(true)
    // Simulate OCR processing
    setTimeout(() => {
      setUploadedFiles(prev => prev.map(f => ({
        ...f,
        status: 'done',
        extractedData: {
          name: 'Rajesh Kumar',
          aadhaarNumber: '1234-5678-9012',
          income: '2,50,000',
          percentage: '85%'
        }
      })))
      setIsProcessing(false)
    }, 2000)
  }

  const scholarships = [
    {
      id: 1,
      name: 'SBI Scholarship',
      provider: 'State Bank of India',
      amount: '₹10,000/year',
      deadline: '2027-03-31',
      status: 'eligible',
      matchScore: 95,
      requiredDocs: ['Aadhaar Card', 'Income Certificate', 'SBI Passbook']
    },
    {
      id: 2,
      name: 'NSP Scholarship',
      provider: 'National Scholarship Portal',
      amount: '₹25,000/year',
      deadline: '2027-02-28',
      status: 'eligible',
      matchScore: 90,
      requiredDocs: ['Aadhaar Card', 'Income Certificate', 'Marks Card']
    },
    {
      id: 3,
      name: 'Pre-Matric Scholarship',
      provider: 'Government of Karnataka',
      amount: '₹5,000/year',
      deadline: '2027-04-15',
      status: 'not-eligible',
      matchScore: 45,
      requiredDocs: ['Aadhaar Card', 'Income Certificate']
    }
  ]

  return (
    <div className="animate-fade-in">
      {/* Page Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
          <GraduationCap className="w-7 h-7 text-primary-600" />
          Scholarship Dashboard
        </h1>
        <p className="text-gray-500 mt-1">
          Upload documents and find scholarships you're eligible for
        </p>
      </div>

      {/* Document Upload & File Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <DocumentUpload onFilesChange={setUploadedFiles} />
        <FilePreview
          files={uploadedFiles}
          onRemove={removeFile}
          onProcessOCR={processOCR}
          isProcessing={isProcessing}
        />
      </div>

      {/* OCR Results */}
      {uploadedFiles.some(f => f.extractedData) && (
        <OCRResultDisplay extractedData={uploadedFiles.find(f => f.status === 'done')?.extractedData} />
      )}

      {/* Document Checklist */}
      {uploadedFiles.length > 0 && (
        <DocumentChecklist
          userDocuments={uploadedFiles.map(f => f.name)}
          requiredDocuments={['Aadhaar Card', 'Income Certificate', 'Marks Card', 'SBI Passbook']}
        />
      )}

      {/* Eligible Scholarships */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-800 mb-4">
          Eligible Scholarships
          <span className="ml-2 text-sm font-normal text-gray-500">
            ({scholarships.filter(s => s.status === 'eligible').length} matches found)
          </span>
        </h2>

        <div className="space-y-4">
          {scholarships.map((scholarship) => (
            <div
              key={scholarship.id}
              onClick={() =>
                syncContext({
                  selectedScholarship: {
                    id: scholarship.id,
                    name: scholarship.name,
                    status: scholarship.status,
                  },
                })
              }
            >
              <ScholarshipCard
                scholarship={scholarship}
                onApply={() => alert(`Applied for ${scholarship.name}!`)}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Auto-Fill Demo */}
      <AutoFillDemo isVisible={uploadedFiles.some(f => f.extractedData)} />
    </div>
  )
}

export default ScholarshipDashboard