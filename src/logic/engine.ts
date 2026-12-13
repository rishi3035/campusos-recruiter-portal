// Business logic for the updated funnel. Every function is pure: it takes a
// State and returns a new State, so the UI can undo, persist and test it.
import type { Candidate, College, Role, Scorecard, Stage, State, Verdict, RuleId, Offer, TestResult } from './types'
import { addDays, addHours, fmtDT, hoursBetween, toMs } from './time'

// ---------- stage metadata ----------
export const STAGE_ORDER: Stage[] = [
  'applied', 'eligible', 'assessed', 'shortlisted', 'slot_booked', 'interviewing',
  'offer_ready', 'offer_sent', 'accepted', 'placed', 'joined',
]

export const STAGE_META: Record<Stage, { label: string; tone: Tone; hint: string }> = {
  applied: { label: 'Applied', tone: 'slate', hint: 'Applied in one tap, registrar check queued' },
  ineligible: { label: 'Not eligible', tone: 'slate', hint: 'Registrar data is below the hiring bar' },
  eligible: { label: 'Eligible', tone: 'sky', hint: 'Passes the bar, test pending' },
  assessed: { label: 'Assessed', tone: 'indigo', hint: 'Test score received' },
  shortlisted: { label: 'Shortlisted', tone: 'violet', hint: 'Booking link sent' },
  slot_booked: { label: 'Slot booked', tone: 'blue', hint: 'Interview slot booked by student' },
  interviewing: { label: 'Interviewing', tone: 'blue', hint: 'Scorecards coming in' },
  waitlisted: { label: 'Waitlisted', tone: 'amber', hint: 'Backfill pool' },
  offer_ready: { label: 'Offer ready', tone: 'amber', hint: 'All panelists scored, average 4+' },
  offer_sent: { label: 'Offer sent', tone: 'orange', hint: 'Waiting for Aadhaar eSign' },
  accepted: { label: 'Accepted', tone: 'teal', hint: 'E-signed, waiting for TPO lock' },
  placed: { label: 'Placed', tone: 'green', hint: 'TPO verified and locked' },
  joined: { label: 'Joined', tone: 'emerald', hint: 'Day 1 confirmed by HRMS' },
  rejected: { label: 'Rejected', tone: 'red', hint: 'Not moving forward' },
  declined: { label: 'Declined', tone: 'red', hint: 'Declined or offer expired' },
  reneged: { label: 'Reneged', tone: 'red', hint: 'Backed out after accepting' },
}

export type Tone = 'slate' | 'sky' | 'indigo' | 'violet' | 'blue' | 'amber' | 'orange' | 'teal' | 'green' | 'emerald' | 'red'

export const VERDICT_LABEL: Record<Verdict, string> = { strong_hire: 'Strong Hire', hire: 'Hire', waitlist: 'Waitlist', no_hire: 'No Hire' }

// ---------- helpers ----------
export function clone<T>(x: T): T { return JSON.parse(JSON.stringify(x)) }

function nextId(s: State, prefix: string): string { s.seq += 1; return `${prefix}-${s.seq}` }

export function log(s: State, rule: string, text: string) {
  s.log.unshift({ id: nextId(s, 'log'), at: s.now, rule, text })
  if (s.log.length > 200) s.log.length = 200
}
export function notify(s: State, kind: State['notifications'][number]['kind'], text: string, link?: string) {
  s.notifications.unshift({ id: nextId(s, 'n'), at: s.now, kind, text, read: false, link })
  if (s.notifications.length > 100) s.notifications.length = 100
}

export const byId = <T extends { id: string }>(arr: T[], id?: string) => arr.find(x => x.id === id)
export const roleOf = (s: State, c: Candidate) => byId(s.roles, byId(s.drives, c.driveId)?.roleId)!
export const driveOf = (s: State, c: Candidate) => byId(s.drives, c.driveId)!
export const collegeOf = (s: State, id: string) => byId(s.colleges, id)!
export const memberName = (s: State, id?: string) => byId(s.members, id)?.name ?? 'Someone'
export const me = (s: State) => byId(s.members, s.me)!
export function rule(s: State, id: RuleId) { return s.rules.find(r => r.id === id)! }

function setStage(s: State, c: Candidate, stage: Stage, by: string, note: string) {
  c.stage = stage
  c.stageAt = s.now
  c.history.push({ at: s.now, stage, by, note })
}

function mutate(s: State, id: string, fn: (d: State, c: Candidate) => void): State {
  const d = clone(s)
  const c = d.candidates.find(x => x.id === id)
  if (!c) return s
  fn(d, c)
  return d
}

// ---------- eligibility (step 9: auto-eligibility from registrar) ----------
export function eligibilityGaps(c: Candidate, role: Role): string[] {
  const g: string[] = []
  if (c.cgpa < role.bar.minCgpa) g.push(`CGPA ${c.cgpa.toFixed(2)} is below ${role.bar.minCgpa}`)
  if (c.backlogs > role.bar.maxBacklogs) g.push(`${c.backlogs} active backlog${c.backlogs > 1 ? 's' : ''}`)
  if (!role.bar.branches.includes(c.branch)) g.push(`${c.branch} is not an eligible branch`)
  if (c.batch !== role.bar.batch) g.push(`Batch ${c.batch} is not Batch ${role.bar.batch}`)
  return g
}

