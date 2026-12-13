import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, BellRing, Bookmark, FileArchive, CalendarClock, ClipboardCheck, Download, Eye, FileText, Globe2, MailPlus, MoreHorizontal, Search, ShieldCheck, Sparkles, UserCheck, UserX, Users, Video } from 'lucide-react'
import { useStore, go } from '../store'
import * as E from '../logic/engine'
import { STAGE_META } from '../logic/engine'
import { collegeCandidates, collegePool, openRoles, type Match } from '../logic/match'
import type { Candidate, PoolStudent, Role, Stage, State } from '../logic/types'
import { fmtDT, fmtDate, fmtTime, toMs } from '../logic/time'
import { Avatar, Button, Card, DotChip, Drawer, Empty, Field, Modal, Pill, SourceTag, Tabs, Toggle, cx, inputCls } from '../components/ui'
import { Dossier, ScoreModal, ScorecardModal, SlotModal, StagePill, aesTone } from '../components/Candidate'
import { BulkBar } from '../components/BulkBar'
import { makeZip } from '../logic/zip'
import { DRIVE_STATUS, drivesInScope, shortTitle, sortDrives } from './CampusDrives'

// ---------- rows: drive applicants + pool students who have not applied ----------
type M = Match & { roleId?: string }
interface Row {
  id: string
  kind: 'cand' | 'pool'
  c?: Candidate
  p?: PoolStudent
  match: M
  role?: Role
  pii: boolean
  name: string
  sub: string
  branch: string
  cgpa: number
  backlogs: number
  aes: number
  test?: number
  skills: string[]
  invited: boolean
}

const SHORT: Stage[] = ['shortlisted', 'slot_booked']
const INTERVIEW: Stage[] = ['interviewing', 'waitlisted', 'offer_ready']
const OFFERED: Stage[] = ['offer_sent', 'accepted', 'placed']
const OUT: Stage[] = ['rejected', 'declined', 'reneged', 'ineligible']

const GROUPS: { id: string; label: string; test: (r: Row) => boolean }[] = [
  { id: 'all', label: 'All', test: () => true },
  { id: 'best', label: 'Best 80+', test: r => r.match.fits && r.match.score >= 80 },
  { id: 'notapplied', label: 'Not applied yet', test: r => r.kind === 'pool' },
  { id: 'applied', label: 'Applied', test: r => r.kind === 'cand' },
  { id: 'shortlisted', label: 'Shortlisted', test: r => !!r.c && SHORT.includes(r.c.stage) },
  { id: 'interview', label: 'Interview', test: r => !!r.c && INTERVIEW.includes(r.c.stage) },
  { id: 'offered', label: 'Offered', test: r => !!r.c && OFFERED.includes(r.c.stage) },
  { id: 'joined', label: 'Joined', test: r => r.c?.stage === 'joined' },
  { id: 'rejected', label: 'Not moving forward', test: r => !!r.c && OUT.includes(r.c.stage) },
]

const poolName = (p: PoolStudent) => `Candidate ${p.roll.slice(-4)}`

function buildRows(s: State, cid: string): Row[] {
  const key = s.activeRoleId
  const role = key === 'all' ? undefined : E.byId(s.roles, key)
  const open = openRoles(s)
  const cands: Row[] = collegeCandidates(s, cid, key).map(x => {
    const c = s.candidates.find(y => y.id === x.id)!
    const pii = E.piiVisible(c)
    return {
      id: c.id, kind: 'cand', c, match: x.match, role: E.roleOf(s, c), pii,
      name: pii ? c.name : E.maskName(c), sub: pii ? `Roll ${c.roll}` : 'Contact hidden until shortlisted',
      branch: c.branch, cgpa: c.cgpa, backlogs: c.backlogs, aes: c.aes, test: c.test?.score, skills: c.skills, invited: false,
    }
  })
  const pool: Row[] = collegePool(s, cid, key).map(x => {
    const p = (s.pool ?? []).find(y => y.id === x.id)!
    const r = role ?? E.byId(s.roles, x.match.roleId) ?? open[0]
    return {
      id: p.id, kind: 'pool', p, match: x.match, role: r, pii: false,
      name: poolName(p), sub: 'Verified on AIVI', branch: p.branch, cgpa: p.cgpa, backlogs: p.backlogs, aes: p.aes, test: p.test?.score, skills: p.skills,
      invited: role ? p.invitedForRoleIds.includes(role.id) : open.some(o => p.invitedForRoleIds.includes(o.id)),
    }
  })
  return [...cands, ...pool].sort((a, b) => (Number(b.match.fits) - Number(a.match.fits)) || b.match.score - a.match.score || b.aes - a.aes)
}

function barText(r: Role) {
  return `CGPA ${r.bar.minCgpa}+, ${r.bar.maxBacklogs} backlog${r.bar.maxBacklogs === 1 ? '' : 's'}, ${r.bar.branches.join('/')}, AES ${r.bar.minAes}+`
}

