/**
 * Frontend Jobs Service (single-source local data & browser-only eligibility engine).
 * Candidate answers never leave the user's device.
 */
import jobsData from '../data/jobs.json'
import { matchJobs } from '../engine/matchJobs'

export const getJobs = async () => {
  return [...(jobsData.jobs || [])]
}

export const getJobById = async (id) => {
  return (jobsData.jobs || []).find(j => j.id === id) || null
}

export const searchJobs = async (query = '') => {
  const q = String(query).trim().toLowerCase()
  const list = jobsData.jobs || []
  if (!q) return [...list]
  return list.filter(job => {
    const hay = `${job.title} ${job.organisation} ${job.post} ${job.category} ${(job.tags || []).join(' ')}`.toLowerCase()
    return hay.includes(q)
  })
}

export const evaluateProfileLocal = (profile) => {
  return matchJobs(profile, jobsData.jobs || [])
}
