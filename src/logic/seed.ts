// Dummy demo data for R Systems International (demo tenant), Dec 2026 season.
// Every person, email and phone number here is made up.
import type { Candidate, College, Drive, Member, Role, Requisition, RuleConfig, Slot, Star, State, Stage, Integration, Scorecard, HistoryEvent, TestResult } from './types'
import { addDays, addHours } from './time'
import { makePool } from './pool'

export const NOW = '2026-12-11T17:30:00+05:30'
const D = (day: number, hh = 10, mm = 0) => `2026-12-${String(day).padStart(2, '0')}T${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:00+05:30`
const N = (month: number, day: number, hh = 10) => `2026-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}T${String(hh).padStart(2, '0')}:00:00+05:30`

const members: Member[] = [
  { id: 'm-abhishek', name: 'Abhishek Kumar', title: 'VP Talent', email: 'abhishek.hr@rsystems-demo.com', role: 'lead_hr', status: 'active', sso: true },
  { id: 'm-sneha', name: 'Sneha Kapoor', title: 'Campus Recruiter', email: 'sneha.k@rsystems-demo.com', role: 'co_recruiter', status: 'active', sso: true },
  { id: 'm-karan', name: 'Karan Bedi', title: 'Director, Engineering', email: 'karan.b@rsystems-demo.com', role: 'hiring_manager', status: 'active', sso: true },
  { id: 'm-ananya', name: 'Ananya Roy', title: 'Principal Architect', email: 'ananya.tech@rsystems-demo.com', role: 'panelist', status: 'active', sso: true },
  { id: 'm-rahul', name: 'Rahul Menon', title: 'Engineering Manager', email: 'rahul.m@rsystems-demo.com', role: 'panelist', status: 'active', sso: true },
  { id: 'm-farah', name: 'Farah Siddiqui', title: 'Senior Data Scientist', email: 'farah.s@rsystems-demo.com', role: 'panelist', status: 'active', sso: false },
]

const mix = (cse: number, it: number, ece: number, aiml: number) => ({ CSE: cse, IT: it, ECE: ece, 'AI-ML': aiml, ME: +(1 - cse - it - ece - aiml).toFixed(2) })

const colleges: College[] = [
  { id: 'c-mnnit', name: 'MNNIT Allahabad', short: 'MNNIT', city: 'Prayagraj', state: 'UP', partner: true, tpo: { name: 'Dr. Alok Srivastava', email: 'tpo@mnnit-demo.ac.in' }, verifiedProfiles: 420, branchMix: mix(0.38, 0.18, 0.2, 0.06), cgpaAbove: { '7': 0.84, '7.5': 0.66, '8': 0.47, '8.5': 0.29 }, aesDist: { a60: 0.88, a72: 0.64, a80: 0.41, a90: 0.12 }, mockTrend: [71, 72, 74, 75, 77, 78], avatarTone: 'emerald' },
  { id: 'c-aivi', name: 'AIVI Institute of Technology', short: 'AIVI IT', city: 'Gorakhpur', state: 'UP', partner: true, tpo: { name: 'Prof. Neelam Tripathi', email: 'tpo@aiviit-demo.ac.in' }, verifiedProfiles: 380, branchMix: mix(0.35, 0.2, 0.2, 0.08), cgpaAbove: { '7': 0.78, '7.5': 0.58, '8': 0.4, '8.5': 0.22 }, aesDist: { a60: 0.84, a72: 0.58, a80: 0.35, a90: 0.09 }, mockTrend: [66, 68, 69, 72, 74, 76], avatarTone: 'violet' },
  { id: 'c-bit', name: 'BIT Mesra', short: 'BIT Mesra', city: 'Ranchi', state: 'JH', partner: true, tpo: { name: 'Dr. Ranjan Prasad', email: 'tpo@bitmesra-demo.ac.in' }, verifiedProfiles: 510, branchMix: mix(0.34, 0.16, 0.22, 0.1), cgpaAbove: { '7': 0.82, '7.5': 0.63, '8': 0.46, '8.5': 0.27 }, aesDist: { a60: 0.86, a72: 0.61, a80: 0.38, a90: 0.11 }, mockTrend: [73, 73, 74, 74, 75, 75], avatarTone: 'sky' },
  { id: 'c-iiitl', name: 'IIIT Lucknow', short: 'IIIT Lucknow', city: 'Lucknow', state: 'UP', partner: true, tpo: { name: 'Dr. Meenakshi Rawat', email: 'tpo@iiitl-demo.ac.in' }, verifiedProfiles: 290, branchMix: mix(0.5, 0.3, 0.0, 0.2), cgpaAbove: { '7': 0.86, '7.5': 0.7, '8': 0.52, '8.5': 0.33 }, aesDist: { a60: 0.9, a72: 0.68, a80: 0.45, a90: 0.15 }, mockTrend: [74, 76, 77, 79, 80, 82], avatarTone: 'amber' },
  { id: 'c-kiet', name: 'KIET Group of Institutions', short: 'KIET', city: 'Ghaziabad', state: 'UP', partner: true, tpo: { name: 'Mr. Deepak Arora', email: 'tpo@kiet-demo.ac.in' }, verifiedProfiles: 460, branchMix: mix(0.36, 0.2, 0.18, 0.12), cgpaAbove: { '7': 0.74, '7.5': 0.52, '8': 0.33, '8.5': 0.17 }, aesDist: { a60: 0.8, a72: 0.5, a80: 0.28, a90: 0.06 }, mockTrend: [62, 64, 67, 69, 72, 74], avatarTone: 'rose' },
  { id: 'c-jss', name: 'JSS Academy of Technical Education', short: 'JSS Noida', city: 'Noida', state: 'UP', partner: true, tpo: { name: 'Dr. Kavita Sharma', email: 'tpo@jssnoida-demo.ac.in' }, verifiedProfiles: 350, branchMix: mix(0.33, 0.2, 0.22, 0.08), cgpaAbove: { '7': 0.76, '7.5': 0.55, '8': 0.36, '8.5': 0.19 }, aesDist: { a60: 0.82, a72: 0.54, a80: 0.31, a90: 0.07 }, mockTrend: [69, 70, 70, 71, 71, 72], avatarTone: 'teal' },
  { id: 'c-hbtu', name: 'HBTU Kanpur', short: 'HBTU', city: 'Kanpur', state: 'UP', partner: false, tpo: { name: 'Dr. R. K. Tiwari', email: 'tpo@hbtu-demo.ac.in' }, verifiedProfiles: 0, branchMix: mix(0.3, 0.15, 0.2, 0.05), cgpaAbove: { '7': 0.75, '7.5': 0.55, '8': 0.35, '8.5': 0.18 }, aesDist: { a60: 0, a72: 0, a80: 0, a90: 0 }, mockTrend: [0, 0, 0, 0, 0, 0], avatarTone: 'slate' },
]

