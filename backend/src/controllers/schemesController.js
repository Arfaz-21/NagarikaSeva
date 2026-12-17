/**
 * Schemes Controller
 */

const fs = require('fs')
const path = require('path')
const { matchSchemes } = require('../engine/matchSchemes')

const rawData = JSON.parse(
  fs.readFileSync(path.join(__dirname, '../data/schemes.json'), 'utf8')
)
const categoriesData = JSON.parse(
  fs.readFileSync(path.join(__dirname, '../data/categories.json'), 'utf8')
)
const statesData = JSON.parse(
  fs.readFileSync(path.join(__dirname, '../data/states.json'), 'utf8')
)

const schemes = rawData.schemes

const getAllSchemes = (req, res) => {
  res.json({ success: true, count: schemes.length, schemes })
}

const getSchemeById = (req, res) => {
  const { id } = req.params
  const scheme = schemes.find(s => s.id === id)
  if (!scheme) {
    return res.status(404).json({ success: false, error: 'Scheme not found' })
  }
  res.json({ success: true, scheme })
}

const getStats = (req, res) => {
  const total = schemes.length
  const central = schemes.filter(s => s.level === 'central').length
  const state = schemes.filter(s => s.level === 'state').length
  res.json({ success: true, stats: { total, central, state } })
}

const getFeatured = (req, res) => {
  const featured = schemes.filter(s => s.featured === true)
  res.json({ success: true, count: featured.length, schemes: featured })
}

const evaluateProfile = (req, res) => {
  try {
    const profile = req.body || {}
    const results = matchSchemes(profile, schemes)
    res.json({ success: true, count: results.length, results })
  } catch (err) {
    res.status(400).json({ success: false, error: err.message })
  }
}

module.exports = {
  getAllSchemes,
  getSchemeById,
  getStats,
  getFeatured,
  evaluateProfile
}
