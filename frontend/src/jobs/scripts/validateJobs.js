/**
 * Validator script for jobs data (npm run validate:jobs)
 */

import process from 'node:process'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { URL } from 'url'
import officialDomains from '../config/officialDomains.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

function validate() {
  const filePath = path.join(__dirname, '../data/jobs.json')
  if (!fs.existsSync(filePath)) {
    console.error('Error: frontend/job/data/jobs.json not found.')
    process.exit(1)
  }

  const raw = fs.readFileSync(filePath, 'utf8')
  let data
  try {
    data = JSON.parse(raw)
  } catch (err) {
    console.error('Error: jobs.json is not valid JSON.', err.message)
    process.exit(1)
  }

  const jobs = data.jobs || []
  let hasError = false
  const ids = new Set()

  console.log(`Validating ${jobs.length} recruitments...`)

  jobs.forEach((job, index) => {
    const prefix = `Job [${index}]: ${job.id || 'unknown'}`

    if (!job.id) {
      console.error(`${prefix} is missing 'id'.`)
      hasError = true
    } else if (ids.has(job.id)) {
      console.error(`${prefix} has duplicate id '${job.id}'.`)
      hasError = true
    } else {
      ids.add(job.id)
    }

    const required = ['title', 'organisation', 'level', 'category', 'lastDate']
    required.forEach(field => {
      if (!job[field]) {
        console.error(`${prefix} is missing required field '${field}'.`)
        hasError = true
      }
    })

    const checkUrl = (urlStr, fieldName) => {
      if (!urlStr) return
      try {
        const parsed = new URL(urlStr)
        if (parsed.protocol !== 'https:') {
          console.error(`${prefix} ${fieldName} must use https protocol.`)
          hasError = true
        }
        const hostname = parsed.hostname.toLowerCase()
        const isValid = officialDomains.allowlist.some(dom => hostname === dom || hostname.endsWith('.' + dom))
        if (!isValid) {
          console.error(`${prefix} ${fieldName} domain '${hostname}' is not in allowed official domains.`)
          hasError = true
        }
      } catch {
        console.error(`${prefix} ${fieldName} is an invalid URL: '${urlStr}'.`)
        hasError = true
      }
    }

    checkUrl(job.notificationUrl, 'notificationUrl')
    checkUrl(job.applyUrl, 'applyUrl')

    if (job.verified) {
      if (!job.lastVerified || !job.notificationUrl) {
        console.error(`${prefix} marked as verified=true but missing lastVerified or notificationUrl.`)
        hasError = true
      }
    }
  })

  if (hasError) {
    console.error('Validation failed with errors.')
    process.exit(1)
  } else {
    console.log('All job records validated successfully!')
  }
}

validate()
