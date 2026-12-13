import { describe, it, expect } from 'vitest'
import { seedState } from '../seed'
import * as E from '../engine'

describe('AIVI talent pool', () => {
  it('has at least 180 made-up students, partner colleges only', () => {
    const s = seedState()
    expect(s.pool.length).toBeGreaterThanOrEqual(180)
    const partners = new Set(s.colleges.filter(c => c.partner).map(c => c.id))
    for (const p of s.pool) {
      expect(p.email.endsWith('-demo.ac.in')).toBe(true)
      expect(p.phone.startsWith('+91 00000')).toBe(true)
      expect(partners.has(p.collegeId)).toBe(true)
    }
  })
  it('is the same every time (fixed seed)', () => {
    expect(seedState().pool[7].name).toBe(seedState().pool[7].name)
  })
  it('seed starts on the SDE-1 job, version 4, no saved shortlists', () => {
    const s = seedState()
    expect(s.version).toBe(4)
    expect(s.activeRoleId).toBe('role-sde1')
    expect(s.shortlists).toEqual([])
  })
})

describe('3.0 actions', () => {
  it('setActiveRole switches the job picker, including All jobs', () => {
    expect(E.setActiveRole(seedState(), 'role-ai').activeRoleId).toBe('role-ai')
    expect(E.setActiveRole(seedState(), 'all').activeRoleId).toBe('all')
  })
  it('bulkShortlist shortlists who meets the bar and skips who does not', () => {
    const r = E.bulkShortlist(seedState(), ['cd-arjun', 'cd-kunal'], 'm-anita')
    expect(r.done).toEqual(['cd-arjun'])
    expect(r.skipped).toEqual(['cd-kunal'])
    expect(r.s.candidates.find(c => c.id === 'cd-arjun')!.stage).toBe('shortlisted')
    expect(r.s.candidates.find(c => c.id === 'cd-kunal')!.stage).toBe('assessed')
  })
  it('inviteFromPool marks students invited and opens a pending TPO drive when none exists', () => {
    const s0 = seedState()
    const bit = s0.pool.filter(p => p.collegeId === 'c-bit').slice(0, 2).map(p => p.id)
    const s = E.inviteFromPool(s0, bit, 'role-sde1')
    for (const id of bit) expect(s.pool.find(p => p.id === id)!.invitedForRoleIds).toContain('role-sde1')
    const d = s.drives.find(x => x.collegeId === 'c-bit' && x.roleId === 'role-sde1')!
    expect(d.status).toBe('pending_tpo')
  })
  it('inviteFromPool reuses a live drive instead of opening a second one', () => {
    const s0 = seedState()
    const ids = s0.pool.filter(p => p.collegeId === 'c-mnnit').slice(0, 1).map(p => p.id)
    const s = E.inviteFromPool(s0, ids, 'role-sde1')
    expect(s.drives.filter(x => x.collegeId === 'c-mnnit' && x.roleId === 'role-sde1').length).toBe(1)
  })
  it('saveShortlist keeps a named list for a job', () => {
    const s = E.saveShortlist(seedState(), 'role-sde1', 'Top MNNIT', ['p-mnnit-1'])
    expect(s.shortlists).toHaveLength(1)
    expect(s.shortlists[0]).toMatchObject({ roleId: 'role-sde1', name: 'Top MNNIT', ids: ['p-mnnit-1'] })
  })
})
