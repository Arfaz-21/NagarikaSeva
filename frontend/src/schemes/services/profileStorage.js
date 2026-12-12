/**
 * Profile Storage Service for Wizard (v2 schema)
 * Persists user profile answers to localStorage under schemes.profile.v2
 */

const STORAGE_KEY = 'schemes.profile.v2'
const OLD_STORAGE_KEY = 'schemes.profile.v1'

const getDefaultProfile = () => ({
  gender: '',
  age: '',
  maritalStatus: '',
  state: '',
  area: '',
  socialCategory: '',
  minority: null,
  disability: null,
  disabilityPercent: null,
  student: null,
  occupation: '',
  educationLevel: '',
  dairyOwner: null,
  bpl: null,
  familyIncome: null,
  guardianIncome: null,
  completedSteps: [],
  lastUpdated: null
})

export const getProfile = () => {
  try {
    // Clear old v1 if present
    localStorage.removeItem(OLD_STORAGE_KEY)

    const data = localStorage.getItem(STORAGE_KEY)
    if (data) {
      return { ...getDefaultProfile(), ...JSON.parse(data) }
    }
  } catch {
    // Ignore parse errors
  }
  return getDefaultProfile()
}

export const saveProfile = (profile) => {
  try {
    const updated = {
      ...profile,
      lastUpdated: new Date().toISOString()
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated))
    return true
  } catch {
    return false
  }
}

export const updateProfile = (updates) => {
  const current = getProfile()
  const updated = { ...current, ...updates }
  return saveProfile(updated)
}

export const resetProfile = () => {
  try {
    localStorage.removeItem(STORAGE_KEY)
    localStorage.removeItem(OLD_STORAGE_KEY)
    return true
  } catch {
    return false
  }
}

export const hasProfileAnswers = (profile) => {
  if (!profile) return false
  return Boolean(
    profile.gender &&
    profile.age &&
    profile.state &&
    profile.area &&
    profile.socialCategory &&
    profile.minority !== null &&
    profile.disability !== null &&
    profile.student !== null &&
    profile.bpl !== null
  )
}

export const isStepComplete = (step, profile) => {
  switch (step) {
    case 1:
      return Boolean(profile.gender && profile.age)
    case 2:
      return Boolean(profile.state && profile.area)
    case 3:
      if (!profile.socialCategory || profile.minority === null || profile.disability === null) return false
      if (profile.disability === true && !profile.disabilityPercent) return false
      return true
    case 4:
      if (profile.student === null) return false
      if (profile.student === false && !profile.occupation) return false
      if (profile.occupation === 'farmer' && profile.dairyOwner === null) return false
      return true
    case 5:
      if (profile.bpl === null) return false
      if (profile.bpl === false && (profile.familyIncome === null || profile.familyIncome === undefined)) return false
      if (profile.bpl === true && profile.student === true && (profile.guardianIncome === null || profile.guardianIncome === undefined)) return false
      return true
    case 6:
      return true
    default:
      return false
  }
}

export const getRequiredFieldsForStep = (step) => {
  switch (step) {
    case 1:
      return ['gender', 'age']
    case 2:
      return ['state', 'area']
    case 3:
      return ['socialCategory', 'minority', 'disability']
    case 4:
      return ['student', 'occupation']
    case 5:
      return ['bpl']
    case 6:
      return []
    default:
      return []
    }
}

export default {
  getProfile,
  saveProfile,
  updateProfile,
  resetProfile,
  isStepComplete,
  getRequiredFieldsForStep,
  hasProfileAnswers
}
