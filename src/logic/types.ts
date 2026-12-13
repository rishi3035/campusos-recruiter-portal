// Core domain model for CampusOS Recruiter Portal 2.0 (updated funnel).
// All data is dummy demo data. Times are ISO strings with +05:30 (IST).

export type Stage =
  | 'applied'       // student applied in one tap; registrar check not run yet
  | 'ineligible'    // registrar data fails the hiring bar (auto)
  | 'eligible'      // registrar data passes the bar (auto); waiting for test
  | 'assessed'      // test / AIVI benchmark score in
  | 'shortlisted'   // rule 1 passed; booking link sent
  | 'slot_booked'   // student booked an interview slot
  | 'interviewing'  // interview done or running; scorecards coming in
  | 'waitlisted'    // scored but below offer bar; backfill pool
  | 'offer_ready'   // rule 2: all scored and avg >= 4
  | 'offer_sent'    // HR approved; letter sent for e-sign
  | 'accepted'      // student e-signed (Aadhaar eSign)
  | 'placed'        // TPO verified and locked Placed
  | 'joined'        // Day 1 confirmed from HRMS
  | 'rejected'
  | 'declined'      // student declined / offer expired
  | 'reneged'       // accepted then backed out

export type DriveStatus = 'draft' | 'invited' | 'pending_tpo' | 'live' | 'paused' | 'declined' | 'closed'
export type MemberRole = 'lead_hr' | 'co_recruiter' | 'hiring_manager' | 'panelist'
export type Verdict = 'strong_hire' | 'hire' | 'waitlist' | 'no_hire'

export interface Pillars { technical: number; communication: number; problemSolving: number; behavioural: number }

export interface Star {
  situation: string; task: string; action: string; result: string
  wpm: number; fillerPct: number; clarity: 'High' | 'Medium' | 'Low'; durationSec: number
  topic: string
}

export interface TestResult {
  vendor: 'AIVI Benchmark' | 'AIVI Proctored' | 'HackerRank' | 'Mettl' | 'CodeSignal'
  score: number
  sections: { dsa: number; sql: number; aptitude: number }
  proctorFlags: number
  at: string
}

export interface Scorecard {
  panelistId: string
  round: string
  technical: number; communication: number; problemSolving: number
  verdict: Verdict
  notes: string
  at: string
}

export interface Slot { id: string; driveId: string; at: string; round: string; panelIds: string[]; link: string; candidateId?: string }

export interface Offer {
  ctcLpa: number; baseLpa: number; variableLpa: number; joiningBonus: number
  joiningDate: string; expiresAt: string; sentAt?: string
  approvedBy?: string; approvalChannel?: 'Slack' | 'Teams' | 'Portal'
  esign?: { status: 'pending' | 'signed'; at?: string; method: 'Aadhaar eSign' }
  reminders?: number
}

export interface HrmsRecord {
  system: string
  pushedAt?: string
  preHireId?: string
  employeeId?: string
  workEmail?: string
  kit: boolean
  bgv: 'not_started' | 'in_progress' | 'clear' | 'flagged'
  digilocker: boolean
  learningPct: number
  day1?: 'scheduled' | 'joined' | 'no_show'
}

export interface HistoryEvent { at: string; stage: Stage | 'note'; by: string; note: string }

export interface Candidate {
  id: string
  name: string
  roll: string
  branch: string
  batch: number
  collegeId: string
  driveId: string
  cgpa: number
  backlogs: number
  aes: number
  pillars: Pillars
  email: string
  phone: string
  skills: string[]
  stage: Stage
  stageAt: string
  history: HistoryEvent[]
  test?: TestResult
  slotId?: string
  asyncStar?: { submittedAt: string; score: number }
  scorecards: Scorecard[]
  star: Star
  offer?: Offer
  otherOffers: number           // from TPO offer view, used for renege risk
  hrms?: HrmsRecord
  mockTrend: number[]           // sponsored practice track scores, oldest first
  practiceTrack?: string
  rating6?: number              // manager rating 6 months after joining (1-5)
  rating12?: number
  rejectNotifiedAt?: string     // rule 4 branded auto-reject sent
}

