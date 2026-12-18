/**
 * Phase E Feature Services:
 * 1. Smart Document Checklist (evidence-based comparison)
 * 2. Application Progress Tracker (distinguishes SevaMitra internal vs official gov status)
 * 3. Nearby Government Service Centres (district/taluk or coordinates, no fabricated hours)
 */

const DOCUMENT_STATES = {
  AVAILABLE: 'Available',
  MISSING: 'Missing',
  NEEDS_VERIFICATION: 'Needs verification',
  NOT_APPLICABLE: 'Not applicable',
  EXPIRED: 'Expired',
}

function evaluateDocumentChecklist(requiredDocuments = [], uploadedRecords = []) {
  const records = Array.isArray(uploadedRecords) ? uploadedRecords : []

  return requiredDocuments.map((reqName) => {
    const reqLower = String(reqName).toLowerCase()
    const match = records.find((rec) => {
      const recName = String(rec?.name || rec?.documentType || '').toLowerCase()
      return recName && (reqLower.includes(recName) || recName.includes(reqLower.split(' ')[0]))
    })

    if (!match) {
      return { document: reqName, status: DOCUMENT_STATES.MISSING, evidence: null }
    }
    if (match.expired === true || match.status === 'expired') {
      return { document: reqName, status: DOCUMENT_STATES.EXPIRED, evidence: match.name || match.documentType }
    }
    if (match.verified === true || match.status === 'verified') {
      return { document: reqName, status: DOCUMENT_STATES.AVAILABLE, evidence: match.name || match.documentType }
    }
    // Uploaded file without verified flag -> Needs verification (never mark Available without evidence)
    return {
      document: reqName,
      status: DOCUMENT_STATES.NEEDS_VERIFICATION,
      evidence: match.name || match.documentType,
    }
  })
}

const VALID_APPLICATION_STATUSES = [
  'Not Started',
  'Draft',
  'Documents Pending',
  'Ready for Review',
  'Submitted',
  'Under Review',
  'Approved',
  'Rejected',
  'Completed',
]

function getApplicationTrackerSummary(records = []) {
  const list = Array.isArray(records) ? records : []
  return {
    janSetuInternalRecords: list.map((r) => ({
      id: r.id || 'draft-1',
      title: r.title || 'Application',
      janSetuStatus: VALID_APPLICATION_STATUSES.includes(r.status) ? r.status : 'Draft',
      officialGovernmentStatus: 'Not connected — check official portal with your RD/acknowledgement number',
    })),
    officialTrackingNote:
      'SevaMitra tracks your internal preparation status only. Live official government status must be checked on Nadakacheri, Seva Sindhu, or SSP.',
  }
}

const KARNATAKA_CENTRES_CATALOG = [
  {
    name: 'Nadakacheri (Atalji Janasnehi Kendra)',
    type: 'Taluk / Hobli Revenue Centre',
    services: ['income-certificate', 'caste-certificate', 'residence-certificate', 'ews-certificate'],
    portal: 'https://nadakacheri.karnataka.gov.in',
    contactNote: 'Available at Taluk / Hobli offices across Karnataka districts.',
  },
  {
    name: 'Grama One Centre',
    type: 'Rural Citizen Service Centre',
    services: ['income-certificate', 'caste-certificate', 'residence-certificate', 'ews-certificate'],
    portal: 'https://sevasindhu.karnataka.gov.in',
    contactNote: 'Available at Gram Panchayat level in rural Karnataka.',
  },
  {
    name: 'Karnataka One / Bangalore One Centre',
    type: 'Urban Citizen Service Centre',
    services: ['income-certificate', 'caste-certificate', 'residence-certificate', 'ews-certificate'],
    portal: 'https://sevasindhu.karnataka.gov.in',
    contactNote: 'Available in Bengaluru and major Karnataka cities.',
  },
  {
    name: 'Bapuji Seva Kendra',
    type: 'Gram Panchayat Service Centre',
    services: ['income-certificate', 'caste-certificate', 'residence-certificate'],
    portal: 'https://sevasindhu.karnataka.gov.in',
    contactNote: 'Operates at Gram Panchayat offices.',
  },
]

function findServiceCentres({ serviceId = null, district = '', taluk = '', hasCoordinates = false } = {}) {
  const cleanDistrict = String(district || '').trim()
  const cleanTaluk = String(taluk || '').trim()

  const filtered = serviceId
    ? KARNATAKA_CENTRES_CATALOG.filter((c) => c.services.includes(serviceId))
    : KARNATAKA_CENTRES_CATALOG

  return {
    locationUsed: hasCoordinates
      ? 'Browser location permission granted (general Karnataka centre types shown)'
      : cleanDistrict || cleanTaluk
        ? `${[cleanTaluk, cleanDistrict].filter(Boolean).join(', ')}, Karnataka`
        : 'Karnataka (general)',
    centres: filtered.map((c) => ({
      name: c.name,
      type: c.type,
      portal: c.portal,
      note: cleanDistrict ? `${c.contactNote} (Search "${c.name} ${cleanDistrict}" for exact address).` : c.contactNote,
    })),
    disclaimer:
      'Exact street addresses, distances, and opening hours are not live-verified here. Please confirm local timings before visiting.',
  }
}

module.exports = {
  DOCUMENT_STATES,
  VALID_APPLICATION_STATUSES,
  evaluateDocumentChecklist,
  getApplicationTrackerSummary,
  findServiceCentres,
}