export function checkEligibility(s: State, id: string): State {
  return mutate(s, id, (d, c) => {
    if (c.stage !== 'applied') return
    const gaps = eligibilityGaps(c, roleOf(d, c))
    if (gaps.length) setStage(d, c, 'ineligible', 'Registrar check', gaps.join('; '))
    else setStage(d, c, 'eligible', 'Registrar check', 'CGPA, backlogs, branch and batch verified with the registrar')
  })
}

// ---------- PII (two-stage masking) ----------
export const PII_OPEN: Stage[] = ['shortlisted', 'slot_booked', 'interviewing', 'waitlisted', 'offer_ready', 'offer_sent', 'accepted', 'placed', 'joined']
export function piiVisible(c: Candidate) { return PII_OPEN.includes(c.stage) }
export function maskName(c: Candidate) { return `Candidate ${c.roll.slice(-4)}` }

// ---------- readiness directory (fix 6: ready can never exceed match) ----------
export function aesShareAtLeast(college: College, min: number): number {
  const pts: [number, number][] = [[60, college.aesDist.a60], [72, college.aesDist.a72], [80, college.aesDist.a80], [90, college.aesDist.a90], [100, 0]]
  if (min <= 60) return college.aesDist.a60
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]
    if (min <= x1) return y0 + (y1 - y0) * (min - x0) / (x1 - x0)
  }
  return 0
}

export function readiness(college: College, role: Role) {
  const branchShare = role.bar.branches.reduce((a, b) => a + (college.branchMix[b] ?? 0), 0)
  const keys = Object.keys(college.cgpaAbove).map(Number).sort((a, b) => a - b)
  const k = keys.filter(x => x <= role.bar.minCgpa).pop() ?? keys[0]
  const cgpaShare = college.cgpaAbove[String(k)] ?? 0.5
  const eligible = Math.round(college.verifiedProfiles * branchShare * cgpaShare * 0.92) // 0.92 = zero-backlog share
  const match = Math.round(eligible * aesShareAtLeast(college, role.bar.minAes))
  const ready = Math.min(match, Math.round(eligible * aesShareAtLeast(college, Math.max(80, role.bar.minAes))))
  return { eligible, match, ready }
}

export function supplyForecast(college: College, role: Role) {
  const t = college.mockTrend
  const slope = (t[t.length - 1] - t[0]) / (t.length - 1)
  const projected = Math.min(95, t[t.length - 1] + slope * 2)
  const r = readiness(college, role)
  const lift = 1 + Math.max(-0.3, Math.min(0.5, slope / 10))
  return { slope, projected: Math.round(projected), readyBySeason: Math.round(r.ready * lift), now: r.ready }
}

// ---------- assessment (step 10) ----------
export function recordScore(s: State, id: string, score: number, vendor: TestResult['vendor'] = 'AIVI Benchmark'): State {
  return mutate(s, id, (d, c) => {
    if (c.stage !== 'eligible') return
    c.test = { vendor, score, sections: { dsa: clamp(score + 4), sql: clamp(score - 6), aptitude: clamp(score + 1) }, proctorFlags: 0, at: d.now }
    setStage(d, c, 'assessed', vendor, `${vendor} score ${score}% received by webhook`)
  })
}
const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)))

// reuse the AIVI benchmark as round 1: score = AES for students who already took it
export function reuseBenchmark(s: State, driveId: string): State {
  let d = s
  for (const c of s.candidates.filter(x => x.driveId === driveId && x.stage === 'eligible')) d = recordScore(d, c.id, c.aes, 'AIVI Benchmark')
  if (d !== s) { d = clone(d); log(d, 'Assess', `Reused AIVI benchmark as round 1 for ${collegeOf(d, byId(d.drives, driveId)!.collegeId).name}`) }
  return d
}

// ---------- shortlist (step 11, rule 1) ----------
export function passesRule1(s: State, c: Candidate): boolean {
  const role = roleOf(s, c)
  return c.stage === 'assessed' && !!c.test && c.test.score >= role.testCutoff && c.aes >= role.bar.minAes
}

export function shortlist(s: State, id: string, by: string, note?: string): State {
  return mutate(s, id, (d, c) => {
    if (c.stage !== 'assessed') return
    setStage(d, c, 'shortlisted', by, note ?? 'Shortlisted. CGPA and phone unmasked. Booking link sent on WhatsApp and email')
    notify(d, 'student', `Booking link sent to ${c.name} for ${roleOf(d, c).title}`, `workbench-${c.driveId}`)
  })
}

// ---------- slot booking (step 12) ----------
export function bookSlot(s: State, id: string, slotId: string, by = 'Student'): State {
  return mutate(s, id, (d, c) => {
    const slot = d.slots.find(x => x.id === slotId)
    if (!slot || slot.candidateId || !['shortlisted', 'slot_booked'].includes(c.stage)) return
    if (c.slotId) { const old = d.slots.find(x => x.id === c.slotId); if (old) old.candidateId = undefined }
    slot.candidateId = c.id
    c.slotId = slot.id
    setStage(d, c, 'slot_booked', by, `Booked ${slot.round} on ${fmtDT(slot.at)}. Calendar invite and video link sent; WhatsApp reminder set for 2 h before`)
  })
}