const roles: Role[] = [
  { id: 'role-sde1', reqId: 'REQ-2026-0412', title: 'Software Development Engineer (SDE-1)', team: 'Platform Engineering', location: 'Noida / Pune', headcount: 8, ctcMin: 10.5, ctcMax: 14, bar: { minCgpa: 7.5, maxBacklogs: 0, minAes: 72, branches: ['CSE', 'IT', 'ECE'], batch: 2026 }, testCutoff: 75, rounds: ['AIVI benchmark', 'Async STAR', 'Technical panel', 'Hiring manager'], hiringManagerId: 'm-karan', status: 'open', createdFrom: 'HRMS requisition', careersBlurb: 'Build cloud platforms used by global ISVs. You will ship production code from week three, pair with senior architects and rotate across two product teams in your first year.', challenge: { name: 'R Systems Code Sprint 2026', participants: 1240, topScore: 97 } },
  { id: 'role-ai', reqId: 'REQ-2026-0418', title: 'Applied AI & Data Engineer', team: 'AI Center of Excellence', location: 'Noida', headcount: 4, ctcMin: 12, ctcMax: 16, bar: { minCgpa: 8, maxBacklogs: 0, minAes: 78, branches: ['CSE', 'AI-ML', 'IT'], batch: 2026 }, testCutoff: 78, rounds: ['AIVI benchmark', 'Async STAR', 'ML case panel', 'Hiring manager'], hiringManagerId: 'm-karan', status: 'open', createdFrom: 'HRMS requisition', careersBlurb: 'Design data pipelines and ship LLM features for enterprise clients. Work with the AI CoE on retrieval, evaluation and MLOps.', challenge: { name: 'GenAI Build Weekend', participants: 410, topScore: 94 } },
  { id: 'role-se25', reqId: 'REQ-2025-0207', title: 'Software Engineer (Batch 2025)', team: 'Platform Engineering', location: 'Noida', headcount: 6, ctcMin: 10, ctcMax: 12, bar: { minCgpa: 7.5, maxBacklogs: 0, minAes: 70, branches: ['CSE', 'IT', 'ECE'], batch: 2025 }, testCutoff: 72, rounds: ['Coding test', 'Technical panel', 'HR'], hiringManagerId: 'm-karan', status: 'closed', closedAt: '2025-03-02T18:00:00+05:30', createdFrom: 'Manual', careersBlurb: 'Last season’s graduate engineer role.' },
]

const requisitions: Requisition[] = [
  { id: 'REQ-2026-0412', title: 'Software Development Engineer (SDE-1)', team: 'Platform Engineering', headcount: 8, approvedAt: N(11, 14), approvedBy: 'Karan Bedi', system: 'Workday', status: 'role_created', roleId: 'role-sde1', budgetLpa: 112 },
  { id: 'REQ-2026-0418', title: 'Applied AI & Data Engineer', team: 'AI Center of Excellence', headcount: 4, approvedAt: N(11, 18), approvedBy: 'Karan Bedi', system: 'Workday', status: 'role_created', roleId: 'role-ai', budgetLpa: 64 },
  { id: 'REQ-2026-0457', title: 'Cloud Support Engineer', team: 'Managed Services', headcount: 10, approvedAt: D(9, 16), approvedBy: 'Priyanka Sethi', system: 'Workday', status: 'approved', budgetLpa: 75 },
  { id: 'REQ-2026-0461', title: 'QA Automation Engineer', team: 'Quality Engineering', headcount: 5, approvedAt: D(10, 11), approvedBy: 'Karan Bedi', system: 'Workday', status: 'approved', budgetLpa: 42 },
]

const STARS: Star[] = [
  { topic: 'Latency', situation: 'A payment and telemetry pipeline hit p99 latency spikes during peak placement traffic.', task: 'Re-architect query batching, connection pooling and Redis caching without downtime.', action: 'Added composite indexes, edge caching with stale-while-revalidate and k6 load tests in CI.', result: 'Cut p99 from 440 ms to 62 ms and held 1,200 concurrent users.', wpm: 138, fillerPct: 1.4, clarity: 'High', durationSec: 118 },
  { topic: 'Team conflict', situation: 'Two teammates in a hackathon disagreed on React vs Flutter with 20 hours left.', task: 'Get the team to one stack without losing a night.', action: 'Ran a 30-minute spike on both, scored them on demo risk and wrote the decision down.', result: 'Shipped in Flutter, placed 2nd of 140 teams, and both teammates kept working together.', wpm: 152, fillerPct: 3.8, clarity: 'Medium', durationSec: 96 },
  { topic: 'Ownership', situation: 'Our college fest app crashed on launch day with 6,000 sign-ups.', task: 'Bring it back before the evening events.', action: 'Found an N+1 query, moved images to a CDN and added a queue for ticket writes.', result: 'Back up in 50 minutes; zero failed ticket scans that evening.', wpm: 129, fillerPct: 2.1, clarity: 'High', durationSec: 104 },
  { topic: 'Learning fast', situation: 'My internship team moved to Kubernetes and I had never used it.', task: 'Own the staging cluster within two weeks.', action: 'Built a home lab, wrote runbooks and shadowed the SRE on two incidents.', result: 'Took over staging in 11 days and cut deploy time from 25 to 8 minutes.', wpm: 141, fillerPct: 2.6, clarity: 'High', durationSec: 112 },
  { topic: 'Data quality', situation: 'A research dataset of 2 lakh crop images had 9% wrong labels.', task: 'Fix labels before the model review in a week.', action: 'Used confident learning to flag suspects, then a small team relabelled only those.', result: 'Model F1 rose from 0.81 to 0.88 and the paper was accepted at a workshop.', wpm: 133, fillerPct: 1.9, clarity: 'High', durationSec: 121 },
  { topic: 'Customer focus', situation: 'An NGO client found our donation form confusing on low-end phones.', task: 'Raise completion without a redesign budget.', action: 'Watched five users, cut fields from 14 to 6 and added UPI deep links.', result: 'Completion went from 38% to 71% in a month.', wpm: 147, fillerPct: 4.6, clarity: 'Medium', durationSec: 88 },
  { topic: 'Failure', situation: 'I pushed a migration that locked a shared lab database for an hour.', task: 'Restore service and stop it happening again.', action: 'Rolled back, wrote a post-mortem and added a dry-run check to our scripts.', result: 'No lockups in the next semester; the check is now in the lab template.', wpm: 124, fillerPct: 2.9, clarity: 'High', durationSec: 109 },
  { topic: 'Initiative', situation: 'Juniors in my branch had no structured DSA practice.', task: 'Start something that would outlast me.', action: 'Set up weekly contests on our judge and trained four seniors to run them.', result: '180 regular participants; three juniors cleared ICPC regionals.', wpm: 158, fillerPct: 5.2, clarity: 'Medium', durationSec: 92 },
  { topic: 'Ambiguity', situation: 'My final-year project brief was just “use AI for traffic”.', task: 'Turn it into something testable in one semester.', action: 'Interviewed two traffic constables, picked red-light violation counting and built a YOLO baseline.', result: '93% precision on city CCTV clips; adopted for a municipal pilot.', wpm: 136, fillerPct: 1.6, clarity: 'High', durationSec: 115 },
  { topic: 'Scale', situation: 'A Discord bot I wrote for my college grew from 300 to 9,000 users.', task: 'Keep it free and fast on a student budget.', action: 'Moved to serverless, cached hot commands and sharded by guild.', result: 'Hosting fell to ₹400 a month with 99.9% uptime over six months.', wpm: 144, fillerPct: 3.1, clarity: 'High', durationSec: 101 },
  { topic: 'Communication', situation: 'Our ECE project needed a firmware change the CS team did not understand.', task: 'Explain the timing issue so both teams agreed on a fix.', action: 'Drew a timing diagram, ran a 15-minute walkthrough and wrote a one-page spec.', result: 'Fix merged in two days; the spec became the team template.', wpm: 120, fillerPct: 2.2, clarity: 'High', durationSec: 98 },
  { topic: 'Prioritisation', situation: 'I had an internship deadline, end-sems and a club event in the same week.', task: 'Deliver all three without dropping quality.', action: 'Listed must-haves, delegated event logistics and timeboxed study blocks.', result: 'Shipped the internship feature, scored 8.9 SGPA, and the event ran on time.', wpm: 149, fillerPct: 4.1, clarity: 'Medium', durationSec: 90 },
]