export interface College {
  id: string
  name: string
  short: string
  city: string
  state: string
  partner: boolean              // inside the AIVI network
  tpo: { name: string; email: string }
  verifiedProfiles: number
  branchMix: Record<string, number>     // share of verified profiles per branch
  cgpaAbove: Record<string, number>     // share with CGPA >= key
  aesDist: { a90: number; a80: number; a72: number; a60: number } // share with AES >= x
  mockTrend: number[]           // avg mock-test AES over last 6 months
  avatarTone: string
}

export interface Bar { minCgpa: number; maxBacklogs: number; minAes: number; branches: string[]; batch: number }

export interface Role {
  id: string
  reqId: string
  title: string
  team: string
  location: string
  headcount: number
  ctcMin: number; ctcMax: number
  bar: Bar
  testCutoff: number
  rounds: string[]
  hiringManagerId: string
  status: 'open' | 'closed'
  createdFrom: 'HRMS requisition' | 'Manual'
  closedAt?: string
  careersBlurb: string
  challenge?: { name: string; participants: number; topScore: number }
}

export interface Requisition {
  id: string
  title: string
  team: string
  headcount: number
  approvedAt: string
  approvedBy: string
  system: string
  status: 'approved' | 'role_created'
  roleId?: string
  budgetLpa: number
}

export interface ChatMsg { id: string; from: 'hr' | 'tpo'; name: string; text: string; at: string }

export interface Drive {
  id: string
  collegeId: string
  roleId: string
  batch: number
  status: DriveStatus
  invitedAt: string
  respondedAt?: string
  day0: { requested: boolean; date?: string; confirmed?: boolean }
  logistics: { mode: 'Virtual' | 'On campus' | 'Hybrid'; venue: string; labs: number; travelers: number; ppt?: string }
  chat: ChatMsg[]
  nudges: number
  external: boolean
}

export interface Member {
  id: string; name: string; title: string; email: string; role: MemberRole
  status: 'active' | 'suspended' | 'invited'; sso: boolean
  driveIds?: string[]           // panelist: only these drives (empty or missing = all)
}

export interface Notification {
  id: string; at: string; text: string; read: boolean; link?: string
  kind: 'automation' | 'tpo' | 'student' | 'panel' | 'offer' | 'hrms' | 'system'
}

export interface LogEntry { id: string; at: string; rule: string; text: string }

export interface RuleConfig {
  id: RuleId; name: string; enabled: boolean; description: string
  params: Record<string, number>
}
export type RuleId = 'r1_shortlist' | 'r2_advance' | 'r3_reminders' | 'r4_autoreject' | 'r5_autoclose' | 'r6_backfill' | 'r7_bulkoffer'

export interface Integration {
  id: string; name: string; category: string; priority: 'P0' | 'P1' | 'P2'
  status: 'connected' | 'available' | 'coming_soon'; detail: string; vendor?: string
}

export interface SavedView { id: string; name: string; filters: Record<string, string | boolean> }

export interface PastSeason { batch: number; hires: number; offers: number; joined: number; avgCtc: number; costPerHire: number; daysToHire: number }

export interface PoolStudent {
  id: string; name: string; roll: string; branch: string; batch: number; collegeId: string
  cgpa: number; backlogs: number; aes: number; skills: string[]; email: string; phone: string
  test?: { score: number }
  invitedForRoleIds: string[]
}

export interface Shortlist { id: string; roleId: string; name: string; ids: string[] }

export interface State {
  version: number
  now: string
  company: { name: string; industry: string; hq: string; state: string; website: string; hrms: string; banner: string; brandSavedAt?: string }
  me: string                    // member id signed in
  members: Member[]
  colleges: College[]
  roles: Role[]
  requisitions: Requisition[]
  drives: Drive[]
  candidates: Candidate[]
  slots: Slot[]
  rules: RuleConfig[]
  log: LogEntry[]
  notifications: Notification[]
  integrations: Integration[]
  savedViews: SavedView[]
  pastSeasons: PastSeason[]
  settings: { blindMode: boolean; offerTemplate: { joiningBonus: number; variablePct: number; expiryDays: number; joiningDate: string } }
  seq: number
  activeRoleId: string | 'all'
  pool: PoolStudent[]
  shortlists: Shortlist[]
  signedOut?: boolean
  roleDrafts?: RoleDraftSaved[]
  prefs?: Prefs
}

export interface RoleDraftSaved { id: string; title: string; at: string; data: Record<string, unknown> }
export interface Prefs {
  notify?: Record<string, boolean>
  webhook?: { system?: string; realtime?: boolean; offer?: boolean; lock?: boolean }
}
