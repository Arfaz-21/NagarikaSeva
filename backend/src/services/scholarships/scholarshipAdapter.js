/**
 * Scholarship Engine Adapter (Phase C).
 * Provides a clean integration boundary so the real backend scholarship eligibility
 * engine (when merged from dev-backend / database) can be plugged in via setEngine()
 * without modifying VoiceChatService.
 *
 * Until the real engine is connected, uses clearly labelled development mock records.
 */

const MOCK_SCHOLARSHIPS = [
  {
    id: 'ssp-post-matric',
    name: 'Karnataka SSP Post-Matric Scholarship',
    provider: 'Government of Karnataka (SSP)',
    educationLevels: ['puc', 'undergraduate', 'postgraduate', 'diploma'],
    eligibleCategories: ['SC', 'ST', 'OBC', 'CAT-1', '2A', '2B', '3A', '3B'],
    maxAnnualIncome: 250000,
    minMarksPercentage: 50,
    requiredDocuments: ['Aadhaar Card', 'Caste & Income Certificate (RD Number)', 'SSLC / PUC Marks Card', 'Fee Receipt / Study Certificate', 'Bank Account seeded with Aadhaar'],
    officialWebsite: 'https://ssp.postmatric.karnataka.gov.in',
    deadlineNote: 'Verify active academic-year deadline on SSP portal (development mock entry).',
    isMockData: true,
    verificationStatus: 'mock_development_data',
  },
  {
    id: 'vidyasiri',
    name: 'Vidyasiri Food and Accommodation Scheme',
    provider: 'Backward Classes Welfare Department, Karnataka',
    educationLevels: ['undergraduate', 'postgraduate', 'diploma', 'iti'],
    eligibleCategories: ['OBC', 'CAT-1', '2A', '2B', '3A', '3B'],
    maxAnnualIncome: 250000,
    minMarksPercentage: 50,
    requiredDocuments: ['Aadhaar Card', 'Caste & Income Certificate', 'Previous Year Marks Card', 'Hostel / Rural Residence Proof', 'Bank Passbook'],
    officialWebsite: 'https://ssp.postmatric.karnataka.gov.in',
    deadlineNote: 'Verify active academic-year deadline on SSP / BCWD portal (development mock entry).',
    isMockData: true,
    verificationStatus: 'mock_development_data',
  },
  {
    id: 'nsp-post-matric',
    name: 'NSP Central Sector / Post-Matric Scholarship',
    provider: 'National Scholarship Portal (Government of India)',
    educationLevels: ['puc', 'undergraduate', 'postgraduate'],
    eligibleCategories: ['SC', 'ST', 'OBC', 'MINORITY', 'GENERAL', 'EWS'],
    maxAnnualIncome: 450000,
    minMarksPercentage: 60,
    requiredDocuments: ['Aadhaar Card', 'Income Certificate', 'Marks Card', 'Bonafide Student Certificate', 'Bank Passbook'],
    officialWebsite: 'https://scholarships.gov.in',
    deadlineNote: 'Verify scheme-specific deadline on scholarships.gov.in (development mock entry).',
    isMockData: true,
    verificationStatus: 'mock_development_data',
  },
  {
    id: 'sbi-asha-mock',
    name: 'SBI Asha Scholarship (Demo Reference)',
    provider: 'SBI Foundation',
    educationLevels: ['school', 'undergraduate', 'postgraduate'],
    eligibleCategories: ['SC', 'ST', 'OBC', 'GENERAL', 'EWS'],
    maxAnnualIncome: 300000,
    minMarksPercentage: 75,
    requiredDocuments: ['Aadhaar Card', 'Income Certificate', 'Previous Marks Card', 'Admission Proof', 'Bank Account Details'],
    officialWebsite: 'https://www.sbiashascholarship.org',
    deadlineNote: 'Verify current cycle dates on the official scholarship page (development mock entry).',
    isMockData: true,
    verificationStatus: 'mock_development_data',
  },
]

const PROFILE_FIELDS = ['educationLevel', 'category', 'annualIncome', 'marksPercentage']

function sanitizeStudentProfile(raw = {}) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {}
  const profile = {}

  if (typeof raw.educationLevel === 'string' && raw.educationLevel.trim()) {
    profile.educationLevel = raw.educationLevel.trim().toLowerCase()
  }
  if (typeof raw.category === 'string' && raw.category.trim()) {
    profile.category = raw.category.trim().toUpperCase()
  }
  if (raw.annualIncome !== undefined && raw.annualIncome !== null && raw.annualIncome !== '') {
    const num = Number(raw.annualIncome)
    if (Number.isFinite(num) && num >= 0) profile.annualIncome = num
  }
  if (raw.marksPercentage !== undefined && raw.marksPercentage !== null && raw.marksPercentage !== '') {
    const pct = Number(raw.marksPercentage)
    if (Number.isFinite(pct) && pct >= 0 && pct <= 100) profile.marksPercentage = pct
  }
  return profile
}

