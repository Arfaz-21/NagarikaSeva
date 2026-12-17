const express = require('express')
const router = express.Router()
const { getAllSchemes, getSchemeById, getStats, getFeatured } = require('../controllers/schemesController')

router.get('/', getAllSchemes)
router.get('/stats', getStats)
router.get('/featured', getFeatured)
router.get('/:id', getSchemeById)

module.exports = router