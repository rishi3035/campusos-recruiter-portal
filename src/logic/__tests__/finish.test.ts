import { describe, it, expect } from 'vitest'
import { seedState } from '../seed'
import * as E from '../engine'
import type { State } from '../types'

const fresh = (): State => E.clone(seedState())
const cand = (s: State, id: string) => s.candidates.find(c => c.id === id)!
const withOfferSent = () => {
  const s = fresh()
  const sent = s.candidates.find(x => x.stage === 'offer_sent' && x.offer)
  if (sent) return { s, id: sent.id }
  const r = s.candidates.find(x => x.stage === 'offer_ready')!
  return { s: E.sendOffers(s, [r.id], s.me, 'Portal'), id: r.id }
}

describe('sign in and out', () => {
  it('sign out then sign in with a team email', () => {
    const s = E.signOut(fresh())
    expect(s.signedOut).toBe(true)
    const email = s.members[0].email
    const r = E.signIn(s, email.toUpperCase())
    expect(r.ok).toBe(true)
    expect(r.s.signedOut).toBe(false)
    expect(r.s.me).toBe(s.members[0].id)
  })
  it('unknown email is refused and stays signed out', () => {
    const r = E.signIn(E.signOut(fresh()), 'nobody@example.com')
    expect(r.ok).toBe(false)
    expect(r.s.signedOut).toBe(true)
  })
  it('suspended member cannot sign in', () => {
    const s = E.signOut(fresh()); s.members[1].status = 'suspended'
    expect(E.signIn(s, s.members[1].email).ok).toBe(false)
  })
})

describe('pause drive', () => {
  it('live → paused → live, TPO told', () => {
    const s = fresh(); const dr = s.drives.find(d => d.status === 'live')!
    const p = E.pauseDrive(s, dr.id)
    expect(p.drives.find(d => d.id === dr.id)!.status).toBe('paused')
    expect(p.notifications.length).toBeGreaterThan(s.notifications.length)
    expect(E.pauseDrive(p, dr.id).drives.find(d => d.id === dr.id)!.status).toBe('live')
  })
  it('does nothing to a drive that is not live or paused', () => {
    const s = fresh(); const dr = s.drives.find(d => d.status !== 'live' && d.status !== 'paused')!
    expect(E.pauseDrive(s, dr.id).drives.find(d => d.id === dr.id)!.status).toBe(dr.status)
  })
})

describe('offer follow-ups', () => {
  it('remind student counts reminders', () => {
    const { s, id } = withOfferSent()
    const r = E.remindOffer(E.remindOffer(s, id), id)
    expect(cand(r, id).offer!.reminders).toBe(2)
  })
  it('extend expiry adds days', () => {
    const { s, id } = withOfferSent()
    const before = Date.parse(cand(s, id).offer!.expiresAt)
    const after = Date.parse(cand(E.extendOffer(s, id, 3), id).offer!.expiresAt)
    expect(after - before).toBe(3 * 86400000)
  })
  it('withdraw offer moves student out and runs backfill', () => {
    const { s, id } = withOfferSent()
    const r = E.withdrawOffer(s, id, 'Role cut')
    const c = cand(r, id)
    expect(c.stage).toBe('rejected')
    expect(c.offer).toBeUndefined()
    expect(c.history[c.history.length - 1].note).toContain('Role cut')
    expect(r.log.some(l => l.rule.startsWith('Rule 6'))).toBe(true)
  })
  it('remind and extend ignore students without a sent offer', () => {
    const s = fresh(); const c = s.candidates.find(x => x.stage === 'applied')!
    expect(E.remindOffer(s, c.id)).toBe(s)
    expect(E.extendOffer(s, c.id, 2)).toBe(s)
    expect(E.withdrawOffer(s, c.id, 'x')).toBe(s)
  })
})

describe('drafts, saved filters, panelist drives, prefs, brand', () => {
  it('saves and deletes a role draft', () => {
    const s = E.saveRoleDraft(fresh(), 'SDE-2 draft', { title: 'SDE-2' })
    expect(s.roleDrafts!.length).toBe(1)
    expect(E.deleteRoleDraft(s, s.roleDrafts![0].id).roleDrafts!.length).toBe(0)
  })
  it('saves a filter view', () => {
    const s0 = fresh()
    const s = E.saveView(s0, 'Python 0 backlogs', { skill: 'Python', zeroBacklogs: true })
    expect(s.savedViews.length).toBe(s0.savedViews.length + 1)
    expect(s.savedViews[s.savedViews.length - 1].filters.skill).toBe('Python')
  })
  it('limits a panelist to chosen drives', () => {
    const s = fresh(); const p = s.members.find(m => m.role === 'panelist')!
    const r = E.setMemberDrives(s, p.id, [s.drives[0].id])
    expect(r.members.find(m => m.id === p.id)!.driveIds).toEqual([s.drives[0].id])
  })
  it('keeps preferences in state', () => {
    const r = E.setPref(fresh(), 'notify', { tpo: false })
    expect(r.prefs!.notify).toEqual({ tpo: false })
  })
  it('brand save stamps the time', () => {
    const s = fresh()
    expect(E.saveBrand(s, s.company).company.brandSavedAt).toBe(s.now)
  })
})