class ScholarshipEngineAdapter {
  constructor({ externalEngine = null } = {}) {
    this.externalEngine = typeof externalEngine === 'function' ? externalEngine : null
  }

  /**
   * Plug in the real backend/DB scholarship eligibility engine once available.
   */
  setEngine(engineFn) {
    if (typeof engineFn === 'function') {
      this.externalEngine = engineFn
    }
  }

  getMode() {
    return this.externalEngine ? 'connected_engine' : 'mock_development'
  }

  listScholarships() {
    return MOCK_SCHOLARSHIPS.map((s) => ({
      id: s.id,
      name: s.name,
      provider: s.provider,
      requiredDocuments: s.requiredDocuments,
      officialWebsite: s.officialWebsite,
      deadlineNote: s.deadlineNote,
      isMockData: s.isMockData,
      verificationStatus: s.verificationStatus,
    }))
  }

  getScholarshipById(id) {
    if (!id || typeof id !== 'string') return null
    return MOCK_SCHOLARSHIPS.find((s) => s.id.toLowerCase() === id.trim().toLowerCase()) || null
  }

  async findEligibleScholarships({ studentProfile = {}, query = '' } = {}) {
    const cleanProfile = sanitizeStudentProfile(studentProfile)

    if (this.externalEngine) {
      return this.externalEngine({ studentProfile: cleanProfile, query })
    }

    const missingProfileFields = PROFILE_FIELDS.filter((field) => cleanProfile[field] === undefined)
    const normalizedQuery = String(query || '').toLowerCase()

    const evaluated = MOCK_SCHOLARSHIPS.map((sch) => {
      const matchReasons = []
      const blockers = []

      if (cleanProfile.educationLevel) {
        if (sch.educationLevels.includes(cleanProfile.educationLevel)) {
          matchReasons.push(`Education level (${cleanProfile.educationLevel}) fits`)
        } else {
          blockers.push(`Requires ${sch.educationLevels.join('/')} level`)
        }
      }

      if (cleanProfile.category) {
        if (sch.eligibleCategories.includes(cleanProfile.category)) {
          matchReasons.push(`Category (${cleanProfile.category}) eligible`)
        } else {
          blockers.push(`Targeted for ${sch.eligibleCategories.join(', ')}`)
        }
      }

      if (cleanProfile.annualIncome !== undefined) {
        if (cleanProfile.annualIncome <= sch.maxAnnualIncome) {
          matchReasons.push(`Annual income within ₹${sch.maxAnnualIncome.toLocaleString('en-IN')} mock limit`)
        } else {
          blockers.push(`Annual income exceeds ₹${sch.maxAnnualIncome.toLocaleString('en-IN')} mock limit`)
        }
      }

      if (cleanProfile.marksPercentage !== undefined) {
        if (cleanProfile.marksPercentage >= sch.minMarksPercentage) {
          matchReasons.push(`Marks (${cleanProfile.marksPercentage}%) meet ${sch.minMarksPercentage}% threshold`)
        } else {
          blockers.push(`Requires at least ${sch.minMarksPercentage}% marks`)
        }
      }

      if (normalizedQuery && sch.name.toLowerCase().includes(normalizedQuery)) {
        matchReasons.push('Matches query name')
      }

      return {
        id: sch.id,
        name: sch.name,
        provider: sch.provider,
        eligible: blockers.length === 0,
        matchReasons,
        blockers,
        requiredDocuments: sch.requiredDocuments,
        officialWebsite: sch.officialWebsite,
        deadlineNote: sch.deadlineNote,
        isMockData: true,
        verificationStatus: 'mock_development_data',
      }
    })

    const matches = evaluated.filter((item) => item.eligible)

    return {
      mode: 'mock_development',
      isMockData: true,
      disclaimer:
        'Development mock scholarship preview only (live scholarship engine not yet connected). Verify exact eligibility, deadlines, and amounts on SSP or NSP.',
      missingProfileFields,
      matches: matches.slice(0, 3),
    }
  }

  formatForLLM(result) {
    if (!result) return ''

    const lines = [
      `Scholarship Adapter Mode: ${result.mode} (isMockData=${Boolean(result.isMockData)})`,
      `Disclaimer: ${result.disclaimer}`,
    ]

    if (Array.isArray(result.missingProfileFields) && result.missingProfileFields.length > 0) {
      lines.push(
        `Missing student profile fields (ask the student instead of guessing): ${result.missingProfileFields.join(', ')}.`
      )
    }

    if (Array.isArray(result.matches) && result.matches.length > 0) {
      for (const m of result.matches) {
        lines.push(
          `- ${m.name} (${m.provider}) | Portal: ${m.officialWebsite} | Docs: ${m.requiredDocuments.join(', ')} | ${m.deadlineNote}`
        )
      }
    }

    return lines.join('\n')
  }
}

module.exports = {
  ScholarshipEngineAdapter,
  sanitizeStudentProfile,
}