export function openSlots(s: State, driveId: string) { return s.slots.filter(x => x.driveId === driveId && !x.candidateId && toMs(x.at) > toMs(s.now)) }

export function markInterviewHeld(s: State, id: string): State {
  return mutate(s, id, (d, c) => {
    if (c.stage !== 'slot_booked') return
    setStage(d, c, 'interviewing', 'Calendar', 'Interview held. Waiting for panel scorecards')
  })
}

// ---------- scorecards (step 13, 15 / rule 2) ----------
export function requiredPanel(s: State, c: Candidate): string[] { return byId(s.slots, c.slotId)?.panelIds ?? [] }
export function cardAvg(k: Pick<Scorecard, 'technical' | 'communication' | 'problemSolving'>) { return (k.technical + k.communication + k.problemSolving) / 3 }
export function panelAvg(c: Candidate): number | null {
  if (!c.scorecards.length) return null
  return c.scorecards.reduce((a, k) => a + cardAvg(k), 0) / c.scorecards.length
}
export function missingScorers(s: State, c: Candidate): string[] {
  const done = new Set(c.scorecards.map(k => k.panelistId))
  return requiredPanel(s, c).filter(p => !done.has(p))
}

export function submitScorecard(s: State, id: string, card: Omit<Scorecard, 'at'>): State {
  return mutate(s, id, (d, c) => {
    if (!['interviewing', 'slot_booked'].includes(c.stage)) return
    if (c.stage === 'slot_booked') setStage(d, c, 'interviewing', 'Calendar', 'Interview held')
    c.scorecards = c.scorecards.filter(k => k.panelistId !== card.panelistId)
    c.scorecards.push({ ...card, at: d.now })
    c.history.push({ at: d.now, stage: 'note', by: memberName(d, card.panelistId), note: `Scorecard: ${VERDICT_LABEL[card.verdict]} (${cardAvg(card).toFixed(1)}/5)` })
  })
}

export function waitlist(s: State, id: string, by: string): State {
  return mutate(s, id, (d, c) => { if (['interviewing', 'offer_ready'].includes(c.stage)) setStage(d, c, 'waitlisted', by, 'Moved to the backfill waitlist') })
}
export function promoteFromWaitlist(s: State, id: string, by: string): State {
  return mutate(s, id, (d, c) => { if (c.stage === 'waitlisted') setStage(d, c, 'offer_ready', by, 'Promoted from waitlist') })
}

// ---------- offers (steps 16-17, rule 7) ----------
export function offerFor(s: State, c: Candidate): Offer {
  const role = roleOf(s, c)
  const t = s.settings.offerTemplate
  const avg = panelAvg(c) ?? 4
  // CTC inside the band, scaled by panel average 4.0 -> min, 5.0 -> max
  const ctc = +(role.ctcMin + (role.ctcMax - role.ctcMin) * Math.max(0, Math.min(1, avg - 4))).toFixed(1)
  const variable = +(ctc * t.variablePct / 100).toFixed(2)
  return {
    ctcLpa: ctc, variableLpa: variable, baseLpa: +(ctc - variable).toFixed(2), joiningBonus: t.joiningBonus,
    joiningDate: t.joiningDate, expiresAt: addDays(s.now, t.expiryDays),
  }
}

export function sendOffers(s: State, ids: string[], approverId: string, channel: 'Slack' | 'Teams' | 'Portal'): State {
  const d = clone(s)
  let n = 0
  for (const c of d.candidates.filter(x => ids.includes(x.id) && x.stage === 'offer_ready')) {
    c.offer = { ...offerFor(d, c), sentAt: d.now, approvedBy: approverId, approvalChannel: channel, esign: { status: 'pending', method: 'Aadhaar eSign' } }
    setStage(d, c, 'offer_sent', memberName(d, approverId), `Offer ₹${c.offer.ctcLpa} LPA approved in ${channel} and sent for Aadhaar eSign. Expires ${fmtDT(c.offer.expiresAt)}`)
    n++
  }
  if (n) { log(d, 'Rule 7 · Bulk offer', `${n} offer${n > 1 ? 's' : ''} generated from template and sent after approval in ${channel}`); notify(d, 'offer', `${n} offer letter${n > 1 ? 's' : ''} sent for e-sign`, 'offers') }
  return d
}

export function esign(s: State, id: string): State {
  return mutate(s, id, (d, c) => {
    if (c.stage !== 'offer_sent' || !c.offer) return
    c.offer.esign = { status: 'signed', at: d.now, method: 'Aadhaar eSign' }
    setStage(d, c, 'accepted', c.name, 'Offer e-signed with Aadhaar eSign. Sent to TPO for verification')
    notify(d, 'offer', `${c.name} e-signed the offer. Waiting for the TPO to lock Placed`, 'offers')
    autoCloseCheck(d, roleOf(d, c).id)
  })
}

export function declineOffer(s: State, id: string, reason = 'Student declined'): State {
  let d = mutate(s, id, (dd, c) => { if (c.stage === 'offer_sent') setStage(dd, c, 'declined', c.name, reason) })
  if (d !== s) d = backfill(d, id)
  return d
}

