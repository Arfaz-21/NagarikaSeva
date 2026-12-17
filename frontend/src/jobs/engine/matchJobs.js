/**
 * Matching engine and status helpers for Government Jobs
 */

export function todayIST() {
  const now = new Date()
  const istOffset = 5.5 * 60 * 60 * 1000
  const istDate = new Date(now.getTime() + istOffset)
  return istDate.toISOString().split('T')[0]
}

export function isJobExpired(job, today = todayIST()) {
  if (!job?.lastDate) return false
  return job.lastDate < today
}

export function computeJobStatus(job, today = todayIST()) {
  if (job.statusOverride) return job.statusOverride
  if (!job.applicationStart || !job.lastDate) return 'upcoming'

  if (today < job.applicationStart) return 'upcoming'
  if (today > job.lastDate) return 'closed'

  const lastDateObj = new Date(job.lastDate)
  const todayObj = new Date(today)
  const diffDays = Math.ceil((lastDateObj - todayObj) / (1000 * 60 * 60 * 24))

  if (diffDays >= 0 && diffDays <= 7) return 'closing_soon'
  return 'open'
}

export function evaluateJobEligibility(job, profile = {}) {
  const matched = []
  const failed = []
  const unknown = []

  const push = (bucket, criterion, expected, actual) =>
    bucket.push({ criterion, expected, actual })

  // 1. Age check
  if (job.age && job.age.cutoffDate && job.age.min != null && job.age.max != null) {
    if (!profile.dob) {
      push(unknown, 'age', `Age ${job.age.min}-${job.age.max}`, null)
    } else {
      const dobDate = new Date(profile.dob)
      const cutoffDate = new Date(job.age.cutoffDate)
      let age = cutoffDate.getFullYear() - dobDate.getFullYear()
      const m = cutoffDate.getMonth() - dobDate.getMonth()
      if (m < 0 || (m === 0 && cutoffDate.getDate() < dobDate.getDate())) {
        age--
      }

      let maxAllowed = job.age.max
      const relaxations = job.age.relaxation || {}
      if (profile.socialCategory === 'sc' || profile.socialCategory === 'st') {
        maxAllowed += (relaxations.sc || relaxations.st || 0)
      } else if (profile.socialCategory === 'obc') {
        maxAllowed += (relaxations.obc || 0)
      } else if (profile.socialCategory === 'ews') {
        maxAllowed += (relaxations.ews || 0)
      }

      if (profile.disability) {
        maxAllowed += (relaxations.pwd || 0)
      }

      if (age >= job.age.min && age <= maxAllowed) {
        push(matched, 'age', `${job.age.min}-${maxAllowed} yrs`, `${age} yrs`)
      } else {
        push(failed, 'age', `${job.age.min}-${maxAllowed} yrs`, `${age} yrs`)
      }
    }
  } else {
    push(unknown, 'age', 'Age criteria', null)
  }

  // 2. Qualification check
  const levels = { below10: 1, '10th': 2, '12th': 3, iti_diploma: 4, graduate: 5, postgraduate: 6 }
  if (job.qualification && job.qualification.minLevel) {
    const minLvl = levels[job.qualification.minLevel] || 0
    const userLvl = levels[profile.qualification] || 0
    if (!profile.qualification) {
      push(unknown, 'qualification', job.qualification.minLevel, null)
    } else if (userLvl >= minLvl) {
      push(matched, 'qualification', job.qualification.minLevel, profile.qualification)
    } else {
      push(failed, 'qualification', job.qualification.minLevel, profile.qualification)
    }
  }

  // 3. Domicile / Language (Karnataka)
  if (job.domicileRequired === 'karnataka') {
    if (!profile.state) {
      push(unknown, 'domicile', 'Karnataka', null)
    } else if (profile.state === 'KA') {
      push(matched, 'domicile', 'Karnataka', 'Karnataka')
    } else {
      push(failed, 'domicile', 'Karnataka', profile.state)
    }
  }

  if (job.kannadaRequired === true) {
    if (profile.kannadaKnown === undefined || profile.kannadaKnown === null) {
      push(unknown, 'kannada', 'Required', null)
    } else if (profile.kannadaKnown === true) {
      push(matched, 'kannada', 'Required', 'Yes')
    } else {
      push(failed, 'kannada', 'Required', 'No')
    }
  }

  // 4. Sports Quota check
  if (job.sportsQuota) {
    if (!profile.hasSports) {
      push(failed, 'sports', 'Sports credentials required', 'None')
    } else {
      push(matched, 'sports', 'Sports quota match', 'Provided')
    }
  }

  const total = matched.length + failed.length + unknown.length
  const status = failed.length > 0 ? 'not_eligible' : unknown.length > 0 ? 'partial' : 'eligible'

  return {
    jobId: job.id,
    status,
    counts: { met: matched.length, unknown: unknown.length, failed: failed.length },
    matched,
    failed,
    unknown
  }
}

export function matchJobs(profile = {}, jobs = []) {
  return jobs.map(job => evaluateJobEligibility(job, profile))
}
