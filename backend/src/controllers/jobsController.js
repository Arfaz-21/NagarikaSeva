const fs = require('fs')
const path = require('path')

const getJobsData = () => {
  try {
    const raw = fs.readFileSync(path.join(__dirname, '../data/jobs.json'), 'utf8')
    return JSON.parse(raw).jobs || []
  } catch (err) {
    return []
  }
}

const getAllJobs = (req, res) => {
  const jobs = getJobsData()
  res.json({ success: true, count: jobs.length, jobs })
}

const getJobById = (req, res) => {
  const jobs = getJobsData()
  const job = jobs.find(j => j.id === req.params.id)
  if (!job) return res.status(404).json({ success: false, error: 'Job not found' })
  res.json({ success: true, job })
}

const evaluateProfile = (req, res) => {
  try {
    const jobs = getJobsData()
    const { matchJobs } = require('../engine/matchJobs')
    const results = matchJobs(req.body || {}, jobs)
    res.json({ success: true, count: results.length, results })
  } catch (error) {
    res.status(400).json({ success: false, error: error.message })
  }
}

module.exports = { getAllJobs, getJobById, evaluateProfile }