// ---------- TPO lock (step 18) and renege ----------
export function tpoLock(s: State, id: string): State {
  return mutate(s, id, (d, c) => {
    if (c.stage !== 'accepted') return
    const col = collegeOf(d, c.collegeId)
    setStage(d, c, 'placed', `TPO · ${col.tpo.name}`, `Placement verified and locked by ${col.short} placement cell`)
    notify(d, 'tpo', `${col.short} TPO locked ${c.name} as Placed`, 'prejoin')
  })
}

export function renegeRisk(c: Candidate): 'High' | 'Medium' | 'Low' {
  if (c.otherOffers >= 2) return 'High'
  if (c.otherOffers === 1) return 'Medium'
  return 'Low'
}

export function renege(s: State, id: string): State {
  let d = mutate(s, id, (dd, c) => {
    if (!['accepted', 'placed', 'offer_sent'].includes(c.stage)) return
    setStage(dd, c, 'reneged', 'TPO signal', 'Student backed out of the offer')
  })
  if (d !== s) d = backfill(d, id)
  return d
}

// rule 6: renege backfill from waitlist
export function backfill(s: State, lostId: string): State {
  const d = clone(s)
  if (!rule(d, 'r6_backfill').enabled) return d
  const lost = d.candidates.find(x => x.id === lostId)!
  const roleId = roleOf(d, lost).id
  const pool = d.candidates.filter(x => x.stage === 'waitlisted' && roleOf(d, x).id === roleId)
    .sort((a, b) => (panelAvg(b) ?? 0) - (panelAvg(a) ?? 0))
  const next = pool[0]
  if (next) {
    setStage(d, next, 'offer_ready', 'Rule 6 · Backfill', `Backfill for ${lost.name}: top of the waitlist (panel avg ${(panelAvg(next) ?? 0).toFixed(1)})`)
    log(d, 'Rule 6 · Backfill', `${lost.name} left the pipeline. ${next.name} moved from waitlist to Offer ready`)
    notify(d, 'automation', `Backfill: ${next.name} is offer ready in place of ${lost.name}`, 'offers')
  } else {
    log(d, 'Rule 6 · Backfill', `${lost.name} left the pipeline. Waitlist for this role is empty`)
  }
  return d
}

// ---------- HRMS bridge (steps 19-22) ----------
export function pushHrms(s: State, id: string): State {
  return mutate(s, id, (d, c) => {
    if (c.stage !== 'placed' || c.hrms?.pushedAt) return
    c.hrms = { system: d.company.hrms, pushedAt: d.now, kit: false, bgv: 'not_started', digilocker: false, learningPct: 0, day1: 'scheduled' }
    c.history.push({ at: d.now, stage: 'note', by: 'HRMS bridge', note: `Signed API call sent to ${d.company.hrms}. Pre-hire record requested` })
    log(d, 'HRMS bridge', `${c.name} pushed to ${d.company.hrms} as a pre-hire`)
  })
}

export function hrmsStep(c: Candidate): number {
  // 1 accepted, 2 TPO locked, 3 pushed, 4 pre-hire, 5 onboarding, 6 Day 1 pulled back
  if (['offer_sent', 'offer_ready'].includes(c.stage) || !c.offer) return 0
  if (c.stage === 'accepted') return 1
  if (!c.hrms?.pushedAt) return 2
  if (!c.hrms.preHireId) return 3
  if (!c.hrms.employeeId || c.hrms.bgv !== 'clear') return 4
  if (c.stage !== 'joined') return 5
  return 6
}

export function markJoined(s: State, id: string, joined: boolean): State {
  return mutate(s, id, (d, c) => {
    if (c.stage !== 'placed' || !c.hrms) return
    c.hrms.day1 = joined ? 'joined' : 'no_show'
    if (joined) setStage(d, c, 'joined', d.company.hrms, 'Day 1 attendance pulled back from HRMS')
    else { setStage(d, c, 'reneged', d.company.hrms, 'No-show on Day 1 reported by HRMS') }
  })
}

export function rate(s: State, id: string, which: 'rating6' | 'rating12', v: number): State {
  return mutate(s, id, (d, c) => { c[which] = v })
}

// ---------- rejection (rule 4) ----------
export function reject(s: State, id: string, by: string, note = 'Not moving forward'): State {
  return mutate(s, id, (d, c) => {
    if (['placed', 'joined', 'rejected'].includes(c.stage)) return
    setStage(d, c, 'rejected', by, note)
  })
}

// ---------- drives & colleges (steps 4-6) ----------
export function inviteColleges(s: State, roleId: string, collegeIds: string[], day0Date?: string): State {
  const d = clone(s)
  const role = byId(d.roles, roleId)!
  for (const cid of collegeIds) {
    if (d.drives.some(x => x.roleId === roleId && x.collegeId === cid && x.status !== 'declined')) continue
    const col = collegeOf(d, cid)
    d.drives.push({
      id: nextId(d, 'drv'), collegeId: cid, roleId, batch: role.bar.batch, status: 'pending_tpo', invitedAt: d.now,
      day0: { requested: !!day0Date, date: day0Date }, nudges: 0, external: !col.partner,
      logistics: { mode: 'Virtual', venue: 'To be confirmed with TPO', labs: 0, travelers: 0 },
      chat: [{ id: nextId(d, 'm'), from: 'hr', name: memberName(d, d.me), at: d.now, text: `Hello ${col.tpo.name}, we would like to run a ${role.title} drive for Batch ${role.bar.batch}.${day0Date ? ` We are requesting a Day-0 slot on ${fmtDT(day0Date).split(',')[0]}.` : ''}` }],
    })
  }
  log(d, 'Bulk TPO invite', `Invited ${collegeIds.length} college${collegeIds.length > 1 ? 's' : ''} to ${role.title}${day0Date ? ' with a Day-0 slot ask' : ''}`)
  return d
}

