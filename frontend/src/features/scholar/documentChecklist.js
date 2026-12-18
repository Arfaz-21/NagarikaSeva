import { useLanguage } from '../../context/AppContext'

export function useCopy() {
  const kn = useLanguage() === 'kn'
  return (english, kannada) => (kn ? kannada : english)
}

const names = {
  Identity: ['Aadhaar Card', 'ಆಧಾರ್ ಕಾರ್ಡ್'],
  Income: ['Income & Caste Certificate', 'ಆದಾಯ ಮತ್ತು ಜಾತಿ ಪ್ರಮಾಣಪತ್ರ'],
  Category: ['Caste Certificate', 'ಜಾತಿ ಪ್ರಮಾಣಪತ್ರ'],
  'Previous year': ['Marks Card', 'ಅಂಕಪಟ್ಟಿ'],
  SSLC: ['SSLC Marks Card', 'ಎಸ್‌ಎಸ್‌ಎಲ್‌ಸಿ ಅಂಕಪಟ್ಟಿ'],
  'PUC or diploma': ['PUC or Diploma Marks Card', 'ಪಿಯುಸಿ ಅಥವಾ ಡಿಪ್ಲೊಮಾ ಅಂಕಪಟ್ಟಿ'],
  'Bank passbook': ['Bank Passbook', 'ಬ್ಯಾಂಕ್ ಪಾಸ್‌ಬುಕ್'],
  Bonafide: ['Bonafide Certificate', 'ವ್ಯಾಸಂಗ ಪ್ರಮಾಣಪತ್ರ'],
  'Admission receipt': ['Admission Receipt', 'ಪ್ರವೇಶ ರಸೀದಿ'],
  'Fee receipt': ['Fee Receipt', 'ಶುಲ್ಕ ರಸೀದಿ'],
  Passport: ['Passport', 'ಪಾಸ್‌ಪೋರ್ಟ್'],
  EWS: ['EWS Certificate', 'ಇಡಬ್ಲ್ಯೂಎಸ್ ಪ್ರಮಾಣಪತ್ರ'],
  'Non-creamy layer': ['Non-creamy Layer Certificate', 'ಕೆನೆಪದರಕ್ಕೆ ಸೇರದ ಪ್ರಮಾಣಪತ್ರ'],
  Other: ['Other document', 'ಇತರ ದಾಖಲೆ'],
  Auto: ['Detect document type', 'ದಾಖಲೆ ಪ್ರಕಾರವನ್ನು ಗುರುತಿಸಿ'],
}

export function documentTitle(kind, t) {
  return names[kind] ? t(...names[kind]) : kind
}

export function linkedKinds(award) {
  return new Set(
    award.checklist.flatMap((check, i) =>
      check.applies && check.status === 'Available'
        ? [check.source_kind || award.documents[i].kind]
        : [],
    ),
  )
}

const common = ['Identity', 'Income', 'Previous year', 'Bank passbook']

export function checklist(data, award, kinds = common) {
  const items = new Map()
  const pending = []
  const requirements =
    award?.documents ??
    [...new Set([...kinds, ...Object.keys(data.docs)])]
      .filter((kind) => data.docs[kind] || data.kinds[kind])
      .map((kind) => ({ kind }))
  requirements.forEach((req, index) => {
    const check = award?.checklist[index]
    if (check?.applies === false) return
    if (check?.applies === null) {
      pending.push(req)
      return
    }
    const kind = check?.source_kind || req.kind
    if (!items.has(kind))
      items.set(kind, {
        kind,
        doc: data.docs[kind],
        proofs: [],
        checks: [],
        banks: [],
      })
    const item = items.get(kind)
    item.proofs.push(req.kind)
    if (check) item.checks.push(check.status)
    if (req.bank) item.banks.push(req.bank)
  })
  const cards = Array.from(items.values()).map((item) => {
    const { doc, proofs, checks } = item
    const expiry =
      doc?.expiry?.permanent_caste && proofs.every((p) => p === 'Category')
        ? null
        : doc?.expiry?.status
    let status = 'missing'
    if (doc) {
      if (doc.status !== 'Available') status = 'review'
      else if (expiry === 'Expired' || checks.includes('Expired'))
        status = 'expired'
      else if (
        checks.includes('Updated certificate required') ||
        checks.includes('Invalid')
      )
        status = 'replace'
      else if (checks.some((s) => s !== 'Available')) status = 'review'
      else status = expiry === 'Expiring soon' ? 'soon' : 'confirmed'
    }
    return { ...item, status }
  })
  return { cards, pending }
}
