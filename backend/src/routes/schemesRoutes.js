/**
 * Schemes Routes
 */

const express = require('express')
const router = express.Router()
const {
  getAllSchemes,
  getSchemeById,
  getStats,
  getFeatured,
  evaluateProfile
} = require('../controllers/schemesController')

router.get('/', getAllSchemes)
router.get('/stats', getStats)
router.get('/featured', getFeatured)
router.get('/:id', getSchemeById)
router.post('/evaluate', evaluateProfile)

module.exports = router
