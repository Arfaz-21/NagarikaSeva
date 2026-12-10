import schemesData from '../data/schemes.json'
import categoriesData from '../data/categories.json'
import statesData from '../data/states.json'

/**
 * Service layer for schemes data
 * All functions return Promises for future backend replacement
 */

// Mock delay to simulate async API calls
const delay = (ms = 100) => new Promise(resolve => setTimeout(resolve, ms))

// In-memory cache
let schemesCache = null
let categoriesCache = null
let statesCache = null

const getSchemes = async () => {
  await delay()
  if (!schemesCache) {
    schemesCache = schemesData.schemes
  }
  return [...schemesCache]
}

const getSchemeById = async (id) => {
  await delay()
  if (!schemesCache) {
    schemesCache = schemesData.schemes
  }
  return schemesCache.find(s => s.id === id) || null
}

const getFeatured = async () => {
  await delay()
  const schemes = await getSchemes()
  return schemes.filter(s => s.featured === true)
}

const getStats = async () => {
  await delay()
  const schemes = await getSchemes()
  const total = schemes.length
  const central = schemes.filter(s => s.level === 'central').length
  const state = schemes.filter(s => s.level === 'state').length
  return { total, central, state }
}

const getCategories = async () => {
  await delay()
  if (!categoriesCache) {
    categoriesCache = categoriesData.categories
  }
  return [...categoriesCache]
}

const getCategoryCounts = async () => {
  await delay()
  const schemes = await getSchemes()
  const counts = {}
  categoriesData.categories.forEach(cat => {
    counts[cat] = schemes.filter(s => s.category === cat).length
  })
  return counts
}

const getStates = async () => {
  await delay()
  if (!statesCache) {
    statesCache = statesData.states
  }
  return [...statesCache]
}

const getStateCount = async (stateCode) => {
  await delay()
  const schemes = await getSchemes()
  const stateSchemes = schemes.filter(s => s.level === 'state' && s.state === stateCode)
  const centralSchemes = schemes.filter(s => s.level === 'central')
  return {
    state: stateSchemes.length,
    central: centralSchemes.length
  }
}

const getMinistries = async () => {
  await delay()
  const schemes = await getSchemes()
  const ministries = {}
  schemes.forEach(scheme => {
    if (scheme.level === 'central' && scheme.ministry) {
      if (!ministries[scheme.ministry]) {
        ministries[scheme.ministry] = 0
      }
      ministries[scheme.ministry]++
    }
  })
  return Object.entries(ministries).map(([name, count]) => ({ name, count }))
}

const searchSchemes = async (query) => {
  await delay()
  const schemes = await getSchemes()
  const lowerQuery = query.toLowerCase()
  return schemes.filter(scheme =>
    scheme.name_en.toLowerCase().includes(lowerQuery) ||
    scheme.tags.some(tag => tag.toLowerCase().includes(lowerQuery)) ||
    (scheme.ministry && scheme.ministry.toLowerCase().includes(lowerQuery))
  )
}

const getSchemesByCategory = async (categorySlug) => {
  await delay()
  const schemes = await getSchemes()
  return schemes.filter(s => s.category === categorySlug)
}

const getSchemesByState = async (stateCode) => {
  await delay()
  const schemes = await getSchemes()
  return schemes.filter(s => s.state === stateCode || s.level === 'central')
}

const getSchemesByMinistry = async (ministryName) => {
  await delay()
  const schemes = await getSchemes()
  return schemes.filter(s => s.ministry === ministryName)
}

export {
  getSchemes,
  getSchemeById,
  getFeatured,
  getStats,
  getCategories,
  getCategoryCounts,
  getStates,
  getStateCount,
  getMinistries,
  searchSchemes,
  getSchemesByCategory,
  getSchemesByState,
  getSchemesByMinistry
}