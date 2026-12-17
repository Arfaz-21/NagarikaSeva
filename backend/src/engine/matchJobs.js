/**
 * Pure Node.js matching engine for Government Jobs.
 */
function evaluateJobEligibility(job, profile = {}) {
  const matched = []
  const failed = []
  const unknown = []
  const push = (bucket, criterion, expected, actual) => bucket.push({ criterion, expected, actual })

  if (job.age && job.age.min != null && job.age.max != null && job.age.cutoffDate) {
    if (!profile.dob) {
      push(unknown, 'age', `${job.age.min}-${job.age.max}`, null)
    } else {
      const dob = new Date(`${profile.dob}T00:00:00Z`)
      const cutoff = new Date(`${job.age.cutoffDate}T00:00:00Z`)
      let age = cutoff.getUTCFullYear() - dob.getUTCFullYear()
      if (cutoff.getUTCMonth() < dob.getUTCMonth() ||
        (cutoff.getUTCMonth() === dob.getUTCMonth() && cutoff.getUTCDate() < dob.getUTCDate())) age--
      const relaxation = job.age.relaxation || {}
      const candidates = [relaxation[profile.socialCategory] || 0]
      if (profile.disability) candidates.push(relaxation.pwd || 0)
      const maxAge = job.age.max + Math.max(...candidates)
      if (age < job.age.min || age > maxAge) push(failed, 'age', `${job.age.min}-${maxAge}`, age)
      else push(matched, 'age', `${job.age.min}-${maxAge}`, age)
    }
  } else {
    push(unknown, 'age', 'Age criteria', null)
  }

  const levels = { below10: 1, '10th': 2, '12th': 3, iti_diploma: 4, graduate: 5, postgraduate: 6 }
  if (job.qualification?.minLevel) {
    if (!profile.qualification) push(unknown, 'qualification', job.qualification.minLevel, null)
    else if ((levels[profile.qualification] || 0) >= (levels[job.qualification.minLevel] || 0)) {
      push(matched, 'qualification', job.qualification.minLevel, profile.qualification)
    } else push(failed, 'qualification', job.qualification.minLevel, profile.qualification)
  } else push(unknown, 'qualification', 'Check notification', null)

  if (job.domicileRequired === 'karnataka') {
    if (!profile.state) push(unknown, 'domicile', 'Karnataka', null)
    else if (profile.state === 'KA') push(matched, 'domicile', 'Karnataka', 'KA')
    else push(failed, 'domicile', 'Karnataka', profile.state)
  }

  if (job.kannadaRequired === true) {
    if (profile.kannadaKnown == null) push(unknown, 'kannada', 'Yes', null)
    else if (profile.kannadaKnown) push(matched, 'kannada', 'Yes', true)
    else push(failed, 'kannada', 'Yes', false)
  }

  if (job.physicalStandards === true) push(unknown, 'physicalStandards', 'Physical and medical standards apply', null)

  const total = matched.length + failed.length + unknown.length
  return {
    jobId: job.id,
    status: failed.length ? 'not_eligible' : unknown.length || !total ? 'partial' : 'eligible',
    counts: { met: matched.length, unknown: unknown.length, failed: failed.length },
    matched,
    failed,
    unknown
  }
}

function matchJobs(profile = {}, jobs = []) {
  return jobs.map(job => evaluateJobEligibility(job, profile))
}

module.exports = { matchJobs, evaluateJobEligibility }