const SKILLS = [['Java', 'Spring Boot', 'SQL'], ['React', 'Node.js', 'TypeScript'], ['Python', 'Django', 'PostgreSQL'], ['Go', 'Kubernetes', 'AWS'], ['C++', 'DSA', 'Linux'], ['Python', 'PyTorch', 'MLOps'], ['Embedded C', 'RTOS', 'Python'], ['Java', 'Kafka', 'Redis']]

interface CandSpec {
  id: string; name: string; roll: string; branch: string; collegeId: string; driveId: string; cgpa: number; backlogs?: number; aes: number
  stage: Stage; at: string; batch?: number; star: number; skills?: number; test?: [number, TestResult['vendor']]
  phone: string; slot?: string; cards?: [string, number, number, number, Scorecard['verdict'], string][]; offer?: number
  otherOffers?: number; trend?: number[]; track?: string; r6?: number; r12?: number; note?: string
}

const PATH: Stage[] = ['applied', 'eligible', 'assessed', 'shortlisted', 'slot_booked', 'interviewing', 'offer_ready', 'offer_sent', 'accepted', 'placed', 'joined']

function history(spec: CandSpec): HistoryEvent[] {
  const end = spec.stage
  let path: Stage[]
  if (end === 'ineligible') path = ['applied', 'ineligible']
  else if (end === 'rejected') path = ['applied', 'eligible', 'assessed', 'rejected']
  else if (end === 'waitlisted') path = ['applied', 'eligible', 'assessed', 'shortlisted', 'slot_booked', 'interviewing', 'waitlisted']
  else if (end === 'reneged') path = PATH.slice(0, PATH.indexOf('placed') + 1).concat('reneged')
  else path = PATH.slice(0, PATH.indexOf(end) + 1)
  const n = path.length
  const by: Partial<Record<Stage, string>> = {
    applied: 'Student', eligible: 'Registrar check', ineligible: 'Registrar check', assessed: spec.test?.[1] ?? 'AIVI Benchmark',
    shortlisted: 'Rule 1 · Auto-shortlist', slot_booked: 'Student', interviewing: 'Calendar', offer_ready: 'Rule 2 · Auto-advance',
    offer_sent: 'Abhishek Kumar', accepted: spec.name, placed: 'TPO', joined: 'Workday', waitlisted: 'Rule 2 · Auto-advance', rejected: 'Rule 1 · Auto-shortlist', reneged: 'Workday',
  }
  const notes: Partial<Record<Stage, string>> = {
    applied: 'Applied in one tap from the CampusOS app', eligible: 'CGPA, backlogs, branch and batch verified with the registrar', ineligible: spec.note ?? 'Below the hiring bar',
    assessed: spec.test ? `${spec.test[1]} score ${spec.test[0]}% received by webhook` : 'Score received', shortlisted: spec.note ?? 'Test and AES above the bar. Booking link sent on WhatsApp and email',
    slot_booked: 'Booked an interview slot. Calendar invite and video link sent', interviewing: 'Interview held', offer_ready: 'All panelists scored, average 4+',
    offer_sent: 'Offer approved in Slack and sent for Aadhaar eSign', accepted: 'E-signed with Aadhaar eSign', placed: 'Verified and locked by placement cell', joined: 'Day 1 confirmed by HRMS',
    waitlisted: 'Average below 4. Added to backfill waitlist', rejected: spec.note ?? 'Below the test cutoff', reneged: 'No-show on Day 1',
  }
  return path.map((st, i) => ({ at: addHours(spec.at, -(n - 1 - i) * 30), stage: st, by: by[st] ?? 'System', note: notes[st] ?? '' }))
}

function cand(spec: CandSpec): Candidate {
  const col = spec.collegeId.replace('c-', '')
  const first = spec.name.split(' ')[0].toLowerCase(), last = spec.name.split(' ').slice(-1)[0].toLowerCase()
  const s = STARS[spec.star % STARS.length]
  const p = spec.aes
  const c: Candidate = {
    id: spec.id, name: spec.name, roll: spec.roll, branch: spec.branch, batch: spec.batch ?? 2026, collegeId: spec.collegeId, driveId: spec.driveId,
    cgpa: spec.cgpa, backlogs: spec.backlogs ?? 0, aes: spec.aes,
    pillars: { technical: Math.min(99, p + 3 - (spec.star % 5)), communication: Math.min(99, p - 4 + (spec.star % 7)), problemSolving: Math.min(99, p + 1 - (spec.star % 3)), behavioural: Math.min(99, p - 2 + (spec.star % 4)) },
    email: `${first}.${last}@${col}-demo.ac.in`, phone: spec.phone, skills: SKILLS[(spec.skills ?? spec.star) % SKILLS.length],
    stage: spec.stage, stageAt: spec.at, history: history(spec), scorecards: [],
    star: s, otherOffers: spec.otherOffers ?? 0,
    mockTrend: spec.trend ?? [spec.aes - 11, spec.aes - 8, spec.aes - 6, spec.aes - 3, spec.aes - 1, spec.aes].map(x => Math.max(40, x)),
    practiceTrack: spec.track,
  }
  if (spec.test) c.test = { vendor: spec.test[1], score: spec.test[0], sections: { dsa: Math.min(100, spec.test[0] + 4), sql: Math.max(0, spec.test[0] - 7), aptitude: Math.min(100, spec.test[0] + 2) }, proctorFlags: spec.test[0] > 90 ? 0 : spec.star % 2, at: addHours(spec.at, -60) }
  if (spec.slot) c.slotId = spec.slot
  if (spec.cards) c.scorecards = spec.cards.map(([pid, t, co, ps, v, notes]) => ({ panelistId: pid, round: 'Technical panel', technical: t, communication: co, problemSolving: ps, verdict: v, notes, at: addHours(spec.at, -2) }))
  if (['interviewing', 'waitlisted', 'offer_ready', 'offer_sent', 'accepted', 'placed', 'joined', 'reneged'].includes(spec.stage)) c.asyncStar = { submittedAt: addHours(spec.at, -80), score: Math.min(5, +(3.4 + (spec.aes - 70) / 20).toFixed(1)) }
  if (spec.offer) {
    c.offer = { ctcLpa: spec.offer, variableLpa: +(spec.offer * 0.1).toFixed(2), baseLpa: +(spec.offer * 0.9).toFixed(2), joiningBonus: 50000, joiningDate: c.batch === 2025 ? '2025-07-14T09:30:00+05:30' : '2027-01-04T09:30:00+05:30', expiresAt: addDays(spec.at, 6), sentAt: addHours(spec.at, -2), approvedBy: 'm-abhishek', approvalChannel: 'Slack', esign: { status: spec.stage === 'offer_sent' ? 'pending' : 'signed', at: spec.stage === 'offer_sent' ? undefined : spec.at, method: 'Aadhaar eSign' } }
  }
  if (spec.r6) c.rating6 = spec.r6
  if (spec.r12) c.rating12 = spec.r12
  return c
}

