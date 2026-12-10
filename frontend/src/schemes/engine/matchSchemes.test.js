import { describe, it, expect } from 'vitest'
import { matchSchemes, evaluateScheme } from '../engine/matchSchemes'

const sampleSchemes = [
  {
    id: 'gruha-lakshmi',
    name_en: 'Gruha Lakshmi',
    level: 'state',
    state: 'KA',
    category: 'women-child',
    eligibility: {
      gender: 'female',
      minAge: 18,
      state: 'KA',
      bpl: ['bpl', 'antyodaya']
    }
  },
  {
    id: 'yuva-nidhi',
    name_en: 'Yuva Nidhi',
    level: 'state',
    state: 'KA',
    category: 'skills',
    eligibility: {
      minAge: 21,
      maxAge: 35,
      state: 'KA',
      studentStatus: ['undergraduate', 'postgraduate'],
      occupation: ['unemployed']
    }
  },
  {
    id: 'pm-kisan',
    name_en: 'PM-KISAN',
    level: 'central',
    state: null,
    category: 'agriculture',
    eligibility: {
      minAge: 18,
      occupation: ['farmer']
    }
  },
  {
    id: 'general-welfare',
    name_en: 'General Welfare',
    level: 'central',
    state: null,
    category: 'social-welfare',
    eligibility: {}
  }
]

describe('matchSchemes Engine', () => {
  it('should match eligible Karnataka female farmer under BPL', () => {
    const profile = {
      gender: 'female',
      age: 30,
      state: 'KA',
      bpl: 'bpl',
      occupation: 'farmer'
    }

    const results = matchSchemes(profile, sampleSchemes)
    const gruhaLakshmi = results.find(r => r.schemeId === 'gruha-lakshmi')
    const pmKisan = results.find(r => r.schemeId === 'pm-kisan')

    expect(gruhaLakshmi.status).toBe('eligible')
    expect(pmKisan.status).toBe('eligible')
  })

  it('should mark as not_eligible when criteria fail', () => {
    const profile = {
      gender: 'male',
      age: 25,
      state: 'KA',
      bpl: 'apl',
      occupation: 'employed'
    }

    const results = matchSchemes(profile, sampleSchemes)
    const gruhaLakshmi = results.find(r => r.schemeId === 'gruha-lakshmi')

    expect(gruhaLakshmi.status).toBe('not_eligible')
    expect(gruhaLakshmi.failed.length).toBeGreaterThan(0)
  })

  it('should handle partial matches when profile fields are missing', () => {
    const profile = {
      gender: 'female',
      age: 25,
      state: 'KA'
      // bpl and occupation missing
    }

    const results = matchSchemes(profile, sampleSchemes)
    const gruhaLakshmi = results.find(r => r.schemeId === 'gruha-lakshmi')

    expect(gruhaLakshmi.status).toBe('partial')
    expect(gruhaLakshmi.unknown.length).toBeGreaterThan(0)
  })

  it('should filter out non-Karnataka state schemes', () => {
    const schemeOtherState = {
      id: 'other-scheme',
      name_en: 'Other State Scheme',
      level: 'state',
      state: 'MH',
      category: 'agriculture',
      eligibility: {}
    }

    const profile = { state: 'KA' }
    const results = matchSchemes(profile, [...sampleSchemes, schemeOtherState])

    expect(results.some(r => r.schemeId === 'other-scheme')).toBe(false)
  })

  it('should give 100% match percentage for schemes with no criteria', () => {
    const profile = { gender: 'male', age: 40, state: 'KA' }
    const results = matchSchemes(profile, sampleSchemes)
    const general = results.find(r => r.schemeId === 'general-welfare')

    expect(general.matchPercent).toBe(100)
    expect(general.status).toBe('eligible')
  })
})