export function tpoRespond(s: State, driveId: string, accept: boolean): State {
  const d = clone(s)
  const dr = byId(d.drives, driveId)!
  if (!['pending_tpo', 'invited'].includes(dr.status)) return s
  const col = collegeOf(d, dr.collegeId)
  dr.status = accept ? 'live' : 'declined'
  dr.respondedAt = d.now
  if (accept && dr.day0.requested) dr.day0.confirmed = true
  dr.chat.push({ id: nextId(d, 'm'), from: 'tpo', name: col.tpo.name, at: d.now, text: accept ? `Approved. ${dr.day0.requested ? 'Day-0 slot confirmed. ' : ''}Students will see the drive in CampusOS today.` : 'We cannot host this drive this season.' })
  notify(d, 'tpo', `${col.short} TPO ${accept ? 'approved' : 'declined'} the drive`, `drive-${dr.id}`)
  return d
}

export function nudgeTpo(s: State, driveId: string): State {
  const d = clone(s)
  const dr = byId(d.drives, driveId)!
  dr.nudges += 1
  dr.chat.push({ id: nextId(d, 'm'), from: 'hr', name: memberName(d, d.me), at: d.now, text: 'Gentle reminder on the drive invite. Happy to adjust dates or the Day-0 slot if that helps.' })
  log(d, 'TPO chat', `Nudged ${collegeOf(d, dr.collegeId).short} TPO (${dr.nudges} so far)`)
  return d
}

export function withdrawDrive(s: State, driveId: string): State {
  const d = clone(s)
  const dr = byId(d.drives, driveId)!
  dr.status = 'declined'
  dr.chat.push({ id: nextId(d, 'm'), from: 'hr', name: memberName(d, d.me), at: d.now, text: 'We are withdrawing this invite for now. Thank you for your time.' })
  return d
}

export function sendChat(s: State, driveId: string, text: string): State {
  const d = clone(s)
  const dr = byId(d.drives, driveId)!
  dr.chat.push({ id: nextId(d, 'm'), from: 'hr', name: memberName(d, d.me), at: d.now, text })
  return d
}

// ---------- roles (steps 1-2) ----------
export function createRoleFromReq(s: State, reqId: string, bar: Role['bar'], ctc: [number, number], cutoff: number): State {
  const d = clone(s)
  const req = byId(d.requisitions, reqId)!
  if (req.status === 'role_created') return s
  const id = nextId(d, 'role')
  d.roles.push({
    id, reqId, title: req.title, team: req.team, location: 'Noida / Pune', headcount: req.headcount, ctcMin: ctc[0], ctcMax: ctc[1],
    bar, testCutoff: cutoff, rounds: ['AIVI benchmark', 'Async STAR', 'Technical panel', 'Hiring manager'],
    hiringManagerId: 'm-karan', status: 'open', createdFrom: 'HRMS requisition',
    careersBlurb: `Join ${d.company.name} as ${req.title} in the ${req.team} team.`,
  })
  req.status = 'role_created'; req.roleId = id
  log(d, 'Requisition sync', `Role "${req.title}" created from ${req.system} requisition ${req.id} (${req.headcount} headcount)`)
  return d
}

// rule 5: auto-close role when accepted offers reach headcount
export function acceptedCount(s: State, roleId: string) {
  return s.candidates.filter(c => ['accepted', 'placed', 'joined'].includes(c.stage) && roleOf(s, c).id === roleId).length
}
function autoCloseCheck(d: State, roleId: string) {
  const role = byId(d.roles, roleId)!
  if (!rule(d, 'r5_autoclose').enabled || role.status === 'closed') return
  if (acceptedCount(d, roleId) >= role.headcount) {
    role.status = 'closed'; role.closedAt = d.now
    log(d, 'Rule 5 · Auto-close', `${role.title} closed: accepted offers reached headcount ${role.headcount}`)
    notify(d, 'automation', `${role.title} is fully hired and closed`, 'roles')
  }
}

