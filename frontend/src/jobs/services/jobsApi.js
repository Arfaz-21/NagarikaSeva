/**
 * Voice Assistant API integration for Government Jobs module
 */
import { searchJobs, getJobById } from './jobsService'
import { evaluateJobEligibility } from '../engine/matchJobs'

export async function searchJobsAssistant(query) {
  return await searchJobs(query)
}

export async function getJobByIdAssistant(id) {
  return await getJobById(id)
}

export async function getSpeakableSummary(id) {
  const job = await getJobById(id)
  if (!job) return 'Job recruitment not found.'
  return `${job.title} by ${job.organisation}. Last date to apply is ${job.lastDate}. Vacancies: ${job.vacancies || 'As notified'}.`
}

export async function checkEligibility(profile, jobId) {
  const job = await getJobById(jobId)
  if (!job) {
    return { status: 'not_found', summary: 'Job recruitment not found.' }
  }
  const result = evaluateJobEligibility(job, profile)
  return {
    ...result,
    summary: `Eligibility evaluated locally: ${result.status}.`,
  }
}