// ---------- row Actions menu (2.8): only the next sensible step is enabled ----------
interface Item { id: string; label: string; icon: React.ComponentType<{ className?: string }>; why?: string; danger?: boolean }
function menuItems(c: Candidate, m: M): Item[] {
  const a = E.allowedActions(c)
  const idx = E.STAGE_ORDER.indexOf(c.stage === 'waitlisted' ? 'interviewing' : c.stage)
  const final = OUT.includes(c.stage) || c.stage === 'joined'
  const past = (st: Stage) => idx > E.STAGE_ORDER.indexOf(st) || final
  return [
    { id: 'check_eligibility', label: 'Run bar check', icon: ShieldCheck, why: a.includes('check_eligibility') ? undefined : 'The bar check has already run' },
    { id: 'record_score', label: 'Record test score', icon: ClipboardCheck, why: a.includes('record_score') ? undefined : c.stage === 'applied' ? 'The bar check runs first' : c.test ? 'Test score is already in' : 'Not possible at this step' },
    { id: 'shortlist', label: 'Shortlist', icon: UserCheck, why: a.includes('shortlist') ? (m.fits ? undefined : `Below your bar: ${m.reason}`) : ['applied', 'eligible'].includes(c.stage) ? 'Needs a test score first' : E.PII_OPEN.includes(c.stage) ? 'Already shortlisted' : 'Not possible at this step' },
    { id: 'book_slot', label: c.stage === 'slot_booked' ? 'Move interview slot' : 'Schedule interview', icon: CalendarClock, why: a.includes('book_slot') ? undefined : past('slot_booked') ? 'Interview already done' : 'Shortlist first' },
    { id: 'scorecard', label: 'Panel scorecard', icon: ClipboardCheck, why: a.includes('scorecard') ? undefined : past('interviewing') ? 'Panel scoring is finished' : 'Book an interview first' },
    { id: 'send_offer', label: 'Extend offer', icon: FileText, why: a.includes('send_offer') ? undefined : c.offer ? 'Offer already sent' : 'Only after the panel says Ready for offer' },
    { id: 'cv', label: 'View verified CV', icon: Eye },
    { id: 'offer_pdf', label: 'View offer letter', icon: FileText, why: c.offer ? undefined : 'No offer yet' },
    { id: 'reject', label: 'Reject', icon: UserX, danger: true, why: a.includes('reject') ? undefined : 'This student is already final' },
  ]
}

type Modal_ = { kind: 'book' | 'score' | 'scorecard' | 'reject' | 'bulkbook' | 'bulktest'; ids: string[] }