// ---------- automation engine ----------
export function runAutomations(s: State): State {
  const d = clone(s)
  // applied -> registrar eligibility (always on)
  for (const c of d.candidates.filter(x => x.stage === 'applied')) {
    const gaps = eligibilityGaps(c, roleOf(d, c))
    if (gaps.length) setStage(d, c, 'ineligible', 'Registrar check', gaps.join('; '))
    else setStage(d, c, 'eligible', 'Registrar check', 'CGPA, backlogs, branch and batch verified with the registrar')
    log(d, 'Auto-eligibility', `${c.name}: ${gaps.length ? 'not eligible' : 'eligible'}`)
  }
  // rule 1
  if (rule(d, 'r1_shortlist').enabled) {
    for (const c of d.candidates.filter(x => passesRule1(d, x))) {
      const role = roleOf(d, c)
      setStage(d, c, 'shortlisted', 'Rule 1 · Auto-shortlist', `Test ${c.test!.score}% ≥ ${role.testCutoff}% cutoff and AES ${c.aes} ≥ ${role.bar.minAes}. Booking link sent`)
      log(d, 'Rule 1 · Auto-shortlist', `${c.name} shortlisted (test ${c.test!.score}%, AES ${c.aes}) and booking link sent`)
    }
  }
  // rule 2
  const r2 = rule(d, 'r2_advance')
  if (r2.enabled) {
    for (const c of d.candidates.filter(x => x.stage === 'interviewing')) {
      const req = requiredPanel(d, c)
      if (!req.length || missingScorers(d, c).length) continue
      const avg = panelAvg(c)!
      if (avg >= r2.params.minAvg) {
        setStage(d, c, 'offer_ready', 'Rule 2 · Auto-advance', `All ${req.length} panelists scored, average ${avg.toFixed(1)} ≥ ${r2.params.minAvg}`)
        log(d, 'Rule 2 · Auto-advance', `${c.name} is Offer ready (avg ${avg.toFixed(1)})`)
      } else if (avg >= r2.params.waitlistAvg) {
        setStage(d, c, 'waitlisted', 'Rule 2 · Auto-advance', `Average ${avg.toFixed(1)} is below ${r2.params.minAvg}. Added to waitlist`)
        log(d, 'Rule 2 · Auto-advance', `${c.name} waitlisted (avg ${avg.toFixed(1)})`)
      } else {
        setStage(d, c, 'rejected', 'Rule 2 · Auto-advance', `Average ${avg.toFixed(1)} is below ${r2.params.waitlistAvg}`)
        log(d, 'Rule 2 · Auto-advance', `${c.name} not advanced (avg ${avg.toFixed(1)})`)
      }
    }
  }
  // rule 3 reminders
  const r3 = rule(d, 'r3_reminders')
  if (r3.enabled) {
    for (const c of d.candidates.filter(x => x.stage === 'interviewing')) {
      const slot = byId(d.slots, c.slotId)
      if (!slot) continue
      const late = hoursBetween(slot.at, d.now) >= r3.params.panelHours
      const missing = missingScorers(d, c)
      if (late && missing.length && !c.history.some(h => h.by === 'Rule 3 · Reminder' && hoursBetween(h.at, d.now) < 24)) {
        c.history.push({ at: d.now, stage: 'note', by: 'Rule 3 · Reminder', note: `Scorecard reminder sent to ${missing.map(m => memberName(d, m)).join(', ')}` })
        log(d, 'Rule 3 · Reminder', `Reminded ${missing.map(m => memberName(d, m)).join(', ')} to score ${c.name}`)
      }
    }
    for (const c of d.candidates.filter(x => x.stage === 'offer_sent' && x.offer)) {
      const left = hoursBetween(d.now, c.offer!.expiresAt)
      if (left <= r3.params.offerHours && left > 0 && !c.history.some(h => h.by === 'Rule 3 · Reminder' && h.note.includes('expires'))) {
        c.history.push({ at: d.now, stage: 'note', by: 'Rule 3 · Reminder', note: `WhatsApp reminder: offer expires ${fmtDT(c.offer!.expiresAt)}` })
        log(d, 'Rule 3 · Reminder', `${c.name}: offer expires in ${Math.round(left)} h, WhatsApp reminder sent`)
      }
    }
  }
  // rule 4 branded auto-reject after delay
  const r4 = rule(d, 'r4_autoreject')
  if (r4.enabled) {
    for (const c of d.candidates.filter(x => (x.stage === 'rejected' || x.stage === 'ineligible') && !x.rejectNotifiedAt)) {
      if (hoursBetween(c.stageAt, d.now) >= r4.params.delayHours) {
        c.rejectNotifiedAt = d.now
        log(d, 'Rule 4 · Auto-reject', `Branded "thank you" note sent to ${c.name}`)
      }
    }
  }
  // offer expiry
  for (const c of d.candidates.filter(x => x.stage === 'offer_sent' && x.offer && toMs(x.offer.expiresAt) <= toMs(d.now))) {
    setStage(d, c, 'declined', 'System', 'Offer expired without e-sign')
    log(d, 'Offer expiry', `${c.name}'s offer expired`)
  }
  // rule 5
  for (const r of d.roles) autoCloseCheck(d, r.id)
  return d
}

// advance demo clock: moves time, progresses HRMS bridge, then runs rules
export function advanceClock(s: State, hours: number): State {
  let d = clone(s)
  d.now = addHours(d.now, hours)
  for (const c of d.candidates) {
    const h = c.hrms
    if (!h?.pushedAt) continue
    const since = hoursBetween(h.pushedAt, d.now)
    if (since >= 2 && !h.preHireId) { h.preHireId = `PH-${c.roll.slice(-5)}`; c.history.push({ at: d.now, stage: 'note', by: d.company.hrms, note: `Pre-hire ${h.preHireId} created` }) }
    if (since >= 24 && !h.employeeId) {
      h.employeeId = `RSI-${String(26000 + (parseInt(c.roll.slice(-4)) % 1000)).padStart(5, '0')}`
      h.workEmail = `${c.name.toLowerCase().replace(/[^a-z]+/g, '.')}@rsystems-demo.com`
      h.kit = true; h.bgv = 'in_progress'
      c.history.push({ at: d.now, stage: 'note', by: d.company.hrms, note: `Employee ID ${h.employeeId} and work email pulled back. Laptop kit ordered. BGV started` })
      log(d, 'HRMS bridge', `${c.name} got employee ID ${h.employeeId}`)
    }
    if (since >= 72 && h.bgv === 'in_progress') { h.bgv = 'clear'; h.digilocker = true }
    if (h.learningPct < 100 && since >= 24) h.learningPct = Math.min(100, h.learningPct + Math.round(hours / 24 * 12))
  }
  d = runAutomations(d)
  return d
}

