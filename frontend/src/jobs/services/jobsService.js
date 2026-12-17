/**
 * Frontend Jobs Service connecting to Node.js / Express backend API (http://localhost:5000/api)
 */
import axios from 'axios'

const API_BASE_URL = 'http://localhost:5000/api'

export const getJobs = async () => {
  try {
    const res = await axios.get(`${API_BASE_URL}/jobs`)
    return res.data.jobs || []
  } catch (err) {
    console.error('Backend API error, falling back to local data', err)
    // Fallback if backend is not running
    const localData = await import('../data/jobs.json')
    return localData.jobs || []
  }
}

export const getJobById = async (id) => {
  try {
    const res = await axios.get(`${API_BASE_URL}/jobs/${id}`)
    return res.data.job || null
  } catch (err) {
    console.error('Backend API error', err)
    const localData = await import('../data/jobs.json')
    return localData.jobs.find(j => j.id === id) || null
  }
}

export const evaluateProfileApi = async (profile) => {
  try {
    const res = await axios.post(`${API_BASE_URL}/jobs/evaluate`, profile)
    return res.data.results || []
  } catch (err) {
    console.error('Backend API evaluation error', err)
    return []
  }
}
