// 3.0 job matching: one score per student per job, with a plain reason.
import type { Candidate, PoolStudent, Role, State, Stage } from './types'
import { byId } from './engine'

export type Matchable = Pick<Candidate, 'cgpa' | 'backlogs' | 'branch' | 'batch' | 'aes' | 'skills'> & { test?: { score: number } }
export interface Match { score: number; fits: boolean; reason: string; gaps: string[] }

const SKILL_WORDS: [RegExp, string[]][] = [
  [/ai|data|ml/i, ['Python', 'PyTorch', 'MLOps', 'SQL', 'PostgreSQL', 'Kafka']],
  [/software|sde|engineer|developer|cloud|support|qa/i, ['Java', 'Spring Boot', 'SQL', 'React', 'Node.js', 'TypeScript', 'Go', 'Kubernetes', 'AWS', 'C++', 'DSA', 'Python', 'Kafka', 'Redis', 'Linux']],
]
export function roleSkills(role: Role): string[] {
  for (const [re, list] of SKILL_WORDS) if (re.test(role.title)) return list
  return []
}

export function barGaps(c: Matchable, role: Role): string[] {
  const g: string[] = []
  if (c.cgpa < role.bar.minCgpa) g.push(`CGPA ${c.cgpa.toFixed(2)} is below ${role.bar.minCgpa}`)
  if (c.backlogs > role.bar.maxBacklogs) g.push(`${c.backlogs} active backlog${c.backlogs > 1 ? 's' : ''}`)
  if (!role.bar.branches.includes(c.branch)) g.push(`${c.branch} is not an eligible branch`)
  if (c.batch !== role.bar.batch) g.push(`Batch ${c.batch} is not Batch ${role.bar.batch}`)
  if (c.aes < role.bar.minAes) g.push(`AES ${c.aes} is below ${role.bar.minAes}`)
  return g
}

export function matchScore(c: Matchable, role: Role): Match {
  const gaps = barGaps(c, role)
  const checks = 5
  const want = roleSkills(role)
  const hit = c.skills.filter(x => want.includes(x))
  const test = c.test?.score ?? c.aes
  const raw = 40 * (checks - gaps.length) / checks + 30 * c.aes / 100 + 20 * test / 100 + 10 * Math.min(1, hit.length / 2)
  const score = Math.max(0, Math.min(100, Math.round(raw)))
  const parts: string[] = []
  if (hit.length) parts.push(`Strong ${hit.slice(0, 2).join(' and ')}`)
  parts.push(`AES ${c.aes}`)
  if (c.test) parts.push(`test ${c.test.score}%`)
  parts.push(`CGPA ${c.cgpa.toFixed(1)}`)
  return { score, fits: gaps.length === 0, reason: gaps.length ? gaps[0] : parts.join(', '), gaps }
}

export function rankForJob<T extends Matchable>(list: T[], role: Role, onlyFits: boolean): (T & { match: Match })[] {
  return list.map(x => ({ ...x, match: matchScore(x, role) }))
    .filter(x => !onlyFits || x.match.fits)
    .sort((a, b) => (Number(b.match.fits) - Number(a.match.fits)) || b.match.score - a.match.score)
}

/** Best match for a student across a set of roles (used for "All jobs"). */
export function bestMatch(c: Matchable, roles: Role[]): Match & { roleId?: string } {
  let best: (Match & { roleId?: string }) = { score: 0, fits: false, reason: 'No open job', gaps: ['No open job'] }
  for (const r of roles) {
    const m = matchScore(c, r)
    if (Number(m.fits) * 1000 + m.score > Number(best.fits) * 1000 + best.score) best = { ...m, roleId: r.id }
  }
  return best
}

export const openRoles = (s: State) => s.roles.filter(r => r.status === 'open')
export const activeRole = (s: State) => (s.activeRoleId === 'all' ? undefined : byId(s.roles, s.activeRoleId))

const SHORT: Stage[] = ['shortlisted', 'slot_booked']
const INTERVIEW: Stage[] = ['interviewing', 'waitlisted', 'offer_ready']
const OFFERED: Stage[] = ['offer_sent', 'accepted', 'placed']

/** Drive candidates at a college for the role (or all open roles), each with its match. */
export function collegeCandidates(s: State, collegeId: string, roleId: string | 'all') {
  const roles = roleId === 'all' ? openRoles(s) : s.roles.filter(r => r.id === roleId)
  const ids = new Set(roles.map(r => r.id))
  return s.candidates
    .filter(c => c.collegeId === collegeId && ids.has(byId(s.drives, c.driveId)?.roleId ?? ''))
    .map(c => ({ ...c, match: matchScore(c, byId(s.roles, byId(s.drives, c.driveId)!.roleId)!) }))
}

/** Verified pool students at a college who have not applied yet, matched to the role. */
export function collegePool(s: State, collegeId: string, roleId: string | 'all') {
  const roles = roleId === 'all' ? openRoles(s) : s.roles.filter(r => r.id === roleId)
  return (s.pool ?? []).filter(p => p.collegeId === collegeId).map(p => ({ ...p, match: bestMatch(p, roles) }))
}

export function collegeStats(s: State, collegeId: string, roleId: string | 'all') {
  const cands = collegeCandidates(s, collegeId, roleId)
  const pool = collegePool(s, collegeId, roleId)
  const all = [...cands.map(c => c.match), ...pool.map(p => p.match)]
  const inS = (st: Stage[]) => cands.filter(c => st.includes(c.stage)).length
  return {
    eligible: all.filter(m => m.fits).length,
    best: all.filter(m => m.fits && m.score >= 80).length,
    applied: cands.length,
    shortlisted: inS(SHORT),
    interview: inS(INTERVIEW),
    offered: inS(OFFERED),
    joined: inS(['joined']),
  }
}
