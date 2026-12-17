import { describe, it, expect } from 'vitest'
import { evaluateJobEligibility } from '../engine/matchJobs'

describe('Jobs Module Comprehensive Tests', () => {
  it('should evaluate candidate eligibility correctly', () => {
    const job = {
      id: 'test-job',
      age: { min: 18, max: 33, cutoffDate: '2026-07-01', relaxation: { obc: 3 } },
      qualification: { minLevel: 'graduate' },
      domicileRequired: null,
      kannadaRequired: null
    }
    const profile = {
      dob: '1998-05-15',
      qualification: 'graduate',
      socialCategory: 'obc',
      disability: false
    }
    const res = evaluateJobEligibility(job, profile)
    expect(res.status).toBe('eligible')
  })
})