const A = 'm-ananya', R = 'm-rahul', F = 'm-farah', K = 'm-karan'

const candidates: Candidate[] = [
  // MNNIT · SDE-1
  cand({ id: 'cd-aarav', name: 'Aarav Sharma', roll: '20224018', branch: 'CSE', collegeId: 'c-mnnit', driveId: 'drv-mnnit-sde1', cgpa: 9.14, aes: 92, stage: 'placed', at: D(4, 12), star: 0, test: [94, 'AIVI Benchmark'], phone: '+91 98765 43210', slot: 'sl-m1', cards: [[A, 5, 5, 5, 'strong_hire', 'Outstanding distributed systems depth and clean live coding.'], [R, 5, 4, 5, 'strong_hire', 'Clear trade-off thinking.']], offer: 13.5, track: 'Backend Systems' }),
  cand({ id: 'cd-ananya', name: 'Ananya Verma', roll: '20224042', branch: 'CSE', collegeId: 'c-mnnit', driveId: 'drv-mnnit-sde1', cgpa: 8.86, aes: 87, stage: 'interviewing', at: D(11, 14, 30), star: 3, test: [89, 'HackerRank'], phone: '+91 98112 33445', slot: 'sl-m2', cards: [[R, 4, 5, 4, 'hire', 'Strong on Kubernetes basics, good ownership stories.']], track: 'Cloud & DevOps' }),
  cand({ id: 'cd-rohan', name: 'Rohan Kulkarni', roll: '20225011', branch: 'IT', collegeId: 'c-mnnit', driveId: 'drv-mnnit-sde1', cgpa: 8.42, aes: 83, stage: 'shortlisted', at: D(10, 9), star: 2, test: [84, 'HackerRank'], phone: '+91 97654 11223' }),
  cand({ id: 'cd-priya', name: 'Priya Nair', roll: '20223089', branch: 'ECE', collegeId: 'c-mnnit', driveId: 'drv-mnnit-sde1', cgpa: 8.05, aes: 79, stage: 'shortlisted', at: D(11, 9), star: 10, test: [76, 'HackerRank'], phone: '+91 99001 22870', note: 'Test 76% ≥ 75% cutoff and AES 79 ≥ 72. Booking link sent on WhatsApp and email' }),
  cand({ id: 'cd-kabir', name: 'Kabir Mehta', roll: '20224103', branch: 'CSE', collegeId: 'c-mnnit', driveId: 'drv-mnnit-sde1', cgpa: 7.92, aes: 75, stage: 'eligible', at: D(9, 11), star: 7, phone: '+91 98300 45128', track: 'DSA Foundations' }),
  cand({ id: 'cd-ishita', name: 'Ishita Banerjee', roll: '20224077', branch: 'CSE', collegeId: 'c-mnnit', driveId: 'drv-mnnit-sde1', cgpa: 8.71, aes: 88, stage: 'offer_ready', at: D(10, 18), star: 8, test: [91, 'AIVI Benchmark'], phone: '+91 98730 66412', slot: 'sl-m3', cards: [[A, 5, 4, 5, 'strong_hire', 'Turned a vague brief into a testable system. Great instincts.'], [R, 4, 4, 5, 'hire', 'Solid problem solving, slightly slow on SQL.']] }),
  cand({ id: 'cd-sahil', name: 'Sahil Khanna', roll: '20225034', branch: 'IT', collegeId: 'c-mnnit', driveId: 'drv-mnnit-sde1', cgpa: 8.2, aes: 84, stage: 'offer_sent', at: D(7, 15), star: 9, test: [86, 'HackerRank'], phone: '+91 98111 70456', slot: 'sl-m0', cards: [[A, 4, 4, 4, 'hire', 'Good scaling story.'], [R, 5, 4, 4, 'hire', 'Clean code.']], offer: 12.2, otherOffers: 1 }),
  cand({ id: 'cd-tanvi', name: 'Tanvi Joshi', roll: '20223012', branch: 'ECE', collegeId: 'c-mnnit', driveId: 'drv-mnnit-sde1', cgpa: 7.9, aes: 80, stage: 'waitlisted', at: D(9, 19), star: 6, test: [79, 'HackerRank'], phone: '+91 97170 88321', slot: 'sl-m4', cards: [[A, 4, 3, 4, 'waitlist', 'Honest about mistakes, needs depth on databases.'], [R, 3, 4, 3, 'waitlist', 'Average on DSA.']] }),
  cand({ id: 'cd-neha', name: 'Neha Pillai', roll: '20224110', branch: 'CSE', collegeId: 'c-mnnit', driveId: 'drv-mnnit-sde1', cgpa: 7.8, aes: 70, stage: 'rejected', at: D(8, 12), star: 5, test: [58, 'HackerRank'], phone: '+91 96500 12093', note: 'Test 58% is below the 75% cutoff' }),
  cand({ id: 'cd-vikram', name: 'Vikram Yadav', roll: '20225066', branch: 'IT', collegeId: 'c-mnnit', driveId: 'drv-mnnit-sde1', cgpa: 7.1, aes: 77, stage: 'ineligible', at: D(8, 10), star: 4, phone: '+91 95600 34871', note: 'CGPA 7.10 is below 7.5' }),
  cand({ id: 'cd-arjun', name: 'Arjun Mishra', roll: '20224091', branch: 'CSE', collegeId: 'c-mnnit', driveId: 'drv-mnnit-sde1', cgpa: 8.3, aes: 85, stage: 'assessed', at: D(11, 16), star: 1, test: [81, 'AIVI Proctored'], phone: '+91 98990 31244' }),
  cand({ id: 'cd-meghna', name: 'Meghna Rao', roll: '20223055', branch: 'ECE', collegeId: 'c-mnnit', driveId: 'drv-mnnit-sde1', cgpa: 8.0, aes: 74, stage: 'applied', at: D(11, 17), star: 11, phone: '+91 97110 56328' }),
  // AIVI IT · SDE-1
  cand({ id: 'cd-nikita', name: 'Nikita Sonawane', roll: '20236012', branch: 'ECE', collegeId: 'c-aivi', driveId: 'drv-aivi-sde1', cgpa: 8.4, aes: 86, stage: 'accepted', at: D(10, 13), star: 3, test: [87, 'AIVI Benchmark'], phone: '+91 90040 77812', slot: 'sl-a0', cards: [[A, 4, 5, 4, 'hire', 'Clear communicator.'], [R, 4, 4, 5, 'hire', 'Good debugging.']], offer: 12 }),
  cand({ id: 'cd-aditya', name: 'Aditya Tiwari', roll: '20236031', branch: 'CSE', collegeId: 'c-aivi', driveId: 'drv-aivi-sde1', cgpa: 8.9, aes: 90, stage: 'placed', at: D(10, 17), star: 9, test: [92, 'AIVI Benchmark'], phone: '+91 90050 13377', slot: 'sl-a1', cards: [[A, 5, 4, 5, 'strong_hire', 'Best system design answer this season.'], [R, 5, 5, 4, 'strong_hire', 'Hire.']], offer: 13.6 }),
  cand({ id: 'cd-pooja', name: 'Pooja Gupta', roll: '20236044', branch: 'CSE', collegeId: 'c-aivi', driveId: 'drv-aivi-sde1', cgpa: 8.5, aes: 84, stage: 'offer_sent', at: D(10, 11), star: 5, test: [85, 'AIVI Benchmark'], phone: '+91 90060 88411', slot: 'sl-a2', cards: [[A, 4, 4, 4, 'hire', 'Good product sense.'], [R, 4, 5, 4, 'hire', 'Strong fundamentals.']], offer: 12.1, otherOffers: 3 }),
  cand({ id: 'cd-harsh', name: 'Harsh Vardhan', roll: '20236058', branch: 'IT', collegeId: 'c-aivi', driveId: 'drv-aivi-sde1', cgpa: 8.1, aes: 81, stage: 'interviewing', at: D(11, 12), star: 2, test: [83, 'AIVI Benchmark'], phone: '+91 90070 21958', slot: 'sl-a3', cards: [[A, 5, 4, 4, 'hire', 'Calm under pressure.'], [R, 5, 4, 5, 'strong_hire', 'Fixed the bug I planted in 4 minutes.']] }),
  cand({ id: 'cd-sanya', name: 'Sanya Malhotra', roll: '20236067', branch: 'CSE', collegeId: 'c-aivi', driveId: 'drv-aivi-sde1', cgpa: 7.95, aes: 78, stage: 'slot_booked', at: D(11, 10), star: 11, test: [80, 'AIVI Benchmark'], phone: '+91 90080 64410', slot: 'sl-a4' }),
  cand({ id: 'cd-kunal', name: 'Kunal Saxena', roll: '20236071', branch: 'ECE', collegeId: 'c-aivi', driveId: 'drv-aivi-sde1', cgpa: 7.7, aes: 73, stage: 'assessed', at: D(11, 15), star: 6, test: [71, 'AIVI Benchmark'], phone: '+91 90090 35521' }),
  cand({ id: 'cd-riya', name: 'Riya Dubey', roll: '20236083', branch: 'CSE', collegeId: 'c-aivi', driveId: 'drv-aivi-sde1', cgpa: 8.6, aes: 82, stage: 'eligible', at: D(11, 11), star: 4, phone: '+91 90100 47736', track: 'Backend Systems' }),
  cand({ id: 'cd-mohit', name: 'Mohit Chauhan', roll: '20236095', branch: 'IT', collegeId: 'c-aivi', driveId: 'drv-aivi-sde1', cgpa: 7.6, aes: 76, stage: 'applied', at: D(11, 17, 10), star: 7, phone: '+91 90110 58842' }),
  // IIIT Lucknow · Applied AI
  cand({ id: 'cd-zoya', name: 'Zoya Khan', roll: 'LCI2022041', branch: 'AI-ML', collegeId: 'c-iiitl', driveId: 'drv-iiitl-ai', cgpa: 8.8, aes: 89, stage: 'slot_booked', at: D(11, 13), star: 4, test: [89, 'AIVI Benchmark'], phone: '+91 91200 33417', slot: 'sl-i1', track: 'Applied ML' }),
  cand({ id: 'cd-pranav', name: 'Pranav Iyer', roll: 'LCS2022018', branch: 'CSE', collegeId: 'c-iiitl', driveId: 'drv-iiitl-ai', cgpa: 8.3, aes: 84, stage: 'shortlisted', at: D(11, 9), star: 8, test: [82, 'AIVI Benchmark'], phone: '+91 91210 47729' }),
  cand({ id: 'cd-divya', name: 'Divya Menon', roll: 'LCI2022056', branch: 'AI-ML', collegeId: 'c-iiitl', driveId: 'drv-iiitl-ai', cgpa: 8.1, aes: 80, stage: 'eligible', at: D(10, 15), star: 0, phone: '+91 91220 58810', track: 'Applied ML' }),
  cand({ id: 'cd-siddharth', name: 'Siddharth Rao', roll: 'LIT2022033', branch: 'IT', collegeId: 'c-iiitl', driveId: 'drv-iiitl-ai', cgpa: 7.8, aes: 81, stage: 'ineligible', at: D(10, 15), star: 1, phone: '+91 91230 69943', note: 'CGPA 7.80 is below 8' }),
  cand({ id: 'cd-aman', name: 'Aman Thakur', roll: 'LCS2022027', branch: 'CSE', collegeId: 'c-iiitl', driveId: 'drv-iiitl-ai', cgpa: 8.45, aes: 86, stage: 'offer_ready', at: D(11, 11), star: 9, test: [88, 'AIVI Benchmark'], phone: '+91 91240 70051', slot: 'sl-i0', cards: [[F, 5, 4, 4, 'hire', 'Good intuition for evaluation metrics.'], [A, 4, 4, 5, 'hire', 'Solid data pipeline design.']] }),
  // Batch 2025 · past season (history import)
  cand({ id: 'cd-devansh', name: 'Devansh Gupta', roll: 'LCS2021012', branch: 'CSE', batch: 2025, collegeId: 'c-iiitl', driveId: 'drv-iiitl-se25', cgpa: 8.6, aes: 88, stage: 'joined', at: '2025-07-14T09:30:00+05:30', star: 2, test: [88, 'HackerRank'], phone: '+91 91300 11220', offer: 11, r6: 4.5, r12: 4.6 }),
  cand({ id: 'cd-meera', name: 'Meera Krishnan', roll: 'LIT2021044', branch: 'IT', batch: 2025, collegeId: 'c-iiitl', driveId: 'drv-iiitl-se25', cgpa: 8.2, aes: 84, stage: 'joined', at: '2025-07-14T09:30:00+05:30', star: 5, test: [85, 'HackerRank'], phone: '+91 91310 22331', offer: 11, r6: 4.2, r12: 4.4 }),
  cand({ id: 'cd-kartik', name: 'Kartik Bansal', roll: '20214033', branch: 'CSE', batch: 2025, collegeId: 'c-mnnit', driveId: 'drv-mnnit-se25', cgpa: 8.3, aes: 82, stage: 'joined', at: '2025-07-14T09:30:00+05:30', star: 6, test: [83, 'HackerRank'], phone: '+91 91320 33442', offer: 11.5, r6: 4.0, r12: 4.1 }),
  cand({ id: 'cd-ankita', name: 'Ankita Das', roll: '20214067', branch: 'ECE', batch: 2025, collegeId: 'c-mnnit', driveId: 'drv-mnnit-se25', cgpa: 8.9, aes: 91, stage: 'joined', at: '2025-07-14T09:30:00+05:30', star: 8, test: [93, 'HackerRank'], phone: '+91 91330 44553', offer: 12, r6: 4.6, r12: 4.7 }),
  cand({ id: 'cd-yash', name: 'Yash Agarwal', roll: '20226011', branch: 'IT', batch: 2025, collegeId: 'c-aivi', driveId: 'drv-aivi-se25', cgpa: 7.8, aes: 74, stage: 'joined', at: '2025-07-14T09:30:00+05:30', star: 11, test: [76, 'HackerRank'], phone: '+91 91340 55664', offer: 10.5, r6: 3.6, r12: 3.4 }),
  cand({ id: 'cd-simran', name: 'Simran Kaur', roll: '20226024', branch: 'CSE', batch: 2025, collegeId: 'c-aivi', driveId: 'drv-aivi-se25', cgpa: 8.1, aes: 79, stage: 'reneged', at: '2025-07-14T09:30:00+05:30', star: 7, test: [80, 'HackerRank'], phone: '+91 91350 66775', offer: 10.5, otherOffers: 2 }),
]