// ---------- analytics ----------
export function funnelCounts(cands: Candidate[]) {
  const reached = (st: Stage) => cands.filter(c => c.history.some(h => h.stage === st) || c.stage === st).length
  return [
    { key: 'applied', label: 'Applied', n: cands.length },
    { key: 'eligible', label: 'Eligible', n: reached('eligible') },
    { key: 'assessed', label: 'Assessed', n: reached('assessed') },
    { key: 'shortlisted', label: 'Shortlisted', n: reached('shortlisted') },
    { key: 'interviewing', label: 'Interviewed', n: reached('interviewing') },
    { key: 'offer_sent', label: 'Offered', n: reached('offer_sent') },
    { key: 'accepted', label: 'Accepted', n: reached('accepted') },
    { key: 'placed', label: 'Placed', n: reached('placed') },
    { key: 'joined', label: 'Joined', n: reached('joined') },
  ]
}

export function allowedActions(c: Candidate): string[] {
  switch (c.stage) {
    case 'applied': return ['check_eligibility', 'reject']
    case 'eligible': return ['record_score', 'reject']
    case 'assessed': return ['shortlist', 'reject']
    case 'shortlisted': return ['book_slot', 'reject']
    case 'slot_booked': return ['book_slot', 'mark_held', 'scorecard', 'reject']
    case 'interviewing': return ['scorecard', 'waitlist', 'reject']
    case 'waitlisted': return ['promote', 'reject']
    case 'offer_ready': return ['send_offer', 'waitlist']
    case 'offer_sent': return ['esign', 'decline']
    case 'accepted': return ['tpo_lock', 'renege']
    case 'placed': return c.hrms?.pushedAt ? ['mark_joined', 'renege'] : ['push_hrms', 'renege']
    case 'joined': return ['rate']
    default: return []
  }
}

export const ACTION_LABEL: Record<string, string> = {
  check_eligibility: 'Run registrar check', record_score: 'Record test score', shortlist: 'Shortlist & send booking link',
  book_slot: 'Book interview slot', mark_held: 'Mark interview held', scorecard: 'Panel scorecard', waitlist: 'Move to waitlist',
  promote: 'Promote to offer ready', send_offer: 'Approve & send offer', esign: 'Simulate student e-sign', decline: 'Mark declined',
  tpo_lock: 'Simulate TPO lock', renege: 'Report renege', push_hrms: 'Push to HRMS', mark_joined: 'Confirm Day 1', rate: 'Add quality rating', reject: 'Reject',
}

// ---------- 3.0: job picker, bulk shortlist, talent pool ----------
export function setActiveRole(s: State, roleId: string | 'all'): State {
  return { ...s, activeRoleId: roleId }
}

export function bulkShortlist(s: State, ids: string[], by: string): { s: State; done: string[]; skipped: string[] } {
  let d = s
  const done: string[] = [], skipped: string[] = []
  for (const id of ids) {
    const c = d.candidates.find(x => x.id === id)
    if (c && passesRule1(d, c)) { d = shortlist(d, id, by); done.push(id) } else skipped.push(id)
  }
  if (done.length) { d = clone(d); log(d, 'Bulk shortlist', `${done.length} shortlisted${skipped.length ? `, ${skipped.length} skipped (below the bar)` : ''}`) }
  return { s: d, done, skipped }
}

export function inviteFromPool(s: State, poolIds: string[], roleId: string): State {
  let d = clone(s)
  const picked = (d.pool ?? []).filter(p => poolIds.includes(p.id))
  for (const p of picked) if (!p.invitedForRoleIds.includes(roleId)) p.invitedForRoleIds.push(roleId)
  const colleges = [...new Set(picked.map(p => p.collegeId))]
  const needDrive = colleges.filter(cid => !d.drives.some(x => x.roleId === roleId && x.collegeId === cid && x.status !== 'declined' && x.status !== 'closed'))
  if (needDrive.length) d = inviteColleges(d, roleId, needDrive)
  const role = byId(d.roles, roleId)!
  log(d, 'Talent Pool invite', `Invited ${picked.length} pool student${picked.length === 1 ? '' : 's'} to apply for ${role.title}`)
  notify(d, 'student', `${picked.length} student${picked.length === 1 ? '' : 's'} invited to apply for ${role.title}`, 'pool')
  return d
}

export function saveShortlist(s: State, roleId: string, name: string, ids: string[]): State {
  const d = clone(s)
  d.shortlists = [...(d.shortlists ?? []), { id: nextId(d, 'sl'), roleId, name, ids: [...ids] }]
  return d
}

// ---------- 3.0 finishing actions ----------
export function signOut(s: State): State { return { ...s, signedOut: true } }

