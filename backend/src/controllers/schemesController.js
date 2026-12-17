const fs = require('fs')
const path = require('path')
const schemesData = JSON.parse(
  fs.readFileSync(path.join(__dirname, '../data/schemes.json'), 'utf8')
)

const schemes = schemesData.schemes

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

module.exports = {
  getAllSchemes,
  getSchemeById,
  getStats,
  getFeatured
}