// Aarav and Aditya: placed; Aarav already in Workday, Aditya not pushed yet
const aarav = candidates.find(c => c.id === 'cd-aarav')!
aarav.hrms = { system: 'Workday', pushedAt: D(4, 14), preHireId: 'PH-24018', employeeId: 'RSI-26018', workEmail: 'aarav.sharma@rsystems-demo.com', kit: true, bgv: 'in_progress', digilocker: true, learningPct: 45, day1: 'scheduled' }
for (const id of ['cd-devansh', 'cd-meera', 'cd-kartik', 'cd-ankita', 'cd-yash']) {
  const c = candidates.find(x => x.id === id)!
  c.hrms = { system: 'Workday', pushedAt: '2025-03-10T10:00:00+05:30', preHireId: `PH-${c.roll.slice(-5)}`, employeeId: `RSI-25${c.roll.slice(-3)}`, workEmail: c.email.replace(/@.*/, '@rsystems-demo.com'), kit: true, bgv: 'clear', digilocker: true, learningPct: 100, day1: 'joined' }
}
const sahil = candidates.find(c => c.id === 'cd-sahil')!
sahil.offer!.expiresAt = D(12, 15) // within 48 h: rule 3 reminder fires
const pooja = candidates.find(c => c.id === 'cd-pooja')!
pooja.offer!.expiresAt = D(16, 18)

