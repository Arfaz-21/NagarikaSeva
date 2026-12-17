const express = require('express')
const router = express.Router()
const { getAllJobs, getJobById, evaluateProfile } = require('../controllers/jobsController')

router.get('/', getAllJobs)
router.get('/:id', getJobById)
router.post('/evaluate', evaluateProfile)

module.exports = router