export function signIn(s: State, email: string): { s: State; ok: boolean } {
  const m = s.members.find(x => x.email.toLowerCase() === email.trim().toLowerCase())
  if (!m || m.status === 'suspended') return { s, ok: false }
  const d = clone(s)
  d.me = m.id; d.signedOut = false
  log(d, 'Sign in', `${m.name} signed in`)
  return { s: d, ok: true }
}

// 2.11 Pause drive: live ⇄ paused. Students cannot apply while paused.
export function pauseDrive(s: State, driveId: string): State {
  const dr0 = byId(s.drives, driveId)
  if (!dr0 || (dr0.status !== 'live' && dr0.status !== 'paused')) return s
  const d = clone(s)
  const dr = byId(d.drives, driveId)!
  const col = collegeOf(d, dr.collegeId)
  const pausing = dr.status === 'live'
  dr.status = pausing ? 'paused' : 'live'
  dr.chat.push({ id: nextId(d, 'm'), from: 'hr', name: memberName(d, d.me), at: d.now, text: pausing ? 'We are pausing applications for this drive for now. Students already in process carry on.' : 'Applications are open again for this drive.' })
  log(d, 'Drive', `${col.short} drive ${pausing ? 'paused' : 'resumed'} by ${memberName(d, d.me)}`)
  notify(d, 'tpo', `${col.short} TPO told: drive ${pausing ? 'paused' : 'resumed'}`, `drive-${dr.id}`)
  return d
}

// 4.1 Offer follow-ups
export function remindOffer(s: State, id: string): State {
  const c0 = s.candidates.find(x => x.id === id)
  if (!c0 || c0.stage !== 'offer_sent' || !c0.offer) return s
  return mutate(s, id, (d, c) => {
    c.offer!.reminders = (c.offer!.reminders ?? 0) + 1
    c.history.push({ at: d.now, stage: 'note', by: memberName(d, d.me), note: `Reminder sent to sign the offer (${c.offer!.reminders} so far)` })
    log(d, 'Offers', `Reminder sent to ${c.name} to e-sign the offer`)
  })
}

export function extendOffer(s: State, id: string, days: number): State {
  const c0 = s.candidates.find(x => x.id === id)
  if (!c0 || c0.stage !== 'offer_sent' || !c0.offer || days <= 0) return s
  return mutate(s, id, (d, c) => {
    c.offer!.expiresAt = addDays(c.offer!.expiresAt, days)
    c.history.push({ at: d.now, stage: 'note', by: memberName(d, d.me), note: `Offer expiry extended by ${days} day${days === 1 ? '' : 's'} to ${fmtDT(c.offer!.expiresAt)}` })
    log(d, 'Offers', `${c.name}'s offer extended by ${days} day${days === 1 ? '' : 's'}`)
  })
}

export function withdrawOffer(s: State, id: string, reason: string): State {
  const c0 = s.candidates.find(x => x.id === id)
  if (!c0 || !['offer_ready', 'offer_sent', 'accepted'].includes(c0.stage)) return s
  let d = mutate(s, id, (dd, c) => {
    c.offer = undefined
    setStage(dd, c, 'rejected', memberName(dd, dd.me), `Offer withdrawn by HR: ${reason}`)
    const col = collegeOf(dd, c.collegeId)
    notify(dd, 'offer', `Offer to ${c.name} withdrawn. ${col.short} TPO and the student were told`, `college-${col.id}`)
  })
  d = backfill(d, id)
  return d
}

// 5.2 Save draft
export function saveRoleDraft(s: State, title: string, data: Record<string, unknown>): State {
  const d = clone(s)
  d.roleDrafts = d.roleDrafts ?? []
  d.roleDrafts.push({ id: nextId(d, 'draft'), title: title.trim() || 'Untitled role', at: d.now, data })
  return d
}
export function deleteRoleDraft(s: State, id: string): State {
  return { ...s, roleDrafts: (s.roleDrafts ?? []).filter(x => x.id !== id) }
}

// 2.6 Save this filter
export function saveView(s: State, name: string, filters: Record<string, string | boolean>): State {
  const d = clone(s)
  d.savedViews.push({ id: nextId(d, 'view'), name: name.trim() || 'My filter', filters })
  return d
}

// 7.1 Add to drives
export function setMemberDrives(s: State, memberId: string, driveIds: string[]): State {
  const d = clone(s)
  const m = byId(d.members, memberId)
  if (!m) return s
  m.driveIds = driveIds
  log(d, 'Team', `${m.name} can now see ${driveIds.length ? `${driveIds.length} drive${driveIds.length === 1 ? '' : 's'}` : 'every drive'}`)
  return d
}
export function memberSeesDrive(m: { driveIds?: string[] }, driveId: string) { return !m.driveIds?.length || m.driveIds.includes(driveId) }

// Settings kept between visits
export function setPref<K extends keyof NonNullable<State['prefs']>>(s: State, key: K, value: NonNullable<State['prefs']>[K]): State {
  return { ...s, prefs: { ...(s.prefs ?? {}), [key]: value } }
}

// 8.4 Save brand page
export function saveBrand(s: State, company: State['company']): State {
  return { ...s, company: { ...company, name: company.name.trim(), brandSavedAt: s.now } }
}