const slots: Slot[] = [
  { id: 'sl-m0', driveId: 'drv-mnnit-sde1', at: D(5, 11), round: 'Technical panel', panelIds: [A, R], link: 'meet.rsystems-demo.com/mnnit-p0' },
  { id: 'sl-m1', driveId: 'drv-mnnit-sde1', at: D(2, 11), round: 'Technical panel', panelIds: [A, R], link: 'meet.rsystems-demo.com/mnnit-p1', candidateId: 'cd-aarav' },
  { id: 'sl-m2', driveId: 'drv-mnnit-sde1', at: D(11, 14, 30), round: 'Technical panel', panelIds: [A, R], link: 'meet.rsystems-demo.com/mnnit-p2', candidateId: 'cd-ananya' },
  { id: 'sl-m3', driveId: 'drv-mnnit-sde1', at: D(9, 15), round: 'Technical panel', panelIds: [A, R], link: 'meet.rsystems-demo.com/mnnit-p3', candidateId: 'cd-ishita' },
  { id: 'sl-m4', driveId: 'drv-mnnit-sde1', at: D(9, 17), round: 'Technical panel', panelIds: [A, R], link: 'meet.rsystems-demo.com/mnnit-p4', candidateId: 'cd-tanvi' },
  { id: 'sl-m5', driveId: 'drv-mnnit-sde1', at: D(14, 10), round: 'Technical panel', panelIds: [A, R], link: 'meet.rsystems-demo.com/mnnit-p5' },
  { id: 'sl-m6', driveId: 'drv-mnnit-sde1', at: D(14, 11, 30), round: 'Technical panel', panelIds: [A, R], link: 'meet.rsystems-demo.com/mnnit-p6' },
  { id: 'sl-m7', driveId: 'drv-mnnit-sde1', at: D(15, 10), round: 'Technical panel', panelIds: [A, K], link: 'meet.rsystems-demo.com/mnnit-p7' },
  { id: 'sl-m8', driveId: 'drv-mnnit-sde1', at: D(15, 14), round: 'Technical panel', panelIds: [R, K], link: 'meet.rsystems-demo.com/mnnit-p8' },
  { id: 'sl-a0', driveId: 'drv-aivi-sde1', at: D(6, 11), round: 'Technical panel', panelIds: [A, R], link: 'meet.rsystems-demo.com/aivi-p0', candidateId: 'cd-nikita' },
  { id: 'sl-a1', driveId: 'drv-aivi-sde1', at: D(6, 14), round: 'Technical panel', panelIds: [A, R], link: 'meet.rsystems-demo.com/aivi-p1', candidateId: 'cd-aditya' },
  { id: 'sl-a2', driveId: 'drv-aivi-sde1', at: D(8, 11), round: 'Technical panel', panelIds: [A, R], link: 'meet.rsystems-demo.com/aivi-p2', candidateId: 'cd-pooja' },
  { id: 'sl-a3', driveId: 'drv-aivi-sde1', at: D(11, 11), round: 'Technical panel', panelIds: [A, R], link: 'meet.rsystems-demo.com/aivi-p3', candidateId: 'cd-harsh' },
  { id: 'sl-a4', driveId: 'drv-aivi-sde1', at: D(14, 15), round: 'Technical panel', panelIds: [A, R], link: 'meet.rsystems-demo.com/aivi-p4', candidateId: 'cd-sanya' },
  { id: 'sl-a5', driveId: 'drv-aivi-sde1', at: D(16, 10), round: 'Technical panel', panelIds: [A, R], link: 'meet.rsystems-demo.com/aivi-p5' },
  { id: 'sl-a6', driveId: 'drv-aivi-sde1', at: D(16, 12), round: 'Technical panel', panelIds: [R, K], link: 'meet.rsystems-demo.com/aivi-p6' },
  { id: 'sl-i0', driveId: 'drv-iiitl-ai', at: D(10, 15), round: 'ML case panel', panelIds: [F, A], link: 'meet.rsystems-demo.com/iiitl-p0', candidateId: 'cd-aman' },
  { id: 'sl-i1', driveId: 'drv-iiitl-ai', at: D(13, 11), round: 'ML case panel', panelIds: [F, A], link: 'meet.rsystems-demo.com/iiitl-p1', candidateId: 'cd-zoya' },
  { id: 'sl-i2', driveId: 'drv-iiitl-ai', at: D(13, 14), round: 'ML case panel', panelIds: [F, A], link: 'meet.rsystems-demo.com/iiitl-p2' },
  { id: 'sl-i3', driveId: 'drv-iiitl-ai', at: D(17, 11), round: 'ML case panel', panelIds: [F, K], link: 'meet.rsystems-demo.com/iiitl-p3' },
]

