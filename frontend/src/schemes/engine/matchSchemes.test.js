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
      bpl: ['bpl', 'antyodaya']
    }
  },
  {
    id: 'minority-welfare',
    name_en: 'Minority Scholarship',
    level: 'central',
    category: 'education',
    eligibility: {
      minority: ['muslim', 'christian', 'sikh', 'buddhist', 'jain', 'parsi']
    }
  },
  {
    id: 'disability-pension',
    name_en: 'Disability Pension',
    level: 'state',
    state: 'KA',
    category: 'social-welfare',
    eligibility: {
      disability: true,
      disabilityMinPercent: 40
    }
  },
  {
    id: 'income-capped',
    name_en: 'Income Capped Scheme',
    level: 'central',
    category: 'business',
    eligibility: {
      maxAnnualIncome: 300000
    }
  },
  {
    id: 'general-welfare',
    name_en: 'General Welfare',
    level: 'central',
    category: 'social-welfare',
    eligibility: {}
  }
]

describe('matchSchemes v2 Engine', () => {
  it('1. should match Karnataka rural BPL woman', () => {
    const profile = {
      gender: 'female',
      age: 35,
      state: 'KA',
      area: 'rural',
      socialCategory: 'general',
      minority: false,
      disability: false,
      student: false,
      occupation: 'homemaker',
      bpl: true
    }

    const results = matchSchemes(profile, sampleSchemes)
    const gruhaLakshmi = results.find(r => r.schemeId === 'gruha-lakshmi')
    expect(gruhaLakshmi.status).toBe('eligible')
  })

  it('2. should evaluate SC student with guardian income', () => {
    const profile = {
      gender: 'male',
      age: 20,
      state: 'KA',
      area: 'urban',
      socialCategory: 'sc',
      minority: false,
      disability: false,
      student: true,
      occupation: 'student',
      bpl: true,
      guardianIncome: 120000
    }

    const results = matchSchemes(profile, sampleSchemes)
    const general = results.find(r => r.schemeId === 'general-welfare')
    expect(general.status).toBe('eligible')
  })

  it('3. should show Central schemes only and filter out state schemes for non-Karnataka user', () => {
    const profile = {
      gender: 'male',
      age: 30,
      state: 'MH',
      area: 'urban',
      socialCategory: 'general',
      minority: false,
      disability: false,
      student: false,
      occupation: 'employed',
      bpl: false,
      familyIncome: 400000
    }

    const results = matchSchemes(profile, sampleSchemes)
    const gruhaLakshmi = results.find(r => r.schemeId === 'gruha-lakshmi')
    const general = results.find(r => r.schemeId === 'general-welfare')

    expect(gruhaLakshmi).toBeUndefined()
    expect(general).toBeDefined()
  })

  it('4. should handle user with 80% disability', () => {
    const profile = {
      gender: 'male',
      age: 40,
      state: 'KA',
      area: 'urban',
      socialCategory: 'general',
      minority: false,
      disability: true,
      disabilityPercent: 80,
      student: false,
      occupation: 'unemployed',
      bpl: true
    }

    const results = matchSchemes(profile, sampleSchemes)
    const disabScheme = results.find(r => r.schemeId === 'disability-pension')
    expect(disabScheme.status).toBe('eligible')
  })

  it('5. should evaluate non-BPL family with typed family income', () => {
    const profile = {
      gender: 'male',
      age: 40,
      state: 'KA',
      area: 'urban',
      socialCategory: 'general',
      minority: false,
      disability: false,
      student: false,
      occupation: 'employed',
      bpl: false,
      familyIncome: 250000
    }

    const results = matchSchemes(profile, sampleSchemes)
    const capped = results.find(r => r.schemeId === 'income-capped')
    expect(capped.status).toBe('eligible')

    const profileHighIncome = { ...profile, familyIncome: 500000 }
    const resultsHigh = matchSchemes(profileHighIncome, sampleSchemes)
    const cappedHigh = resultsHigh.find(r => r.schemeId === 'income-capped')
    expect(cappedHigh.status).toBe('not_eligible')
  })

  it('6. should handle user who skipped every optional question', () => {
    const profile = {
      gender: 'female',
      age: 25,
      state: 'KA',
      area: 'urban',
      socialCategory: 'general',
      minority: false,
      disability: false,
      student: false,
      occupation: 'employed',
      bpl: false,
      familyIncome: 350000
    }

    const results = matchSchemes(profile, sampleSchemes)
    expect(results.length).toBeGreaterThan(0)
  })

  it('7. should expose met / toCheck / failed counts when criteria are unknown', () => {
    const scheme = {
      id: 'partial-check',
      name_en: 'Partial Check Scheme',
      level: 'central',
      category: 'social-welfare',
      eligibility: {
        gender: 'female',
        minAge: 18,
        bpl: ['bpl']
      }
    }
    const res = evaluateScheme(scheme, { gender: 'female', age: 25 })
    expect(res.status).toBe('partial')
    expect(res.counts).toEqual({ met: 2, toCheck: 1, failed: 0, total: 3 })
  })
})
