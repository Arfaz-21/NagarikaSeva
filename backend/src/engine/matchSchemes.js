/**
 * Matching engine for Government Schemes (pure functions, Node.js backend).
 */

const INCOME_BANDS = [
  'below 1 lakh',
  '1-2.5 lakh',
  '2.5-5 lakh',
  '5-8 lakh',
  'above 8 lakh',
]

const DISABILITY_BAND_MIN = {
  '40-59%': 40,
  '40-59': 40,
  '60-79%': 60,
  '60-79': 60,
  '80% and above': 80,
  '80%+': 80,
  '80%': 80,
}

const isBlank = (v) =>
  v === undefined || v === null || v === '' ||
  (Array.isArray(v) && v.length === 0)

const asList = (v) => {
  if (isBlank(v)) return []
  return (Array.isArray(v) ? v : [v]).filter((x) => !isBlank(x))
}

function inScope(scheme, profile) {
  if (scheme.level === 'central') return true
  if (scheme.level === 'state') {
    if (!profile.state) return true
    return profile.state === 'KA'
  }
  return false
}

function evaluateScheme(scheme, profile = {}) {
  const e = scheme.eligibility || {}
  const matched = []
  const failed = []
  const unknown = []

  const push = (bucket, criterion, expected, actual) =>
    bucket.push({ criterion, expected, actual })

  const checkList = (criterion, expectedRaw, actual) => {
    const expected = asList(expectedRaw)
    if (expected.length === 0) return
    if (isBlank(actual)) {
      push(unknown, criterion, expected, null)
    } else if (expected.map(String).includes(String(actual))) {
      push(matched, criterion, expected, actual)
    } else {
      push(failed, criterion, expected, actual)
    }
  }

  // --- gender ---
  if (!isBlank(e.gender)) {
    if (isBlank(profile.gender)) {
      push(unknown, 'gender', e.gender, null)
    } else if (String(profile.gender).toLowerCase() === String(e.gender).toLowerCase()) {
      push(matched, 'gender', e.gender, profile.gender)
    } else {
      push(failed, 'gender', e.gender, profile.gender)
    }
  }

  // --- age ---
  if (e.minAge != null || e.maxAge != null) {
    const age = Number(profile.age)
    const expected = { minAge: e.minAge ?? null, maxAge: e.maxAge ?? null }
    if (isBlank(profile.age) || Number.isNaN(age)) {
      push(unknown, 'age', expected, null)
    } else if ((e.minAge == null || age >= e.minAge) && (e.maxAge == null || age <= e.maxAge)) {
      push(matched, 'age', expected, age)
    } else {
      push(failed, 'age', expected, age)
    }
  }

  // --- area ---
  checkList('area', e.area, profile.area)

  // --- socialCategory ---
  checkList('socialCategory', e.socialCategory, profile.socialCategory)

  // --- minority ---
  if (Array.isArray(e.minority) && e.minority.length > 0) {
    if (profile.minority === null || profile.minority === undefined || profile.minority === '') {
      push(unknown, 'minority', true, null)
    } else if (profile.minority === true) {
      push(matched, 'minority', true, true)
    } else {
      push(failed, 'minority', true, false)
    }
  }

  // --- disability ---
  if (e.disability === true) {
    if (profile.disability === null || profile.disability === undefined || profile.disability === '') {
      push(unknown, 'disability', true, null)
    } else if (profile.disability === false) {
      push(failed, 'disability', true, false)
    } else {
      const minPercent = e.disabilityMinPercent ?? e.minDisabilityPercent ?? 0
      const expected = minPercent > 0 ? `>= ${minPercent}%` : true
      if (minPercent > 0) {
        const userPct = Number(profile.disabilityPercent || profile.disabilityPercentage)
        if (Number.isNaN(userPct)) {
          push(unknown, 'disability', expected, null)
        } else if (userPct >= minPercent) {
          push(matched, 'disability', expected, userPct)
        } else {
          push(failed, 'disability', expected, userPct)
        }
      } else {
        push(matched, 'disability', expected, true)
      }
    }
  }

  // --- studentStatus / occupation ---
  const effectiveOccupation = profile.student === true ? 'student' : profile.occupation
  checkList('studentStatus', e.studentStatus, profile.student === true ? 'yes' : (profile.student === false ? 'no' : ''))
  checkList('occupation', e.occupation, effectiveOccupation)

  // --- bpl / rationCard ---
  checkList('bpl', e.bpl, profile.bpl === true ? 'bpl' : (profile.bpl === false ? 'apl' : ''))
  checkList('rationCard', e.rationCard, profile.bpl === true ? 'bpl' : (profile.bpl === false ? 'apl' : ''))

  // --- dairyOwner ---
  if (e.dairyOwner === true) {
    if (profile.dairyOwner === undefined || profile.dairyOwner === null || profile.dairyOwner === '') {
      push(unknown, 'dairyOwner', true, null)
    } else if (profile.dairyOwner === true) {
      push(matched, 'dairyOwner', true, true)
    } else {
      push(failed, 'dairyOwner', true, false)
    }
  }

  // --- maxAnnualIncome ---
  if (e.maxAnnualIncome != null && !Number.isNaN(Number(e.maxAnnualIncome))) {
    const maxInc = Number(e.maxAnnualIncome)
    let userInc = null
    if (profile.bpl === true) {
      if (profile.student === true) {
        userInc = profile.guardianIncome != null ? Number(profile.guardianIncome) : null
      } else {
        push(matched, 'maxAnnualIncome', `<= ₹${maxInc}`, 'BPL exempt')
        userInc = -1
      }
    } else {
      userInc = profile.familyIncome != null ? Number(profile.familyIncome) : null
    }

    if (userInc !== -1) {
      if (userInc === null || Number.isNaN(userInc)) {
        push(unknown, 'maxAnnualIncome', `<= ₹${maxInc}`, null)
      } else if (userInc <= maxInc) {
        push(matched, 'maxAnnualIncome', `<= ₹${maxInc}`, userInc)
      } else {
        push(failed, 'maxAnnualIncome', `<= ₹${maxInc}`, userInc)
      }
    }
  }

  const total = matched.length + failed.length + unknown.length
  const status = failed.length > 0 ? 'not_eligible' : unknown.length > 0 ? 'partial' : 'eligible'
  const matchPercent = total === 0 ? 100 : Math.round((matched.length / total) * 100)

  return { schemeId: scheme.id, scheme, matchPercent, status, matched, failed, unknown }
}

const STATUS_RANK = { eligible: 0, partial: 1, not_eligible: 2 }

function matchSchemes(profile = {}, schemes = []) {
  return schemes
    .filter((scheme) => inScope(scheme, profile))
    .map((scheme) => evaluateScheme(scheme, profile))
    .sort((a, b) => {
      if (STATUS_RANK[a.status] !== STATUS_RANK[b.status]) {
        return STATUS_RANK[a.status] - STATUS_RANK[b.status]
      }
      if (a.matchPercent !== b.matchPercent) return b.matchPercent - a.matchPercent

      const aOwn = a.scheme.level === 'state' && a.scheme.state === 'KA'
      const bOwn = b.scheme.level === 'state' && b.scheme.state === 'KA'
      if (aOwn !== bOwn) return aOwn ? -1 : 1

      return String(a.scheme.name_en || a.schemeId).localeCompare(String(b.scheme.name_en || b.schemeId))
    })
}

module.exports = {
  matchSchemes,
  evaluateScheme
}
