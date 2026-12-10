/**
 * Matching engine for Government Schemes (pure functions, no I/O, no React).
 *
 * Input : a wizard profile (see services/profileStorage.js for its shape)
 *         and the list of schemes (see data/schemes.json).
 * Output: one result per in-scope scheme:
 *         { schemeId, scheme, matchPercent, status, matched[], failed[], unknown[] }
 *         where each entry in matched/failed/unknown is
 *         { criterion, expected, actual } so the UI can render plain-language
 *         reasons without the engine knowing anything about translations.
 *
 * Scope: Only consider Central schemes and Karnataka schemes.
 */

/** Income bands in ascending order (wizard Step 5 values). */
export const INCOME_BANDS = [
  'below 1 lakh',
  '1-2.5 lakh',
  '2.5-5 lakh',
  '5-8 lakh',
  'above 8 lakh',
]

/** Disability percentage bands (wizard Step 3 values) -> lowest % in the band. */
export const DISABILITY_BAND_MIN = {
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

/** Normalize "string | string[] | null" into a flat array (empty = undefined). */
const asList = (v) => {
  if (isBlank(v)) return []
  return (Array.isArray(v) ? v : [v]).filter((x) => !isBlank(x))
}

/** A profile with no answers at all (results page hides match info then). */
export function hasProfileAnswers(profile) {
  if (!profile) return false
  const fields = [
    'gender', 'age', 'state', 'area', 'socialCategory', 'minority',
    'disability', 'studentStatus', 'occupation', 'dairyOwner', 'bpl', 'incomeBand',
  ]
  return fields.some((f) => !isBlank(profile[f]))
}

/** Map any income-band-ish string to its index in INCOME_BANDS (-1 = unknown). */
function incomeBandIndex(value) {
  if (isBlank(value)) return -1
  const v = String(value).toLowerCase().trim()
  const direct = INCOME_BANDS.indexOf(v)
  if (direct !== -1) return direct
  if (v.includes('below 1') || v === 'below1lakh') return 0
  if (v.includes('1-2.5')) return 1
  if (v.includes('2.5-5')) return 2
  if (v.includes('5-8')) return 3
  if (v.includes('above 8')) return 4
  return -1
}

/** Boolean-ish wizard answers: 'yes'/'no' strings or real booleans. */
function yesNo(value) {
  if (value === true) return 'yes'
  if (value === false) return 'no'
  if (typeof value === 'string') {
    const v = value.toLowerCase().trim()
    if (v === 'yes' || v === 'y') return 'yes'
    if (v === 'no' || v === 'n') return 'no'
  }
  return null // blank / "prefer not to say"
}

/**
 * Scope filter: Only consider Central schemes and Karnataka schemes.
 */
function inScope(scheme) {
  if (scheme.level === 'central') return true
  if (scheme.level === 'state' && scheme.state === 'KA') return true
  return false
}

/**
 * Evaluate every defined criterion of one scheme against the profile.
 * Returns { schemeId, scheme, matchPercent, status, matched, failed, unknown }.
 */
export function evaluateScheme(scheme, profile = {}) {
  const e = scheme.eligibility || {}
  const matched = []
  const failed = []
  const unknown = []

  const push = (bucket, criterion, expected, actual) =>
    bucket.push({ criterion, expected, actual })

  /** List criterion helper: expected values are the allowed values. */
  const checkList = (criterion, expectedRaw, actual) => {
    const expected = asList(expectedRaw)
    if (expected.length === 0) return // scheme does not define it -> ignore
    if (isBlank(actual) || actual === 'prefer_not_to_say') {
      push(unknown, criterion, expected, actual ?? null)
    } else if (expected.map(String).includes(String(actual))) {
      push(matched, criterion, expected, actual)
    } else {
      push(failed, criterion, expected, actual)
    }
  }

  // --- gender -------------------------------------------------------------
  if (!isBlank(e.gender)) {
    if (isBlank(profile.gender) || profile.gender === 'prefer_not_to_say') {
      push(unknown, 'gender', e.gender, null)
    } else if (String(profile.gender).toLowerCase() === String(e.gender).toLowerCase()) {
      push(matched, 'gender', e.gender, profile.gender)
    } else {
      push(failed, 'gender', e.gender, profile.gender)
    }
  }

  // --- age (min/max are one criterion) ------------------------------------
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

  // --- area / social category / minority / student / occupation / bpl / rationCard ---
  checkList('area', e.area, profile.area)
  checkList('socialCategory', e.socialCategory, profile.socialCategory)
  checkList('minority', e.minority, profile.minority)
  checkList('studentStatus', e.studentStatus, profile.studentStatus)
  checkList('occupation', e.occupation, profile.occupation)
  checkList('bpl', e.bpl, profile.bpl)
  checkList('rationCard', e.rationCard, profile.rationCard)

  // --- disability (+ optional minimum percentage) -------------------------
  if (e.disability === true) {
    const answer = yesNo(profile.disability)
    const minPercent = e.disabilityMinPercent ?? e.minDisabilityPercent ?? 0
    const expected = minPercent > 0 ? `>= ${minPercent}%` : true
    if (answer === null) {
      push(unknown, 'disability', expected, null)
    } else if (answer === 'no') {
      push(failed, 'disability', expected, profile.disability)
    } else if (minPercent > 0) {
      const bandMin = DISABILITY_BAND_MIN[String(profile.disabilityPercentage ?? '').trim()]
      if (bandMin === undefined) push(unknown, 'disability', expected, profile.disability)
      else if (bandMin >= minPercent) push(matched, 'disability', expected, profile.disabilityPercentage)
      else push(failed, 'disability', expected, profile.disabilityPercentage)
    } else {
      push(matched, 'disability', expected, profile.disability)
    }
  }

  // --- dairy animal ownership ---------------------------------------------
  if (e.dairyOwner === true) {
    const answer = yesNo(profile.dairyOwner)
    if (answer === null) push(unknown, 'dairyOwner', true, null)
    else if (answer === 'yes') push(matched, 'dairyOwner', true, profile.dairyOwner)
    else push(failed, 'dairyOwner', true, profile.dairyOwner)
  }

  // --- income band ---------------------------------------------------------
  const maxIdx = incomeBandIndex(e.maxIncomeBand)
  if (maxIdx !== -1) {
    const userIdx = incomeBandIndex(profile.incomeBand)
    if (userIdx === -1) push(unknown, 'maxIncomeBand', e.maxIncomeBand, null)
    else if (userIdx <= maxIdx) push(matched, 'maxIncomeBand', e.maxIncomeBand, profile.incomeBand)
    else push(failed, 'maxIncomeBand', e.maxIncomeBand, profile.incomeBand)
  }

  const total = matched.length + failed.length + unknown.length
  const status = failed.length > 0 ? 'not_eligible' : unknown.length > 0 ? 'partial' : 'eligible'
  const matchPercent = total === 0 ? 100 : Math.round((matched.length / total) * 100)

  return { schemeId: scheme.id, scheme, matchPercent, status, matched, failed, unknown }
}

const STATUS_RANK = { eligible: 0, partial: 1, not_eligible: 2 }

/**
 * Score and sort every in-scope scheme for a profile.
 * Pure: does not mutate the profile or the schemes array.
 */
export function matchSchemes(profile = {}, schemes = []) {
  const preferred = isBlank(profile.preferredCategory) || profile.preferredCategory === 'no_preference'
    ? null
    : profile.preferredCategory

  return schemes
    .filter((scheme) => inScope(scheme))
    .map((scheme) => evaluateScheme(scheme, profile))
    .sort((a, b) => {
      if (STATUS_RANK[a.status] !== STATUS_RANK[b.status]) {
        return STATUS_RANK[a.status] - STATUS_RANK[b.status]
      }
      if (a.matchPercent !== b.matchPercent) return b.matchPercent - a.matchPercent

      // Karnataka schemes before Central ones at equal score.
      const aOwn = a.scheme.level === 'state' && a.scheme.state === 'KA'
      const bOwn = b.scheme.level === 'state' && b.scheme.state === 'KA'
      if (aOwn !== bOwn) return aOwn ? -1 : 1

      // Preferred-category boost.
      if (preferred) {
        const aPref = a.scheme.category === preferred
        const bPref = b.scheme.category === preferred
        if (aPref !== bPref) return aPref ? -1 : 1
      }

      return String(a.scheme.name_en || a.schemeId).localeCompare(String(b.scheme.name_en || b.schemeId))
    })
}

export default matchSchemes
