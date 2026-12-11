import { describe, it, expect } from 'vitest'
import { seedState } from '../seed'
import * as E from '../engine'
import { readiness } from '../engine'

const get = (s: ReturnType<typeof seedState>, id: string) => s.candidates.find(c => c.id === id)!

describe('seed credibility fixes', () => {
  it('Ready never exceeds Match at any college', () => {
    const s = seedState()
    for (const col of s.colleges) for (const role of s.roles) {
      const r = readiness(col, role)
      expect(r.ready).toBeLessThanOrEqual(r.match)
      expect(r.match).toBeLessThanOrEqual(r.eligible)
    }
  })
  it('Priya is already auto-shortlisted', () => {
    expect(get(seedState(), 'cd-priya').stage).toBe('shortlisted')
  })
  it('batch 2025 hires join in 2025', () => {
    const s = seedState()
    for (const c of s.candidates.filter(c => c.batch === 2025 && c.offer)) expect(c.offer!.joiningDate.startsWith('2025')).toBe(true)
  })
  it('STAR telemetry varies across candidates', () => {
    const wpm = new Set(seedState().candidates.map(c => c.star.wpm))
    expect(wpm.size).toBeGreaterThan(6)
  })
})

describe('automation rules', () => {
  const s0 = seedState()
  const s1 = E.runAutomations(s0)
  it('auto-eligibility moves applied students', () => {
    expect(get(s1, 'cd-meghna').stage).toBe('eligible')
    expect(get(s1, 'cd-mohit').stage).toBe('eligible')
  })
  it('rule 1 shortlists Arjun (81 ≥ 75, AES 85) but not Kunal (71 < 75)', () => {
    expect(get(s1, 'cd-arjun').stage).toBe('shortlisted')
    expect(get(s1, 'cd-kunal').stage).toBe('assessed')
  })
  it('rule 2 moves Harsh to offer ready when all panelists scored 4+', () => {
    expect(get(s1, 'cd-harsh').stage).toBe('offer_ready')
  })
  it('rule 2 waits while a panelist is missing', () => {
    expect(get(s1, 'cd-ananya').stage).toBe('interviewing')
  })
  it('rule 3 sends a WhatsApp reminder for an offer expiring within 48 h', () => {
    expect(get(s1, 'cd-sahil').history.some(h => h.by === 'Rule 3 · Reminder')).toBe(true)
  })
  it('rule 2 waitlists below 4 and rejects below 3.5', () => {
    let s = E.markInterviewHeld(seedState(), 'cd-sanya')
    s = E.submitScorecard(s, 'cd-sanya', { panelistId: 'm-ananya', round: 'Technical panel', technical: 4, communication: 3, problemSolving: 4, verdict: 'waitlist', notes: '' })
    s = E.submitScorecard(s, 'cd-sanya', { panelistId: 'm-rahul', round: 'Technical panel', technical: 4, communication: 4, problemSolving: 3, verdict: 'waitlist', notes: '' })
    s = E.runAutomations(s)
    expect(get(s, 'cd-sanya').stage).toBe('waitlisted')
  })
})

describe('offers, renege and backfill', () => {
  it('offer CTC is inside the role band', () => {
    const s = seedState()
    const o = E.offerFor(s, get(s, 'cd-ishita'))
    expect(o.ctcLpa).toBeGreaterThanOrEqual(10.5)
    expect(o.ctcLpa).toBeLessThanOrEqual(14)
  })
  it('bulk offer, e-sign, TPO lock, HRMS push flow', () => {
    let s = E.sendOffers(seedState(), ['cd-ishita'], 'm-abhishek', 'Slack')
    expect(get(s, 'cd-ishita').stage).toBe('offer_sent')
    s = E.esign(s, 'cd-ishita'); expect(get(s, 'cd-ishita').stage).toBe('accepted')
    s = E.tpoLock(s, 'cd-ishita'); expect(get(s, 'cd-ishita').stage).toBe('placed')
    s = E.pushHrms(s, 'cd-ishita'); expect(get(s, 'cd-ishita').hrms?.pushedAt).toBeTruthy()
    s = E.advanceClock(s, 30); expect(get(s, 'cd-ishita').hrms?.employeeId).toMatch(/^RSI-/)
  })
  it('renege risk reads other offers', () => {
    const s = seedState()
    expect(E.renegeRisk(get(s, 'cd-pooja'))).toBe('High')
    expect(E.renegeRisk(get(s, 'cd-sahil'))).toBe('Medium')
  })
  it('a decline backfills the waitlisted student', () => {
    let s = E.declineOffer(seedState(), 'cd-sahil')
    expect(get(s, 'cd-sahil').stage).toBe('declined')
    expect(get(s, 'cd-tanvi').stage).toBe('offer_ready')
  })
  it('stage order is enforced: no offer action before offer ready', () => {
    const s = seedState()
    expect(E.allowedActions(get(s, 'cd-meghna'))).not.toContain('send_offer')
    expect(E.allowedActions(get(s, 'cd-ishita'))).toContain('send_offer')
  })
})

describe('drives', () => {
  it('invite, nudge, accept a pending TPO drive', () => {
    let s = E.nudgeTpo(seedState(), 'drv-bit-ai')
    expect(s.drives.find(d => d.id === 'drv-bit-ai')!.nudges).toBe(1)
    s = E.tpoRespond(s, 'drv-bit-ai', true)
    expect(s.drives.find(d => d.id === 'drv-bit-ai')!.status).toBe('live')
  })
  it('create role from an approved requisition', () => {
    const s = E.createRoleFromReq(seedState(), 'REQ-2026-0461', { minCgpa: 7, maxBacklogs: 0, minAes: 70, branches: ['CSE', 'IT'], batch: 2026 }, [8, 10], 70)
    expect(s.roles.length).toBe(4)
    expect(s.requisitions.find(r => r.id === 'REQ-2026-0461')!.status).toBe('role_created')
  })
})
