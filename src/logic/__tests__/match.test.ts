import { describe, it, expect } from 'vitest'
import { seedState } from '../seed'
import { matchScore, rankForJob, collegeStats } from '../match'

const s = seedState()
const sde = s.roles.find(r => r.id === 'role-sde1')!
const base = { cgpa: 8.4, backlogs: 0, branch: 'CSE', batch: 2026, aes: 84, skills: ['Java', 'Spring Boot', 'SQL'] }

describe('match', () => {
  it('a strong SDE-1 student fits with a plain reason', () => {
    const m = matchScore(base, sde)
    expect(m.fits).toBe(true)
    expect(m.score).toBeGreaterThanOrEqual(80)
    expect(m.reason).toContain('AES 84')
  })
  it('backlogs break the bar', () => {
    const m = matchScore({ ...base, backlogs: 2 }, sde)
    expect(m.fits).toBe(false)
    expect(m.gaps.some(g => g.includes('backlog'))).toBe(true)
  })
  it('rankForJob keeps only fits, best first', () => {
    const r = rankForJob([{ ...base, aes: 74 }, base, { ...base, backlogs: 3 }], sde, true)
    expect(r.length).toBe(2)
    expect(r[0].match.score).toBeGreaterThanOrEqual(r[r.length - 1].match.score)
  })
  it('collegeStats works for all jobs', () => {
    const st = collegeStats(s, 'c-mnnit', 'all')
    expect(st.applied).toBeGreaterThan(0)
    for (const v of Object.values(st)) expect(v).toBeGreaterThanOrEqual(0)
  })
})