export function CollegePage({ id }: { id: string }) {
  const { s, update, toast } = useStore()
  const [cid, stageArg] = id.split('~')
  const col = E.byId(s.colleges, cid)
  const role = s.activeRoleId === 'all' ? undefined : E.byId(s.roles, s.activeRoleId)
  const by = E.memberName(s, s.me)

  const [fitOnly, setFitOnly] = useState(true)
  const [stage, setStage] = useState(stageArg && GROUPS.some(g => g.id === stageArg) ? stageArg : 'all')
  const [q, setQ] = useState('')
  const [branch, setBranch] = useState('all')
  const [minAes, setMinAes] = useState(0)
  const [noBacklog, setNoBacklog] = useState(false)
  const [sel, setSel] = useState<string[]>([])
  const [view, setView] = useState<'students' | 'interviews'>('students')
  const [openId, setOpenId] = useState<string | null>(null)
  const [menu, setMenu] = useState<{ id: string; top: number; left: number } | null>(null)
  const [modal, setModal] = useState<Modal_ | null>(null)
  const [savingView, setSavingView] = useState(false)
  const [viewName, setViewName] = useState('')

  useEffect(() => { setStage(stageArg && GROUPS.some(g => g.id === stageArg) ? stageArg : 'all'); setSel([]); setOpenId(null) }, [cid, stageArg])
  useEffect(() => { setSel([]) }, [s.activeRoleId])
  useEffect(() => {
    if (!menu) return
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenu(null) }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [menu])

  const rows = useMemo(() => (col ? buildRows(s, cid) : []), [s, cid, col])
  const fits = rows.filter(r => r.match.fits).length
  const base = fitOnly ? rows.filter(r => r.match.fits) : rows
  const group = GROUPS.find(g => g.id === stage) ?? GROUPS[0]
  const branches = [...new Set(rows.map(r => r.branch))].sort()
  const ql = q.trim().toLowerCase()
  const list = base.filter(r => group.test(r) && (branch === 'all' || r.branch === branch) && r.aes >= minAes && (!noBacklog || r.backlogs === 0) &&
    (!ql || r.name.toLowerCase().includes(ql) || (r.pii && !!r.c && r.c.roll.toLowerCase().includes(ql)) || r.skills.join(' ').toLowerCase().includes(ql)))

  if (!col) return (
    <>
      <h1 className="mb-4 text-2xl font-bold text-slate-900">College not found</h1>
      <Card><Empty icon={Users} title="We could not find this college" sub="Go back to the list and pick one." /><div className="mt-3 flex justify-center"><Button size="sm" onClick={() => go('drives')}>All colleges</Button></div></Card>
    </>
  )

  const drives = sortDrives(drivesInScope(s).filter(d => d.collegeId === cid))
  const drive = drives[0]
  const jobName = role ? shortTitle(role) : 'any open job'
  const rowMap = new Map(rows.map(r => [r.id, r]))
  const selRows = sel.map(x => rowMap.get(x)).filter((x): x is Row => !!x)
  const selC = selRows.filter(r => r.kind === 'cand').map(r => r.c!)
  const selP = selRows.filter(r => r.kind === 'pool')
  const clearFilters = () => { setStage('all'); setQ(''); setBranch('all'); setMinAes(0); setNoBacklog(false) }
  const toggle = (x: string) => setSel(v => v.includes(x) ? v.filter(y => y !== x) : [...v, x])

  // ---------- actions ----------
  const invite = (rs: Row[]) => {
    const groups = new Map<string, string[]>()
    for (const r of rs) {
      if (!r.p || r.invited || !r.match.fits) continue
      const rid = role?.id ?? r.match.roleId ?? r.role?.id
      if (!rid) continue
      groups.set(rid, [...(groups.get(rid) ?? []), r.p.id])
    }
    const n = [...groups.values()].reduce((a, b) => a + b.length, 0)
    if (!n) { toast('Nobody to invite. Only students who fit and are not invited yet can be asked to apply.', 'warn'); return }
    update(x => [...groups.entries()].reduce((y, [rid, ids]) => E.inviteFromPool(y, ids, rid), x), `${n} student${n === 1 ? '' : 's'} invited to apply. They get a one-tap link in CampusOS`)
  }

  const bulkShortlist = () => {
    const ids = selC.map(c => c.id)
    const res = E.bulkShortlist(s, ids, by)
    const why = res.skipped.slice(0, 2).map(x => {
      const c = s.candidates.find(y => y.id === x)!
      const r = E.roleOf(s, c)
      const nm = E.piiVisible(c) ? c.name : E.maskName(c)
      return !c.test ? `${nm} has no test score yet` : c.stage !== 'assessed' ? `${nm} is past this step` : c.test.score < r.testCutoff ? `${nm} scored ${c.test.score}%, below ${r.testCutoff}%` : `${nm} is below the AES bar`
    })
    let msg = `${res.done.length} shortlisted, ${res.skipped.length} skipped (below your bar)`
    if (why.length) msg += `: ${why.join('; ')}`
    if (selP.length) msg += `. ${selP.length} have not applied yet`
    update(x => E.bulkShortlist(x, ids, by).s, msg)
    setSel([])
  }

  const doItem = (c: Candidate, it: string) => {
    setMenu(null)
    switch (it) {
      case 'check_eligibility': return update(x => E.runAutomations(x), 'Bar check ran')
      case 'record_score': return setModal({ kind: 'score', ids: [c.id] })
      case 'shortlist': return update(x => E.shortlist(x, c.id, by), `${c.name} shortlisted. Contact details unlocked and booking link sent`)
      case 'book_slot': return setModal({ kind: 'book', ids: [c.id] })
      case 'scorecard': return setModal({ kind: 'scorecard', ids: [c.id] })
      case 'send_offer': return update(x => E.sendOffers(x, [c.id], x.me, 'Portal'), `Offer sent to ${c.name} for e-sign. Track it in Past Batches & Hires`)
      case 'cv': return toast('The verified CV opens as a PDF in the live portal. This demo has no files.', 'info')
      case 'offer_pdf': return toast('The offer letter opens as a PDF in the live portal. This demo has no files.', 'info')
      case 'reject': return setModal({ kind: 'reject', ids: [c.id] })
    }
  }

  // 2.6 Save this filter (LinkedIn Recruiter saved searches)
  const filtersNow = (): Record<string, string | boolean> => ({ branch, aes: String(minAes), stage, backlogs: noBacklog, q, fitOnly })
  const saveFilter = () => {
    const name = viewName.trim() || 'My filter'
    update(x => E.saveView(x, name, filtersNow()), `Filter "${name}" saved. Pick it from Saved filters any time`)
    setSavingView(false); setViewName('')
  }
  const applyView = (id: string) => {
    const v = s.savedViews.find(x => x.id === id)
    if (!v) return
    const f = v.filters
    setBranch(typeof f.branch === 'string' && (f.branch === 'all' || branches.includes(f.branch)) ? f.branch : 'all')
    setMinAes(Number(f.aes) || 0)
    setStage(typeof f.stage === 'string' && GROUPS.some(g => g.id === f.stage) ? f.stage : 'all')
    setNoBacklog(f.backlogs === true)
    setQ(typeof f.q === 'string' ? f.q : '')
    if (typeof f.fitOnly === 'boolean') setFitOnly(f.fitOnly)
    toast(`Showing "${v.name}"`, 'info')
  }

  // 2.6 Resumes ZIP (HirePro / Superset bulk resume download). Only students whose details are unlocked.
  const resumesZip = () => {
    const open = list.filter(r => r.pii && r.c)
    if (!open.length) { toast('No shortlisted students in this list yet. Resumes unlock after shortlist.', 'warn'); return }
    try {
      const files = open.map(r => {
        const c = r.c!
        return {
          name: `${c.name.replace(/[^A-Za-z0-9]+/g, '-')}-${c.roll}.txt`,
          text: [c.name, `${col.name} · ${c.branch} · Batch ${c.batch}`, `Roll: ${c.roll}`, `CGPA: ${c.cgpa.toFixed(2)} · Backlogs: ${c.backlogs}`, `AIVI Employability Score: ${c.aes}`, c.test ? `Test: ${c.test.score}%` : 'Test: not taken', `Skills: ${c.skills.join(', ')}`, `Stage: ${STAGE_META[c.stage].label}`, '', 'Demo resume summary from CampusOS. The live portal adds the student\'s verified PDF.'].join('\n'),
        }
      })
      const blob = new Blob([makeZip(files)], { type: 'application/zip' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url; a.download = `${col.short.replace(/\s+/g, '-')}-${jobName}-resumes.zip`
      document.body.appendChild(a); a.click(); a.remove()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
      toast(`${files.length} resume${files.length === 1 ? '' : 's'} in the ZIP. Students not yet shortlisted stay hidden`)
    } catch {
      toast('The download did not start. Try again, or use another browser.', 'warn')
    }
  }

  const exportCsv = () => {
    try {
      const head = ['Student', 'Roll', 'Branch', 'CGPA', 'AES', 'Test', 'Match', 'Reason', 'Stage']
      const lines = list.map(r => [
        r.name, r.pii ? r.c!.roll : 'Hidden until shortlisted', r.branch, r.pii ? r.cgpa.toFixed(2) : cgpaMasked(r), r.aes, r.test ?? '', r.match.score, r.match.reason,
        r.c ? STAGE_META[r.c.stage].label : r.invited ? 'Invited to apply' : 'Not applied yet',
      ].map(v => `"${String(v).replace(/"/g, '""')}"`).join(','))
      const blob = new Blob([[head.join(','), ...lines].join('\n')], { type: 'text/csv' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url; a.download = `${col.short.replace(/\s+/g, '-')}-${jobName}-students.csv`
      document.body.appendChild(a); a.click(); a.remove()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
      toast(`CSV downloaded with ${list.length} student${list.length === 1 ? '' : 's'}. Hidden details stay hidden`)
    } catch {
      toast('The download did not start. Try again, or use another browser.', 'warn')
    }
  }

  const counts = Object.fromEntries(GROUPS.map(g => [g.id, base.filter(g.test).length]))
  const bookable = selC.filter(c => c.stage === 'shortlisted')
  const testable = selC.filter(c => c.stage === 'eligible')
  const rejectable = selC.filter(c => E.allowedActions(c).includes('reject'))
  const menuRow = menu ? rowMap.get(menu.id) : undefined
  const openRow = openId ? rowMap.get(openId) : undefined
  const modalC = modal ? s.candidates.find(c => c.id === modal.ids[0]) : undefined

  return (
    <>
      <button onClick={() => go('drives')} className="mb-3 inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-800"><ArrowLeft className="h-3.5 w-3.5" />All colleges</button>

      {/* 2.5 header */}
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">{col.name}</h1>
            {col.partner ? <DotChip tone="green">Verified Partner</DotChip> : <DotChip tone="amber">Outside network</DotChip>}
          </div>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-500">
            <span>{col.city}, {col.state}</span><span>·</span><span>TPO {col.tpo.name}</span><span>·</span>
            {drive ? <Pill tone={DRIVE_STATUS[drive.status].tone}>{DRIVE_STATUS[drive.status].label}</Pill> : <Pill tone="slate">No drive for {jobName} yet</Pill>}
            {drive && <span>Batch {drive.batch}</span>}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" icon={Globe2} onClick={() => go('pool')}>See matches from other AIVI colleges</Button>
          {drive && <Button variant="secondary" onClick={() => go(`drive-${drive.id}`)}>Open drive</Button>}
        </div>
      </div>

      {/* 2.4 job match switch */}
      <Card className="mb-4 !p-4">
        <div className="flex flex-wrap items-center gap-3">
          <Toggle on={fitOnly} onChange={v => { setFitOnly(v); setSel([]) }} label="Match my job" />
          <span className="text-[13px] font-semibold text-slate-800">Match my job: {fitOnly ? 'ON' : 'OFF'}</span>
          <SourceTag src="LinkedIn Hiring Assistant" />
          <p className="w-full text-[13px] text-slate-600 sm:w-auto sm:flex-1">
            <Sparkles className="mr-1 inline h-3.5 w-3.5 text-blue-600" />
            {fitOnly
              ? role ? <>Showing students who fit <b>{jobName}</b> ({barText(role)}). <b>{fits} of {rows.length}</b>.</> : <>Showing students who fit any open job, each matched to their best job. <b>{fits} of {rows.length}</b>.</>
              : <>Showing everyone from {col.short}. Students below the bar for {jobName} are greyed with the reason. <b>{fits} of {rows.length}</b> fit.</>}
          </p>
        </div>
      </Card>

      {/* 2.10 Students | Interviews */}
      <div className="mb-4 flex items-center justify-between gap-3">
        <Tabs value={view} onChange={v => { setView(v); setMenu(null) }} tabs={[{ id: 'students', label: 'Students' }, { id: 'interviews', label: 'Interviews' }]} />
      </div>

      {view === 'students' ? (
        <>
          {/* 2.5 stage tiles */}
          <div className="mb-4 grid grid-cols-3 gap-2 sm:grid-cols-5 xl:grid-cols-9">
            {GROUPS.map(g => (
              <button key={g.id} data-stage={g.id} aria-pressed={stage === g.id} onClick={() => setStage(g.id)}
                className={cx('rounded-xl border px-3 py-2 text-left transition', stage === g.id ? 'border-blue-300 bg-blue-50 text-blue-700' : 'border-slate-200 bg-white text-slate-700 hover:border-blue-200')}>
                <span className="block text-lg font-bold">{counts[g.id]}</span>
                <span className="block truncate text-[11px] text-slate-500">{g.label}</span>
              </button>
            ))}
          </div>

          {/* 2.6 filters and export */}
          <Card className="mb-4 !p-4">
            <div className="flex flex-wrap items-end gap-3">
              <div className="min-w-[200px] flex-1"><Field label="Search"><div className="relative"><Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" /><input className={cx(inputCls, 'pl-8')} placeholder="Name, roll number or skill" value={q} onChange={e => setQ(e.target.value)} /></div></Field></div>
              <div className="w-36"><Field label="Branch"><select aria-label="Branch" className={inputCls} value={branch} onChange={e => setBranch(e.target.value)}><option value="all">All branches</option>{branches.map(b => <option key={b} value={b}>{b}</option>)}</select></Field></div>
              <div className="w-32"><Field label="Min AES"><select aria-label="Min AES" className={inputCls} value={minAes} onChange={e => setMinAes(+e.target.value)}>{[0, 60, 70, 75, 80, 85, 90].map(n => <option key={n} value={n}>{n ? `${n}+` : 'Any'}</option>)}</select></Field></div>
              <div className="w-44"><Field label="Stage"><select aria-label="Stage" className={inputCls} value={stage} onChange={e => setStage(e.target.value)}>{GROUPS.map(g => <option key={g.id} value={g.id}>{g.label} ({counts[g.id]})</option>)}</select></Field></div>
              <label className="flex h-9 items-center gap-2 text-xs font-medium text-slate-600"><input type="checkbox" checked={noBacklog} onChange={e => setNoBacklog(e.target.checked)} className="accent-blue-600" />No backlogs</label>
              <Button variant="secondary" icon={Download} onClick={exportCsv}>Export CSV</Button>
              <Button variant="secondary" icon={FileArchive} onClick={resumesZip}>Resumes ZIP</Button>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <SourceTag src="LinkedIn" />
              <Button size="sm" variant="secondary" icon={Bookmark} onClick={() => setSavingView(true)}>Save this filter</Button>
              {s.savedViews.length > 0 && <select aria-label="Saved filters" className={cx(inputCls, 'h-8 w-56 text-[13px]')} value="" onChange={e => applyView(e.target.value)}>
                <option value="">Saved filters ({s.savedViews.length})</option>
                {s.savedViews.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
              </select>}
            </div>
            <p className="mt-2 flex items-center gap-1.5 text-[11px] text-slate-500"><ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />Names, CGPA and contact stay hidden until you shortlist a student. The export follows the same rule.</p>
          </Card>

          {/* 2.7 student table */}
          {fitOnly && fits === 0 && rows.length > 0 ? (
            <Card>
              <Empty icon={Users} title={`Nobody here fits ${jobName} yet`} sub={`${rows.length} student${rows.length === 1 ? '' : 's'} from ${col.short} are on CampusOS, but none meet your bar.`} />
              <div className="mt-3 flex flex-wrap justify-center gap-2"><Button size="sm" onClick={() => setFitOnly(false)}>Show everyone</Button><Button size="sm" variant="secondary" onClick={() => go('pool')}>See other colleges</Button></div>
            </Card>
          ) : rows.length === 0 ? (
            <Card>
              <Empty icon={Users} title={`No students from ${col.short} on CampusOS yet`} sub="Students show up here once the TPO approves a drive or the college joins AIVI." />
              <div className="mt-3 flex justify-center"><Button size="sm" onClick={() => go('pool')}>See other colleges</Button></div>
            </Card>
          ) : (
            <Card pad={false} className="overflow-x-auto">
              <div className="flex items-center justify-between gap-2 px-5 pt-4"><p className="text-[15px] font-semibold text-slate-900">{list.length} student{list.length === 1 ? '' : 's'}, best match first</p><SourceTag src="Superset" /></div>
              <table className="mt-3 w-full min-w-[980px] text-[13px]">
                <thead>
                  <tr className="border-y border-slate-200 bg-slate-50 text-left text-[11px] uppercase tracking-wide text-slate-500">
                    <th className="w-10 py-2.5 pl-5"><input type="checkbox" aria-label="Select all" className="accent-blue-600" checked={list.length > 0 && list.every(r => sel.includes(r.id))} onChange={e => setSel(e.target.checked ? list.map(r => r.id) : [])} /></th>
                    <th className="pr-3 font-semibold">Student</th><th className="pr-3 font-semibold">Branch</th><th className="pr-3 font-semibold">CGPA</th><th className="pr-3 font-semibold">AES</th><th className="pr-3 font-semibold">Test</th><th className="pr-3 font-semibold">Match</th><th className="pr-3 font-semibold">Stage</th><th className="pr-5 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {list.map(r => (
                    <tr key={r.id} data-id={r.id} data-fits={String(r.match.fits)} data-score={r.match.score} onClick={() => setOpenId(r.id)}
                      className={cx('cursor-pointer border-b border-slate-100 hover:bg-blue-50/40', sel.includes(r.id) && 'bg-blue-50/60', !r.match.fits && 'text-slate-400 opacity-70')}>
                      <td className="py-3 pl-5" onClick={e => e.stopPropagation()}><input type="checkbox" data-select={r.id} aria-label={`Select ${r.name}`} className="accent-blue-600" checked={sel.includes(r.id)} onChange={() => toggle(r.id)} /></td>
                      <td className="pr-3"><div className="flex items-center gap-2.5"><Avatar name={r.kind === 'cand' ? r.c!.name : r.p!.name} size="sm" masked={!r.pii} /><div><p className={cx('font-semibold', r.match.fits ? 'text-slate-800' : 'text-slate-500')}>{r.name}</p><p className="text-[11px] text-slate-500">{r.sub}</p></div></div></td>
                      <td className="pr-3">{r.branch}</td>
                      <td className="pr-3">{r.pii ? r.cgpa.toFixed(2) : <span className="text-[11px] text-slate-500">{cgpaMasked(r)}</span>}</td>
                      <td className={cx('pr-3 text-base font-bold', r.match.fits ? aesTone(r.aes) : 'text-slate-400')}>{r.aes}</td>
                      <td className="pr-3">{r.test !== undefined ? <span className={cx('font-semibold', r.role && r.test >= r.role.testCutoff ? 'text-emerald-600' : 'text-amber-600')}>{r.test}%</span> : <span className="text-slate-300">—</span>}</td>
                      <td className="max-w-[260px] pr-3">
                        <div className="flex items-center gap-2"><span className={cx('rounded-md px-1.5 py-0.5 text-xs font-bold', r.match.fits ? (r.match.score >= 80 ? 'bg-emerald-50 text-emerald-700' : 'bg-blue-50 text-blue-700') : 'bg-slate-100 text-slate-500')}>{r.match.score}</span>{!role && r.role && <span className="text-[11px] text-slate-400">for {shortTitle(r.role)}</span>}</div>
                        <p className={cx('mt-0.5 truncate text-[11px]', r.match.fits ? 'text-slate-500' : 'text-red-600')}>{r.match.fits ? r.match.reason : `Below your bar: ${r.match.reason}`}</p>
                      </td>
                      <td className="pr-3">{r.c ? <StagePill c={r.c} /> : r.invited ? <Pill tone="sky">Invited to apply</Pill> : <Pill tone="slate">Not applied yet</Pill>}</td>
                      <td className="pr-5" onClick={e => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1.5">
                          <button aria-label={`Open ${r.name}`} title="Open profile" onClick={() => setOpenId(r.id)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"><Eye className="h-4 w-4" /></button>
                          {r.kind === 'cand' ? (
                            <button aria-haspopup="menu" onClick={e => { const b = e.currentTarget.getBoundingClientRect(); setMenu(m => m?.id === r.id ? null : { id: r.id, top: b.bottom + 4, left: Math.max(8, b.right - 240) }) }}
                              className="inline-flex h-8 items-center gap-1 rounded-lg bg-blue-50 px-3 text-xs font-semibold text-blue-700 hover:bg-blue-100">Actions<MoreHorizontal className="h-3.5 w-3.5" /></button>
                          ) : (
                            <span title={r.invited ? 'Already invited to apply' : !r.match.fits ? `Below your bar: ${r.match.reason}` : undefined}>
                              <button disabled={r.invited || !r.match.fits} onClick={() => invite([r])} className="inline-flex h-8 items-center gap-1 rounded-lg bg-blue-50 px-3 text-xs font-semibold text-blue-700 hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-50"><MailPlus className="h-3.5 w-3.5" />{r.invited ? 'Invited' : 'Invite to apply'}</button>
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!list.length && (
                <div className="py-10 text-center"><p className="text-sm text-slate-500">No students match these filters.</p><Button size="sm" variant="secondary" className="mt-3" onClick={clearFilters}>Clear filters</Button></div>
              )}
            </Card>
          )}
        </>
      ) : (
        <InterviewsView cid={cid} />
      )}

      {/* 2.8 Actions menu */}
      {menu && menuRow?.c && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setMenu(null)} />
          <div role="menu" style={{ top: menu.top, left: menu.left }} className="fixed z-50 w-60 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl">
            <p className="px-2.5 pb-1 pt-1 text-[11px] text-slate-400">Next step at {STAGE_META[menuRow.c.stage].label}</p>
            {menuItems(menuRow.c, menuRow.match).map(it => (
              <button key={it.id} role="menuitem" disabled={!!it.why} title={it.why} onClick={() => doItem(menuRow.c!, it.id)}
                className={cx('flex w-full items-start gap-2 rounded-lg px-2.5 py-2 text-left text-[13px] disabled:cursor-not-allowed', it.why ? 'text-slate-400' : it.danger ? 'text-red-600 hover:bg-red-50' : 'font-semibold text-slate-800 hover:bg-blue-50')}>
                <it.icon className="mt-0.5 h-4 w-4 shrink-0" />
                <span><span className="block">{it.label}</span>{it.why && <span className="block text-[11px] font-normal text-slate-400">{it.why}</span>}</span>
              </button>
            ))}
          </div>
        </>
      )}

      {/* 2.7 bulk bar */}
      {savingView && (
        <Modal open onClose={() => setSavingView(false)} title="Save this filter" sub="Saved for your team. Pick it from Saved filters on any college."
          footer={<><Button variant="secondary" onClick={() => setSavingView(false)}>Cancel</Button><Button icon={Bookmark} onClick={saveFilter}>Save filter</Button></>}>
          <Field label="Name"><input aria-label="Filter name" autoFocus className={inputCls} value={viewName} onChange={e => setViewName(e.target.value)} placeholder="For example: CSE, 80+, no backlogs" /></Field>
          <p className="mt-2 text-[12px] text-slate-500">Keeps branch {branch === 'all' ? 'any' : branch}, AES {minAes ? `${minAes}+` : 'any'}, stage {group.label}{noBacklog ? ', no backlogs' : ''}{q ? `, search "${q}"` : ''}.</p>
        </Modal>
      )}
      <BulkBar n={sel.length} onClear={() => setSel([])} note={selP.length ? `${selP.length} of these have not applied yet. Invite them first; the other actions skip them.` : undefined}
        actions={[
          { id: 'shortlist', label: `Shortlist ${selC.length}`, variant: 'primary', icon: UserCheck, onClick: bulkShortlist, why: selC.length ? undefined : 'Tick students who applied' },
          { id: 'reject', label: `Reject ${rejectable.length}`, variant: 'danger', icon: UserX, onClick: () => setModal({ kind: 'reject', ids: rejectable.map(c => c.id) }), why: rejectable.length ? undefined : 'Nobody ticked can be rejected now' },
          { id: 'book', label: 'Book interviews', icon: CalendarClock, onClick: () => setModal({ kind: 'bulkbook', ids: bookable.map(c => c.id) }), why: bookable.length ? undefined : 'Shortlist students first' },
          { id: 'test', label: 'Send test', icon: ClipboardCheck, onClick: () => setModal({ kind: 'bulktest', ids: testable.map(c => c.id) }), why: testable.length ? undefined : 'Only students waiting for a test can get one' },
          ...(selP.length ? [{ id: 'invite', label: `Invite ${selP.length} to apply`, icon: MailPlus, onClick: () => { invite(selP); setSel([]) } }] : []),
        ]} />

      {/* 2.9 drawers */}
      {openRow?.kind === 'cand' && <Dossier id={openRow.id} onClose={() => setOpenId(null)} />}
      {openRow?.kind === 'pool' && <PoolDrawer r={openRow} onClose={() => setOpenId(null)} onInvite={() => invite([openRow])} />}

      {modal?.kind === 'book' && modalC && <SlotModal c={modalC} onClose={() => setModal(null)} />}
      {modal?.kind === 'score' && modalC && <ScoreModal c={modalC} onClose={() => setModal(null)} />}
      {modal?.kind === 'scorecard' && modalC && <ScorecardModal c={modalC} onClose={() => setModal(null)} />}
      {modal?.kind === 'reject' && <RejectModal ids={modal.ids} onClose={() => { setModal(null); setSel([]) }} />}
      {modal?.kind === 'bulkbook' && <BookModal ids={modal.ids} onClose={() => { setModal(null); setSel([]) }} />}
      {modal?.kind === 'bulktest' && <TestModal ids={modal.ids} onClose={() => { setModal(null); setSel([]) }} />}
    </>
  )
}

function cgpaMasked(r: Row) {
  const min = r.role?.bar.minCgpa
  if (min === undefined) return 'Hidden'
  return r.cgpa >= min ? `${min}+ ✓` : `Below ${min}`
}

// ---------- 2.9 pool student drawer (read-only, no contact details) ----------
function PoolDrawer({ r, onClose, onInvite }: { r: Row; onClose: () => void; onInvite: () => void }) {
  const why = r.invited ? 'Already invited to apply' : !r.match.fits ? `Below your bar: ${r.match.reason}` : undefined
  return (
    <Drawer open onClose={onClose} width="max-w-xl"
      title={<div className="flex items-center gap-3"><Avatar name={r.p!.name} size="lg" masked /><div><h2 className="text-lg font-semibold text-slate-900">{r.name}</h2><p className="text-xs text-slate-500">{r.branch} · Batch {r.p!.batch} · Verified on AIVI</p><div className="mt-1 flex gap-1.5">{r.invited ? <Pill tone="sky">Invited to apply</Pill> : <Pill tone="slate">Not applied yet</Pill>}</div></div></div>}
      footer={<div className="flex items-center justify-end gap-2"><span className="mr-auto text-[11px] text-slate-500">{why ?? 'The student gets a one-tap link to apply.'}</span><span title={why}><Button icon={MailPlus} disabled={!!why} onClick={onInvite}>Invite to apply</Button></span></div>}>
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-3">
          <Card className="!p-4"><p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">AES</p><p className={cx('text-2xl font-bold', aesTone(r.aes))}>{r.aes}</p></Card>
          <Card className="!p-4"><p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Match</p><p className="text-2xl font-bold text-slate-900">{r.match.score}</p></Card>
          <Card className="!p-4"><p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Test</p><p className="text-2xl font-bold text-slate-900">{r.test !== undefined ? `${r.test}%` : '—'}</p></Card>
        </div>
        <Card>
          <p className="text-sm font-semibold text-slate-900">{r.match.fits ? 'Why this student fits' : 'Why this student is below your bar'}</p>
          <p className={cx('mt-1 text-[13px]', r.match.fits ? 'text-slate-600' : 'text-red-600')}>{r.match.fits ? r.match.reason : r.match.gaps.join('; ')}</p>
          <dl className="mt-3 grid grid-cols-2 gap-2 text-[13px]">
            <div><dt className="text-[11px] text-slate-500">CGPA</dt><dd className="font-semibold text-slate-700">{cgpaMasked(r)}</dd></div>
            <div><dt className="text-[11px] text-slate-500">Backlogs</dt><dd className="font-semibold text-slate-700">{r.backlogs}</dd></div>
            <div className="col-span-2"><dt className="text-[11px] text-slate-500">Skills</dt><dd className="font-semibold text-slate-700">{r.skills.join(', ')}</dd></div>
          </dl>
        </Card>
        <p className="flex items-center gap-1.5 text-[11px] text-slate-500"><ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />Name and contact details unlock only after the student applies and you shortlist them.</p>
      </div>
    </Drawer>
  )
}

// ---------- modals ----------
const REASONS = ['Below the bar', 'Test score too low', 'Not a fit for the team', 'Position filled']
function RejectModal({ ids, onClose }: { ids: string[]; onClose: () => void }) {
  const { s, update } = useStore()
  const [reason, setReason] = useState(REASONS[0])
  const n = ids.length
  return (
    <Modal open onClose={onClose} title={`Reject ${n} student${n === 1 ? '' : 's'}`} sub="They move to Not moving forward. A polite note goes to each student after 24 hours."
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button variant="danger" icon={UserX} onClick={() => { update(x => ids.reduce((y, cid) => E.reject(y, cid, E.memberName(s, s.me), `Not moving forward: ${reason}`), x), `${n} student${n === 1 ? '' : 's'} moved to Not moving forward`); onClose() }}>Reject {n}</Button></>}>
      <Field label="Reason (only your team sees this)"><select className={inputCls} value={reason} onChange={e => setReason(e.target.value)}>{REASONS.map(r => <option key={r}>{r}</option>)}</select></Field>
    </Modal>
  )
}

function BookModal({ ids, onClose }: { ids: string[]; onClose: () => void }) {
  const { s, update } = useStore()
  const cands = s.candidates.filter(c => ids.includes(c.id))
  const driveIds = [...new Set(cands.map(c => c.driveId))]
  const open = driveIds.flatMap(d => E.openSlots(s, d))
  const n = Math.min(cands.length, open.length)
  const book = () => {
    update(x => cands.reduce((y, c) => {
      const sl = E.openSlots(y, c.driveId)[0]
      return sl ? E.bookSlot(y, c.id, sl.id, E.memberName(y, y.me)) : y
    }, x), `${n} interview${n === 1 ? '' : 's'} booked. Calendar invites and video links sent`)
    onClose()
  }
  return (
    <Modal open onClose={onClose} title="Book interviews" sub="Each student gets the next open panel slot. They can move it themselves from the WhatsApp link."
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><span title={open.length ? undefined : 'No open panel slots left for this drive'}><Button icon={CalendarClock} disabled={!open.length} onClick={book}>Book {n} slot{n === 1 ? '' : 's'}</Button></span></>}>
      <p className="mb-3 text-[13px] text-slate-600">{cands.length} shortlisted student{cands.length === 1 ? '' : 's'} · {open.length} open slot{open.length === 1 ? '' : 's'}</p>
      <div className="space-y-2">
        {open.slice(0, 6).map(sl => (
          <div key={sl.id} className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 p-3">
            <p className="flex items-center gap-1.5 text-[13px] font-semibold text-slate-800"><CalendarClock className="h-4 w-4 text-blue-600" />{fmtDT(sl.at)}</p>
            <p className="text-xs text-slate-500">{sl.round} · {sl.panelIds.map(p => E.memberName(s, p)).join(', ')}</p>
          </div>
        ))}
        {!open.length && <p className="text-sm text-slate-500">No open slots left. Add panel time in My interviews or ask the hiring manager.</p>}
      </div>
    </Modal>
  )
}

const VENDORS = ['AIVI Proctored', 'HackerRank', 'Mettl', 'CodeSignal'] as const
function TestModal({ ids, onClose }: { ids: string[]; onClose: () => void }) {
  const { s, update } = useStore()
  const [vendor, setVendor] = useState<(typeof VENDORS)[number]>('AIVI Proctored')
  const cands = s.candidates.filter(c => ids.includes(c.id))
  const send = () => {
    update(x => E.runAutomations(cands.reduce((y, c) => E.recordScore(y, c.id, c.aes, vendor), x)), `Test sent to ${cands.length} student${cands.length === 1 ? '' : 's'}. Scores came back and the auto-shortlist rule ran`)
    onClose()
  }
  return (
    <Modal open onClose={onClose} title={`Send test to ${cands.length} student${cands.length === 1 ? '' : 's'}`} sub="Each student gets the test link. Scores come back by themselves, then the auto-shortlist rule runs."
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button icon={ClipboardCheck} onClick={send}>Send test</Button></>}>
      <Field label="Test"><select className={inputCls} value={vendor} onChange={e => setVendor(e.target.value as typeof vendor)}>{VENDORS.map(v => <option key={v}>{v}</option>)}</select></Field>
    </Modal>
  )
}

// ---------- 2.10 Interviews view ----------
function InterviewsView({ cid }: { cid: string }) {
  const { s, update } = useStore()
  const [moving, setMoving] = useState<string | null>(null)
  const driveIds = new Set(drivesInScope(s).filter(d => d.collegeId === cid).map(d => d.id))
  const slots = s.slots.filter(sl => driveIds.has(sl.driveId)).sort((a, b) => toMs(a.at) - toMs(b.at))
  const movingC = s.candidates.find(c => c.id === moving)
  return (
    <Card>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div><p className="text-[15px] font-semibold text-slate-900">Interviews at this college</p><p className="text-xs text-slate-500">Booked slots, panel and feedback status. Students pick their own slot from the booking link.</p></div>
        <SourceTag src="HirePro" />
      </div>
      {!slots.length ? (
        <Empty icon={CalendarClock} title="No interview slots yet" sub="Shortlist students and book interviews from the Students view." />
      ) : (
        <div className="divide-y divide-slate-100">
          {slots.map(sl => {
            const c = s.candidates.find(x => x.id === sl.candidateId)
            const past = toMs(sl.at) < toMs(s.now)
            const missing = c ? E.missingScorers(s, c) : []
            const remindWhy = !c ? 'No student booked yet' : !past ? 'The interview has not happened yet' : !missing.length ? 'All scorecards are in' : undefined
            const moveWhy = !c ? 'No student booked yet' : c.stage !== 'slot_booked' ? 'This interview already happened' : !E.openSlots(s, sl.driveId).length ? 'No open slots to move to' : undefined
            return (
              <div key={sl.id} data-slot={sl.id} className="flex flex-wrap items-center gap-3 py-3">
                <div className="w-36 shrink-0"><p className="text-[13px] font-bold text-slate-900">{fmtDate(sl.at)}, {fmtTime(sl.at)}</p><p className="text-[11px] text-slate-500">{sl.round}</p></div>
                <div className="min-w-[180px] flex-1">
                  {c ? <div className="flex items-center gap-2"><Avatar name={c.name} size="sm" masked={!E.piiVisible(c)} /><span className="text-[13px] font-semibold text-slate-800">{E.piiVisible(c) ? c.name : E.maskName(c)}</span><StagePill c={c} /></div> : <span className="text-xs text-slate-400">Open slot, shown in the booking link</span>}
                  <p className="mt-0.5 text-[11px] text-slate-500">Panel: {sl.panelIds.map(p => E.memberName(s, p)).join(', ')}{c && past ? (missing.length ? ` · waiting on ${missing.map(m => E.memberName(s, m)).join(', ')}` : ' · all scorecards in') : ''}</p>
                </div>
                <Pill tone={c ? (past ? 'slate' : 'blue') : 'green'}>{c ? (past ? 'Held' : 'Booked') : 'Open'}</Pill>
                <div className="flex flex-wrap items-center gap-2">
                  {c && <a href={`https://${sl.link}`} target="_blank" rel="noreferrer" className="inline-flex h-8 items-center gap-1 rounded-lg bg-blue-50 px-3 text-xs font-semibold text-blue-700 hover:bg-blue-100"><Video className="h-3.5 w-3.5" />Join call</a>}
                  <span title={remindWhy}><Button size="sm" variant="secondary" icon={BellRing} disabled={!!remindWhy} onClick={() => c && update(x => ({ ...x, candidates: x.candidates.map(y => y.id === c.id ? { ...y, history: [...y.history, { at: x.now, stage: 'note' as const, by: 'Reminder', note: `Scorecard reminder sent to ${missing.map(m => E.memberName(x, m)).join(', ')}` }] } : y) }), `Reminder sent to ${missing.map(m => E.memberName(s, m)).join(', ')}`)}>Remind panel</Button></span>
                  <span title={moveWhy}><Button size="sm" variant="secondary" icon={CalendarClock} disabled={!!moveWhy} onClick={() => c && setMoving(c.id)}>Reschedule</Button></span>
                </div>
              </div>
            )
          })}
        </div>
      )}
      {movingC && <RescheduleModal c={movingC} onClose={() => setMoving(null)} />}
    </Card>
  )
}

function RescheduleModal({ c, onClose }: { c: Candidate; onClose: () => void }) {
  const { s, update } = useStore()
  const open = E.openSlots(s, c.driveId)
  const name = E.piiVisible(c) ? c.name : E.maskName(c)
  return (
    <Modal open onClose={onClose} title={`Reschedule ${name}`} sub="The student and the panel are told about the new time." footer={<Button variant="secondary" onClick={onClose}>Close</Button>}>
      <div className="space-y-2">
        {open.map(sl => (
          <div key={sl.id} className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 p-3">
            <div><p className="text-[13px] font-semibold text-slate-800">{fmtDT(sl.at)}</p><p className="text-xs text-slate-500">{sl.round} · {sl.panelIds.map(p => E.memberName(s, p)).join(', ')}</p></div>
            <Button size="sm" onClick={() => { update(x => E.bookSlot(x, c.id, sl.id, E.memberName(x, x.me)), `Interview moved to ${fmtDT(sl.at)}. Student and panel told`); onClose() }}>Move here</Button>
          </div>
        ))}
        {!open.length && <p className="text-sm text-slate-500">No open slots left for this drive.</p>}
      </div>
    </Modal>
  )
}
