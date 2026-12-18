import { Plus, Calendar, AlertTriangle, CheckCircle, Building2, Trash2 } from 'lucide-react'
import { useLanguage } from '../../context/AppContext'

function MyCertificatesList({ userCertificates, onOpenAddModal, onDeleteCertificate }) {
  const language = useLanguage()
  const isKn = language === 'kn'

  return (
    <div className="bg-white rounded-2xl border border-gray-200/80 shadow-sm p-5 sm:p-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-lg font-bold text-gray-900">
            {isKn ? 'ನನ್ನ ಪ್ರಮಾಣಪತ್ರಗಳು' : 'My Certificates'}
          </h2>
          <p className="text-xs text-gray-500">
            {isKn ? 'ಮುಕ್ತಾಯ ದಿನಾಂಕ ಮತ್ತು ನವೀಕರಣ ಎಚ್ಚರಿಕೆಗಳನ್ನು ಟ್ರ್ಯಾಕ್ ಮಾಡಿ' : 'Track expiry dates and renewal alerts'}
          </p>
        </div>
        <button
          onClick={onOpenAddModal}
          className="inline-flex items-center gap-1.5 px-3 py-2 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 transition-colors text-xs font-semibold shadow-sm"
        >
          <Plus className="w-4 h-4" />
          {isKn ? 'ಸೇರಿಸಿ' : 'Add'}
        </button>
      </div>

      {userCertificates.length === 0 ? (
        <div className="text-center py-8 text-gray-400 bg-gray-50 rounded-xl border border-dashed border-gray-200">
          <Building2 className="w-10 h-10 mx-auto mb-2 opacity-50" />
          <p className="text-sm">No certificates added yet</p>
          <button
            onClick={onOpenAddModal}
            className="mt-2 text-emerald-600 text-xs font-semibold hover:underline"
          >
            + Add your first certificate
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {userCertificates.map((cert) => {
            const isExpired = cert.status === 'expired'
            const isExpiring = cert.status === 'expiring'
            const cardStyle = isExpired
              ? 'border-red-200 border-l-4 border-l-red-500 bg-red-50/70'
              : isExpiring
                ? 'border-orange-200 border-l-4 border-l-orange-500 bg-orange-50/70'
                : 'border-gray-200 border-l-4 border-l-emerald-500 bg-gray-50/60'

            return (
              <div key={cert.id} className={`p-3.5 rounded-xl border ${cardStyle} transition-all`}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="font-semibold text-sm text-gray-900">{cert.name}</h4>
                    <p className="text-xs text-gray-500 font-mono mt-0.5">{cert.certificateNumber}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                        isExpired
                          ? 'bg-red-100 text-red-700'
                          : isExpiring
                            ? 'bg-orange-100 text-orange-700'
                            : 'bg-emerald-100 text-emerald-700'
                      }`}
                    >
                      {cert.status === 'valid' ? (
                        <>
                          <CheckCircle className="w-3 h-3" />
                          Valid
                        </>
                      ) : (
                        <>
                          <AlertTriangle className="w-3 h-3" />
                          {isExpired ? 'Expired' : 'Expiring'}
                        </>
                      )}
                    </span>
                    <button
                      onClick={() => onDeleteCertificate(cert.id)}
                      title="Remove certificate"
                      className="text-gray-400 hover:text-red-500 transition-colors p-1 rounded-lg hover:bg-white/70"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="mt-2.5 flex flex-wrap items-center gap-3 text-xs text-gray-600">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-gray-400" />
                    Issued: {cert.issueDate}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-gray-400" />
                    Expires: {cert.expiryDate}
                  </span>
                </div>

                {isExpiring && (
                  <p className="mt-2 text-xs text-orange-700 font-semibold">
                    Renewal Alert: Expires in {cert.daysLeft} {cert.daysLeft === 1 ? 'day' : 'days'}
                  </p>
                )}
                {isExpired && (
                  <p className="mt-2 text-xs text-red-700 font-semibold">
                    Expired {Math.abs(cert.daysLeft)} {Math.abs(cert.daysLeft) === 1 ? 'day' : 'days'} ago — renew immediately
                  </p>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default MyCertificatesList
