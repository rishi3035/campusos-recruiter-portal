// Pure helpers for the ATS & Webhooks page (score import and CSV export).
import type { Candidate, State } from '../logic/types'
import * as E from '../logic/engine'

export type ImportKind = 'shortlisted' | 'scored' | 'not_waiting' | 'not_found' | 'unreadable'
export interface ImportRow { input: string; kind: ImportKind; candidateId?: string; score?: number; note: string }

/**
 * Reads "roll,score" (or "email,score") lines. Each matching student waiting for a
 * test gets the score. If Rule 1 (Auto-shortlist) is on and the student passes the
 * job's test cutoff and AES bar, they are shortlisted at once.
 */
export function importScores(s: State, text: string): { s: State; rows: ImportRow[] } {
  let d = s
  const rows: ImportRow[] = []
  const r1On = E.rule(s, 'r1_shortlist').enabled
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim()
    if (!line) continue
    const parts = line.split(/[,;\t ]+/).filter(Boolean)
    const key = parts[0] ?? ''
    const score = Number(parts[1])
    if (parts.length < 2 || !Number.isFinite(score) || score < 0 || score > 100) {
      rows.push({ input: key || line, kind: 'unreadable', note: 'Could not read this line. Use roll number, then a score from 0 to 100.' })
      continue
    }
    const k = key.toLowerCase()
    const c = d.candidates.find(x => x.roll.toLowerCase() === k || x.email.toLowerCase() === k)
    if (!c) { rows.push({ input: key, kind: 'not_found', score, note: 'No student with this roll number or email' }); continue }
    if (c.stage === 'eligible') d = E.recordScore(d, c.id, Math.round(score), 'HackerRank')
    else if (c.stage === 'assessed') d = rescore(d, c.id, Math.round(score))
    else { rows.push({ input: key, kind: 'not_waiting', candidateId: c.id, score, note: `Not waiting for a test (now ${E.STAGE_META[c.stage].label})` }); continue }
    const now = d.candidates.find(x => x.id === c.id)!
    if (r1On && E.passesRule1(d, now)) {
      const role = E.roleOf(d, now)
      d = E.shortlist(d, c.id, 'Rule 1 · Auto-shortlist', `Test ${now.test!.score}% ≥ ${role.testCutoff}% cutoff and AES ${now.aes} ≥ ${role.bar.minAes}. Booking link sent`)
      d = E.clone(d)
      E.log(d, 'Rule 1 · Auto-shortlist', `${now.name} shortlisted from imported score ${now.test!.score}%`)
      rows.push({ input: key, kind: 'shortlisted', candidateId: c.id, score, note: `Score ${Math.round(score)}% saved and shortlisted. Booking link sent` })
    } else {
      rows.push({ input: key, kind: 'scored', candidateId: c.id, score, note: `Score ${Math.round(score)}% saved` })
    }
  }
  const n = rows.filter(r => r.kind === 'scored' || r.kind === 'shortlisted').length
  if (n) { d = E.clone(d); E.log(d, 'Score import', `${n} test score${n === 1 ? '' : 's'} imported`) }
  return { s: d, rows }
}

// A student who already has a score gets the newer one (stage stays "Assessed").
function rescore(s: State, id: string, score: number): State {
  const d = E.clone(s)
  const c = d.candidates.find(x => x.id === id)!
  const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)))
  c.test = { vendor: c.test?.vendor ?? 'HackerRank', score, sections: { dsa: clamp(score + 4), sql: clamp(score - 6), aptitude: clamp(score + 1) }, proctorFlags: c.test?.proctorFlags ?? 0, at: d.now }
  c.history.push({ at: d.now, stage: 'note', by: 'Score import', note: `Test score updated to ${score}%` })
  return d
}

// ---------- CSV export ----------
const cell = (v: string | number | undefined) => {
  const t = v === undefined ? '' : String(v)
  return /[",\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t
}
export function toCsv(head: string[], rows: (string | number | undefined)[][]) {
  return [head, ...rows].map(r => r.map(cell).join(',')).join('\n')
}

/** Student rows for export. Name, CGPA, email and phone stay hidden until shortlisted. */
export function candidateRows(s: State, list: Candidate[]) {
  const head = ['Student', 'Roll number', 'College', 'Branch', 'Job', 'Stage', 'Test score', 'CGPA', 'Email', 'Phone', 'Offer (LPA)']
  const rows = list.map(c => {
    const open = E.piiVisible(c)
    return [open ? c.name : E.maskName(c), c.roll, E.collegeOf(s, c.collegeId)?.short ?? '', c.branch, E.roleOf(s, c)?.title ?? '', E.STAGE_META[c.stage].label, c.test?.score, open ? c.cgpa : 'Hidden until shortlisted', open ? c.email : '', open ? c.phone : '', c.offer?.ctcLpa]
  })
  return toCsv(head, rows)
}