const msg = (id: string, from: 'hr' | 'tpo', name: string, at: string, text: string) => ({ id, from, name, at, text })

const drives: Drive[] = [
  { id: 'drv-mnnit-sde1', collegeId: 'c-mnnit', roleId: 'role-sde1', batch: 2026, status: 'live', invitedAt: N(11, 20), respondedAt: N(11, 21), day0: { requested: true, date: D(15, 9), confirmed: true }, logistics: { mode: 'Hybrid', venue: 'CSE seminar hall + online panels', labs: 2, travelers: 3, ppt: D(12, 16) }, nudges: 0, external: false,
    chat: [msg('m1', 'hr', 'Abhishek Kumar', N(11, 20), 'Hello Dr. Srivastava, inviting MNNIT to our SDE-1 drive for Batch 2026. Could we get a Day-0 slot on 15 Dec?'), msg('m2', 'tpo', 'Dr. Alok Srivastava', N(11, 21), 'Approved. Day-0 slot on 15 Dec is yours. We can give two labs for the proctored test.'), msg('m3', 'hr', 'Sneha Kapoor', D(9, 12), 'Thanks. Pre-placement talk on 12 Dec at 4 PM works for us. Three of us will travel.'), msg('m4', 'tpo', 'Dr. Alok Srivastava', D(9, 15), 'Noted. Seminar hall booked for the PPT. Students have been told.')] },
  { id: 'drv-aivi-sde1', collegeId: 'c-aivi', roleId: 'role-sde1', batch: 2026, status: 'live', invitedAt: N(11, 22), respondedAt: N(11, 23), day0: { requested: false }, logistics: { mode: 'Virtual', venue: 'Online, proctored at college labs', labs: 1, travelers: 0, ppt: D(3, 15) }, nudges: 0, external: false,
    chat: [msg('a1', 'hr', 'Sneha Kapoor', N(11, 22), 'Hello Prof. Tripathi, inviting AIVI IT to our SDE-1 drive.'), msg('a2', 'tpo', 'Prof. Neelam Tripathi', N(11, 23), 'Approved. Fully virtual works best for us this month.')] },
  { id: 'drv-bit-ai', collegeId: 'c-bit', roleId: 'role-ai', batch: 2026, status: 'pending_tpo', invitedAt: D(8, 11), day0: { requested: true, date: D(18, 9) }, logistics: { mode: 'On campus', venue: 'To be confirmed with TPO', labs: 0, travelers: 2 }, nudges: 0, external: false,
    chat: [msg('b1', 'hr', 'Abhishek Kumar', D(8, 11), 'Hello Dr. Prasad, inviting BIT Mesra to our Applied AI & Data Engineer drive. Requesting a Day-0 slot on 18 Dec.')] },
  { id: 'drv-iiitl-ai', collegeId: 'c-iiitl', roleId: 'role-ai', batch: 2026, status: 'live', invitedAt: D(1, 10), respondedAt: D(2, 9), day0: { requested: false }, logistics: { mode: 'Virtual', venue: 'Online', labs: 0, travelers: 0, ppt: D(5, 11) }, nudges: 0, external: false,
    chat: [msg('i1', 'hr', 'Abhishek Kumar', D(1, 10), 'Hello Dr. Rawat, inviting IIIT Lucknow to our Applied AI drive.'), msg('i2', 'tpo', 'Dr. Meenakshi Rawat', D(2, 9), 'Approved. AI-ML students are keen.')] },
  { id: 'drv-hbtu-sde1', collegeId: 'c-hbtu', roleId: 'role-sde1', batch: 2026, status: 'pending_tpo', invitedAt: D(10, 16), day0: { requested: false }, logistics: { mode: 'Virtual', venue: 'To be confirmed with TPO', labs: 0, travelers: 0 }, nudges: 0, external: true,
    chat: [msg('h1', 'hr', 'Sneha Kapoor', D(10, 16), 'Hello Dr. Tiwari, inviting HBTU Kanpur to our SDE-1 drive for Batch 2026. The invite link lets your students join CampusOS for free.')] },
  { id: 'drv-iiitl-se25', collegeId: 'c-iiitl', roleId: 'role-se25', batch: 2025, status: 'closed', invitedAt: '2024-12-02T10:00:00+05:30', respondedAt: '2024-12-03T10:00:00+05:30', day0: { requested: false }, logistics: { mode: 'On campus', venue: 'Main auditorium', labs: 2, travelers: 3 }, nudges: 0, external: false, chat: [] },
  { id: 'drv-mnnit-se25', collegeId: 'c-mnnit', roleId: 'role-se25', batch: 2025, status: 'closed', invitedAt: '2024-12-04T10:00:00+05:30', respondedAt: '2024-12-05T10:00:00+05:30', day0: { requested: false }, logistics: { mode: 'On campus', venue: 'CSE seminar hall', labs: 2, travelers: 3 }, nudges: 0, external: false, chat: [] },
  { id: 'drv-aivi-se25', collegeId: 'c-aivi', roleId: 'role-se25', batch: 2025, status: 'closed', invitedAt: '2024-12-06T10:00:00+05:30', respondedAt: '2024-12-07T10:00:00+05:30', day0: { requested: false }, logistics: { mode: 'Virtual', venue: 'Online', labs: 1, travelers: 0 }, nudges: 0, external: false, chat: [] },
]

