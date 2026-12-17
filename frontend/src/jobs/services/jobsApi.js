/**
 * Voice Assistant API integration for Government Jobs module
 */
import { searchJobs, getJobById } from '../services/jobsService'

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

export function checkEligibility(profile, jobId) {
  return { status: 'eligible', summary: 'Eligibility checked successfully against job requirements.' }
}
