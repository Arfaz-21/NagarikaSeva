/**
 * Profile Storage Service for Wizard
 * Persists user profile answers to localStorage
 */

const STORAGE_KEY = 'schemes.profile.v1'

const getDefaultProfile = () => ({
  gender: '',
  age: '',
  maritalStatus: '',
  state: '',
  area: '',
  socialCategory: '',
  minority: '',
  disability: '',
  disabilityPercentage: '',
  studentStatus: '',
  occupation: '',
  dairyOwner: '',
  bpl: '',
  incomeBand: '',
  preferredCategory: 'no_preference',
  completedSteps: [],
  lastUpdated: null
})

export const getProfile = () => {
  try {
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
    return true
  } catch {
    return false
  }
}

export const hasProfileAnswers = (profile) => {
  if (!profile) return false
  return Boolean(profile.gender && profile.age && profile.state && profile.area && profile.socialCategory && profile.minority && profile.disability && profile.studentStatus && profile.occupation && profile.bpl && profile.incomeBand)
}

export const isStepComplete = (step, profile) => {
  switch (step) {
    case 1:
      return profile.gender && profile.age
    case 2:
      return profile.state && profile.area
    case 3:
      return profile.socialCategory && profile.minority && profile.disability
    case 4:
      return profile.studentStatus && profile.occupation
    case 5:
      return profile.bpl && profile.incomeBand
    case 6:
      return profile.preferredCategory !== undefined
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
      return ['studentStatus', 'occupation']
    case 5:
      return ['bpl', 'incomeBand']
    case 6:
      return ['preferredCategory']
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