const rules: RuleConfig[] = [
  { id: 'r1_shortlist', name: 'Auto-shortlist and schedule', enabled: true, description: 'When the test score is at or above the role cutoff and AES is at or above the bar, shortlist, unmask CGPA and phone, and send the slot booking link.', params: {} },
  { id: 'r2_advance', name: 'Auto-advance to Offer ready', enabled: true, description: 'When every assigned panelist has scored and the average is 4 or more, move to Offer ready. Between 3.5 and 4 goes to the waitlist; below that is not advanced.', params: { minAvg: 4, waitlistAvg: 3.5 } },
  { id: 'r3_reminders', name: 'Auto-reminders', enabled: true, description: 'Remind panelists who have not scored 24 hours after an interview. Remind students on WhatsApp 48 hours before an offer expires.', params: { panelHours: 24, offerHours: 48 } },
  { id: 'r4_autoreject', name: 'Branded auto-reject', enabled: true, description: 'Send a kind, branded “thank you” note a set time after a rejection, so no student is left waiting.', params: { delayHours: 72 } },
  { id: 'r5_autoclose', name: 'Auto-close role at headcount', enabled: true, description: 'Close the role and stop new applications when accepted offers reach the approved headcount.', params: {} },
  { id: 'r6_backfill', name: 'Renege backfill from waitlist', enabled: true, description: 'When a student reneges, declines or lets an offer expire, move the highest-scored waitlisted student for the same role to Offer ready.', params: {} },
  { id: 'r7_bulkoffer', name: 'One-click bulk offer', enabled: true, description: 'Generate offers from the template, CTC band and joining date for every Offer-ready student, then send after one approval.', params: {} },
]

const integrations: Integration[] = [
  { id: 'i-req', name: 'Requisition sync', category: 'HRMS', priority: 'P0', status: 'connected', vendor: 'Workday', detail: 'Approved headcount creates a draft role automatically' },
  { id: 'i-hrms', name: 'HRMS new-hire bridge', category: 'HRMS', priority: 'P0', status: 'connected', vendor: 'Workday', detail: 'Placed hires pushed as pre-hires; employee ID and Day 1 pulled back' },
  { id: 'i-cal', name: 'Calendar & video', category: 'Scheduling', priority: 'P0', status: 'connected', vendor: 'Google Workspace + Meet', detail: 'Invites and video links for every booked slot' },
  { id: 'i-esign', name: 'E-sign', category: 'Offers', priority: 'P0', status: 'connected', vendor: 'Aadhaar eSign', detail: 'Students sign offers with Aadhaar OTP' },
  { id: 'i-wa', name: 'WhatsApp & SMS', category: 'Messaging', priority: 'P0', status: 'connected', vendor: 'WhatsApp Business', detail: 'Booking links and reminders to students' },
  { id: 'i-bgv', name: 'Background verification', category: 'Onboarding', priority: 'P1', status: 'connected', vendor: 'AuthBridge', detail: 'BGV starts when the employee ID is issued' },
  { id: 'i-digi', name: 'DigiLocker / APAAR', category: 'Onboarding', priority: 'P1', status: 'connected', vendor: 'DigiLocker', detail: 'Degree and mark sheets pulled with consent' },
  { id: 'i-sso', name: 'Single sign-on', category: 'Security', priority: 'P1', status: 'connected', vendor: 'Okta', detail: 'Recruiters and panelists sign in with company SSO' },
  { id: 'i-slack', name: 'Slack approvals', category: 'Collaboration', priority: 'P1', status: 'connected', vendor: 'Slack', detail: 'Approve bulk offers from a Slack message' },
  { id: 'i-teams', name: 'Microsoft Teams', category: 'Collaboration', priority: 'P1', status: 'available', detail: 'Approvals and digests in Teams' },
  { id: 'i-lms', name: 'LMS for pre-joining', category: 'Learning', priority: 'P2', status: 'available', detail: 'Assign pre-joining learning paths in your LMS' },
  { id: 'i-mail', name: 'HR mailbox', category: 'Messaging', priority: 'P2', status: 'available', detail: 'Send from careers@ with your branding' },
  { id: 'i-hr', name: 'HackerRank for Work', category: 'Assessments', priority: 'P2', status: 'connected', vendor: 'HackerRank', detail: 'Scores arrive by signed webhook. No CSV import' },
  { id: 'i-mettl', name: 'Mercer Mettl', category: 'Assessments', priority: 'P2', status: 'available', detail: 'Proctored tests with section scores' },
  { id: 'i-cs', name: 'CodeSignal', category: 'Assessments', priority: 'P2', status: 'available', detail: 'Coding scores by webhook' },
  { id: 'i-bi', name: 'BI export & API', category: 'Analytics', priority: 'P2', status: 'coming_soon', detail: 'Read-only API and nightly export to your warehouse' },
]

export function seedState(): State {
  return {
    version: 4,
    now: NOW,
    company: { name: 'R Systems International', industry: 'Enterprise Cloud & AI Engineering', hq: 'Noida', state: 'Uttar Pradesh', website: 'https://www.rsystems.com', hrms: 'Workday', banner: 'Executive Navy', brandSavedAt: '2026-11-20T10:30:00+05:30' },
    me: 'm-abhishek',
    members, colleges, roles, requisitions, drives, candidates, slots, rules, integrations,
    log: [
      { id: 'l3', at: D(11, 9), rule: 'Rule 1 · Auto-shortlist', text: 'Priya Nair shortlisted (test 76% ≥ 75% cutoff, AES 79 ≥ 72) and booking link sent' },
      { id: 'l2', at: D(10, 18), rule: 'Rule 2 · Auto-advance', text: 'Ishita Banerjee is Offer ready (avg 4.5)' },
      { id: 'l1', at: D(9, 19), rule: 'Rule 2 · Auto-advance', text: 'Tanvi Joshi waitlisted (avg 3.5)' },
    ],
    notifications: [
      { id: 'n5', at: D(11, 17, 10), kind: 'student', text: '2 new one-tap applications are waiting for the registrar check', read: false, link: 'automations' },
      { id: 'n4', at: D(11, 16), kind: 'panel', text: 'Ananya Roy has not scored Ananya Verma yet', read: false, link: 'interviews' },
      { id: 'n3', at: D(10, 13), kind: 'offer', text: 'Nikita Sonawane e-signed. Waiting for AIVI IT TPO to lock Placed', read: false, link: 'offers' },
      { id: 'n2', at: D(10, 16), kind: 'system', text: 'Workday requisition REQ-2026-0461 (QA Automation Engineer, 5 heads) is approved', read: true, link: 'plan' },
      { id: 'n1', at: D(9, 16), kind: 'system', text: 'Workday requisition REQ-2026-0457 (Cloud Support Engineer, 10 heads) is approved', read: true, link: 'plan' },
    ],
    savedViews: [
      { id: 'sv1', name: 'Ready 80+, no backlogs', filters: { aes: '80', backlogs: true } },
      { id: 'sv2', name: 'Needs my scorecard', filters: { stage: 'interviewing' } },
    ],
    pastSeasons: [
      { batch: 2024, hires: 9, offers: 13, joined: 8, avgCtc: 9.6, costPerHire: 61000, daysToHire: 74 },
      { batch: 2025, hires: 6, offers: 8, joined: 5, avgCtc: 11.1, costPerHire: 54000, daysToHire: 58 },
    ],
    settings: { blindMode: false, offerTemplate: { joiningBonus: 50000, variablePct: 10, expiryDays: 7, joiningDate: '2027-01-04T09:30:00+05:30' } },
    seq: 1000,
    activeRoleId: 'role-sde1',
    pool: makePool(2026, colleges),
    shortlists: [],
  }
}
