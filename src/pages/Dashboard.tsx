import { useMemo, useState } from 'react'
import {
  Briefcase, School, Users, FileSignature, ArrowRight, ChevronRight, RefreshCw, Plus, CheckCircle2, Circle, ClipboardCheck,
  Clock, Hourglass, Link2, Globe, Webhook, UserPlus, Search, FlaskConical, UsersRound, Palette, Download, Archive, Activity, Sparkles, Inbox,
} from 'lucide-react'
import { useStore, go } from '../store'
import * as E from '../logic/engine'
import { openRoles } from '../logic/match'
import { hoursBetween, relative, toMs } from '../logic/time'
import type { Candidate, Drive, Stage, State } from '../logic/types'
import { Button, Card, CardHead, Kpi, Pill, IconChip, Avatar, Modal, Field, inputCls, Empty, SourceTag, DotChip, cx } from '../components/ui'

// ---------- dashboard helpers (all follow the job picker) ----------

/** Role ids the job picker is showing: one role, or every open role for "All jobs". */
function pickedRoleIds(s: State): string[] {
  return s.activeRoleId === 'all' ? openRoles(s).map(r => r.id) : [s.activeRoleId]
}

const ACTIVE_DRIVE: Drive['status'][] = ['live', 'pending_tpo', 'invited']
const OUT: Stage[] = ['rejected', 'ineligible', 'declined', 'reneged', 'joined']

/** Progress steps. Keys match the college page stage filter (college-<id>~<key>). */
const PROGRESS: { key: 'applied' | 'shortlisted' | 'interview' | 'offered' | 'joined'; label: string; stages: Stage[] | null; tone: string }[] = [
  { key: 'applied', label: 'Applied', stages: null, tone: 'bg-slate-400' },
  { key: 'shortlisted', label: 'Shortlisted', stages: ['shortlisted', 'slot_booked'], tone: 'bg-violet-500' },
  { key: 'interview', label: 'Interview', stages: ['interviewing', 'waitlisted', 'offer_ready'], tone: 'bg-blue-600' },
  { key: 'offered', label: 'Offer', stages: ['offer_sent', 'accepted', 'placed'], tone: 'bg-amber-500' },
  { key: 'joined', label: 'Joined', stages: ['joined'], tone: 'bg-emerald-500' },
]

function dashData(s: State) {
  const roleIds = pickedRoleIds(s)
  const drives = s.drives.filter(d => roleIds.includes(d.roleId))
  const driveIds = new Set(drives.map(d => d.id))
  const cands = s.candidates.filter(c => driveIds.has(c.driveId))
  const inStage = (st: Stage[]) => cands.filter(c => st.includes(c.stage))
  const progress = PROGRESS.map(p => {
    const list = p.stages ? inStage(p.stages) : cands
    return { ...p, n: list.length, colleges: [...new Set(list.map(c => c.collegeId))] }
  })
  const offerReady = inStage(['offer_ready'])
  const toHrms = cands.filter(c => c.stage === 'placed' && !c.hrms?.pushedAt)
  const missing = inStage(['interviewing']).filter(c => E.missingScorers(s, c).length > 0).sort((a, b) => toMs(a.stageAt) - toMs(b.stageAt))
  const pendingTpo = drives.filter(d => d.status === 'pending_tpo' || d.status === 'invited')
  const quietTpo = pendingTpo.filter(d => hoursBetween(d.invitedAt, s.now) >= 48).sort((a, b) => toMs(a.invitedAt) - toMs(b.invitedAt))
  const expiring = inStage(['offer_sent']).filter(c => c.offer && hoursBetween(s.now, c.offer.expiresAt) <= 48).sort((a, b) => toMs(a.offer!.expiresAt) - toMs(b.offer!.expiresAt))
  const activeDrives = drives.filter(d => ACTIVE_DRIVE.includes(d.status))
  return { roleIds, drives, cands, progress, offerReady, toHrms, missing, pendingTpo, quietTpo, expiring, activeDrives }
}

/** One college → its page (optionally filtered); several → the college list. */
function collegeOrList(collegeIds: string[], filter?: string) {
  if (collegeIds.length === 1) return `college-${collegeIds[0]}${filter ? `~${filter}` : ''}`
  return 'drives'
}

/** Most common college among a list of candidates. */
function topCollege(list: Candidate[]): string | undefined {
  const n: Record<string, number> = {}
  for (const c of list) n[c.collegeId] = (n[c.collegeId] ?? 0) + 1
  return Object.entries(n).sort((a, b) => b[1] - a[1])[0]?.[0]
}

/** Paste a TPO magic link: the drive is added and is live at once (the TPO approved it by sending the link). */
function mergeMagicLink(s: State, roleId: string, collegeId: string): State {
  let d = E.inviteColleges(s, roleId, [collegeId])
  const dr = [...d.drives].reverse().find(x => x.roleId === roleId && x.collegeId === collegeId && x.status === 'pending_tpo')
  if (dr) d = E.tpoRespond(d, dr.id, true)
  return d
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
const QA_TONE: Record<string, string> = { blue: 'bg-blue-50 text-blue-600', teal: 'bg-teal-50 text-teal-600', violet: 'bg-violet-50 text-violet-600', amber: 'bg-amber-50 text-amber-600' }

// ---------- page ----------

export function Dashboard() {
  const { s, update, toast } = useStore()
  const D = useMemo(() => dashData(s), [s])
  const role = s.activeRoleId === 'all' ? undefined : E.byId(s.roles, s.activeRoleId)
  const jobName = role ? role.title : 'all open jobs'
  const [merge, setMerge] = useState(false)

  // 1.1 next step: the single most urgent thing
  const next = (() => {
    if (!openRoles(s).length) return { title: 'Post your first role', sub: 'Colleges and students show up once a job is live.', label: 'Post your first role', to: 'roles', icon: Briefcase }
    if (D.offerReady.length) return { title: `${plural(D.offerReady.length, 'student')} ready for an offer`, sub: 'Every panelist has scored them and the average is 4 or more.', label: `Review ${D.offerReady.length} for offer`, to: 'batches', icon: FileSignature }
    if (D.missing.length) return { title: `${plural(D.missing.length, 'interview')} still need a scorecard`, sub: 'Offers wait until every panelist has given feedback.', label: 'Get scorecards', to: `college-${topCollege(D.missing)}~interview`, icon: ClipboardCheck }
    if (D.toHrms.length) return { title: `${plural(D.toHrms.length, 'hire')} ready for your HR system`, sub: 'The college has confirmed them. Send them across to start onboarding.', label: `Send ${D.toHrms.length} to HR system`, to: 'batches', icon: Sparkles }
    if (D.pendingTpo.length) return { title: `${plural(D.pendingTpo.length, 'college')} yet to approve your drive`, sub: 'A short reminder usually gets a reply the same day.', label: 'Remind TPOs', to: D.pendingTpo.length === 1 ? `drive-${D.pendingTpo[0].id}` : 'drives', icon: Hourglass }
    if (role && !D.activeDrives.length) return { title: `No colleges invited for ${role.title} yet`, sub: 'Pick from colleges that already have students who fit.', label: 'Invite colleges', to: 'roles', icon: School }
    return { title: 'You are all caught up', sub: `Find more students who fit ${jobName} across AIVI partner colleges.`, label: 'Find more students', to: 'pool', icon: Search }
  })()

  // 1.2 setup checklist
  const setup = [
    { label: 'Company brand page', done: !!(s.company.banner && s.company.website), to: 'org' },
    { label: 'Add your team', done: s.members.length > 1, to: 'users' },
    { label: 'Post your first role', done: s.roles.length > 0, to: 'roles' },
    { label: 'Invite colleges', done: s.drives.length > 0, to: 'roles' },
  ]
  const setupDone = setup.filter(x => x.done).length

  // 1.4 tiles
  const live = D.drives.filter(d => d.status === 'live')
  const pipeline = D.cands.filter(c => !OUT.includes(c.stage))
  const offersHired = D.cands.filter(c => ['offer_sent', 'accepted', 'placed', 'joined'].includes(c.stage))
  const seats = openRoles(s).filter(r => D.roleIds.includes(r.id)).reduce((a, r) => a + r.headcount, 0)
  const collegeCount = new Set(D.activeDrives.map(d => d.collegeId)).size

  // 1.6 waiting on you, oldest first
  const waiting = ([
    D.offerReady.length ? { key: 'offers', at: D.offerReady.map(c => c.stageAt).sort()[0], icon: FileSignature, tone: 'emerald', title: `Approve ${plural(D.offerReady.length, 'offer')}`, sub: 'Students are scored and ready', to: 'batches' } : null,
    D.missing.length ? { key: 'cards', at: D.missing[0].stageAt, icon: ClipboardCheck, tone: 'orange', title: `${plural(D.missing.length, 'interview scorecard')} missing`, sub: `Remind the panel at ${E.collegeOf(s, D.missing[0].collegeId).short}`, to: `college-${D.missing[0].collegeId}~interview` } : null,
    D.quietTpo.length ? { key: 'tpo', at: D.quietTpo[0].invitedAt, icon: Hourglass, tone: 'amber', title: `TPO quiet for 48 h at ${plural(D.quietTpo.length, 'college')}`, sub: `${E.collegeOf(s, D.quietTpo[0].collegeId).short} was invited ${relative(D.quietTpo[0].invitedAt, s.now)}`, to: 'drives' } : null,
    D.expiring.length ? { key: 'expiry', at: D.expiring[0].offer!.sentAt ?? D.expiring[0].stageAt, icon: Clock, tone: 'rose', title: `${plural(D.expiring.length, 'offer')} ${D.expiring.length === 1 ? 'expires' : 'expire'} in 48 h`, sub: 'Remind the student or give more time', to: 'batches' } : null,
  ].filter(Boolean) as { key: string; at: string; icon: typeof Clock; tone: string; title: string; sub: string; to: string }[])
    .sort((a, b) => toMs(a.at) - toMs(b.at))

  // 1.7 live drives table: live first, then waiting for TPO, newest first; max 5
  const tableRows = [...D.activeDrives].sort((a, b) => (Number(b.status === 'live') - Number(a.status === 'live')) || toMs(b.invitedAt) - toMs(a.invitedAt)).slice(0, 5)

  // 1.8 previous batches
  const closed = s.drives.filter(d => d.status === 'closed').sort((a, b) => toMs(b.invitedAt) - toMs(a.invitedAt))
  const lastClosed = closed[0]
  const hiredOf = (driveId: string) => s.candidates.filter(c => c.driveId === driveId && ['joined', 'placed'].includes(c.stage))
  const lastHired = lastClosed ? hiredOf(lastClosed.id) : []
  const sameBatch = lastClosed ? closed.filter(d => d.batch === lastClosed.batch) : []
  const batchHired = sameBatch.reduce((a, d) => a + hiredOf(d.id).length, 0)

  const exportRoster = () => {
    if (!lastClosed) return
    const col = E.collegeOf(s, lastClosed.collegeId)
    const r = E.byId(s.roles, lastClosed.roleId)
    const rows = [['Name', 'Roll number', 'Branch', 'College', 'Role', 'Batch', 'Status'], ...lastHired.map(c => [c.name, c.roll, c.branch, col.name, r?.title ?? '', String(c.batch), E.STAGE_META[c.stage].label])]
    const csv = rows.map(row => row.map(v => `"${v.replace(/"/g, '""')}"`).join(',')).join('\n')
    try {
      const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
      const a = document.createElement('a'); a.href = url; a.download = `hired-roster-${col.short.replace(/\s+/g, '-').toLowerCase()}-${lastClosed.batch}.csv`
      document.body.appendChild(a); a.click(); a.remove()
      setTimeout(() => { try { URL.revokeObjectURL(url) } catch { /* ignore */ } }, 1000)
      toast(`Hired roster downloaded (${plural(lastHired.length, 'hire')})`)
    } catch {
      toast(`Hired roster is ready (${plural(lastHired.length, 'hire')}), but this browser blocked the download`, 'warn')
    }
  }

  // 1.11 recent activity: link an event to the college it is about when we can tell
  const activity = s.log.slice(0, 10).map(l => {
    const c = s.candidates.find(x => l.text.includes(x.name))
    const col = c ? undefined : s.colleges.find(x => l.text.includes(x.short) || l.text.includes(x.name))
    const to = c ? `college-${c.collegeId}` : col ? `college-${col.id}` : undefined
    return { ...l, to, what: l.rule.replace(/^Rule \d+ · /, '') }
  })
  const openInbox = () => {
    const bell = document.querySelector('button[aria-label="Notifications"]') as HTMLButtonElement | null
    if (bell) bell.click(); else toast('Open the bell at the top to see every event', 'info')
  }

  return (
    <>
      {/* 1.3 header */}
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Dashboard Overview</h1>
            <DotChip tone="green">Verified Partner</DotChip>
          </div>
          <p className="mt-1 text-sm text-slate-500">{s.company.name} · Campus hiring for Batch 2026 across {plural(collegeCount, 'partner college')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" icon={RefreshCw} onClick={() => toast('Numbers synced from colleges and the test partner', 'info')}>Sync</Button>
          <Button icon={Plus} onClick={() => go('roles')}>Post New Role</Button>
        </div>
      </div>

      {/* 1.1 next step */}
      <Card className="mb-6 border-blue-200 bg-gradient-to-r from-blue-50 to-white">
        <div data-testid="next-step" className="flex flex-wrap items-center gap-4">
          <IconChip icon={next.icon} tone="blue" />
          <div className="min-w-0 flex-1">
            <p className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-blue-600">Your next step <SourceTag src="Common practice" /></p>
            <p className="mt-0.5 text-base font-semibold text-slate-900">{next.title}</p>
            <p className="text-[13px] text-slate-500">{next.sub}</p>
          </div>
          <Button icon={ArrowRight} onClick={() => go(next.to)}>{next.label}</Button>
        </div>
      </Card>

      {/* 1.2 setup checklist */}
      {setupDone < setup.length && (
        <Card className="mb-6">
          <div data-testid="setup">
            <CardHead title={<span className="flex flex-wrap items-center gap-2">Finish setting up <SourceTag src="Common practice" /></span>} sub={`${setupDone} of ${setup.length} done. This card hides itself when all four are ticked.`} />
            <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
              {setup.map((x, i) => (
                <button key={x.label} onClick={() => go(x.to)} className={cx('flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left text-[13px] font-medium transition', x.done ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-slate-200 bg-white text-slate-700 hover:border-blue-300')}>
                  {x.done ? <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" /> : <Circle className="h-4 w-4 shrink-0 text-slate-300" />}
                  <span className="flex-1">{i + 1}. {x.label}</span>
                  {!x.done && <ChevronRight className="h-4 w-4 text-slate-300" />}
                </button>
              ))}
            </div>
          </div>
        </Card>
      )}

      {/* 1.4 tiles */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Published Job Roles" value={openRoles(s).length} sub={`${plural(seats, 'seat')} to fill${role ? ' for this job' : ''}`} icon={Briefcase} tone="blue" onClick={() => go('roles')} />
        <Kpi label="Approved Campus Drives" value={live.length} sub={`${D.pendingTpo.length} waiting for TPO`} icon={School} tone="emerald" onClick={() => go('drives')} />
        <Kpi label="Total Applicant Pipeline" value={pipeline.length} sub={`${D.cands.length} applied in total`} icon={Users} tone="violet" onClick={() => go(collegeOrList([...new Set(pipeline.map(c => c.collegeId))]))} />
        <Kpi label="Offers & Hired" value={offersHired.length} sub={`${D.cands.filter(c => c.stage === 'joined').length} joined so far`} icon={FileSignature} tone="amber" onClick={() => go('batches')} />
      </div>

      {/* 1.5 hiring progress bar */}
      <Card className="mt-6">
        <CardHead title={<span className="flex flex-wrap items-center gap-2">Hiring progress <SourceTag src="Superset" /></span>} sub={`Students at each step for ${jobName}. Click a step to see who is there.`} right={<Pill tone="blue">{role ? role.title : 'All jobs'}</Pill>} />
        <div data-testid="progress" className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {D.progress.map((p, i) => {
            const max = D.progress[0].n || 1
            const to = p.n ? collegeOrList(p.colleges, p.key) : 'drives'
            const tip = !p.n ? 'Nobody at this step yet. Opens the college list'
              : p.colleges.length === 1 ? `Open ${E.collegeOf(s, p.colleges[0]).short}, showing ${p.label}`
              : `Open the college list (${plural(p.colleges.length, 'college')})`
            return (
              <button key={p.key} data-stage={p.key} onClick={() => go(to)} title={tip} className="rounded-xl border border-slate-200 p-3 text-left transition hover:border-blue-300 hover:bg-blue-50/40">
                <p className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500">{p.label}{i < D.progress.length - 1 && <ArrowRight className="h-3 w-3 text-slate-300" />}</p>
                <p data-count className="mt-1 text-2xl font-bold text-slate-900">{p.n}</p>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100"><div className={cx('h-full rounded-full', p.tone)} style={{ width: `${Math.round((p.n / max) * 100)}%` }} /></div>
              </button>
            )
          })}
        </div>
      </Card>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        {/* 1.7 live campus drives */}
        <Card className="xl:col-span-2" pad={false}>
          <div data-testid="live-drives">
            <div className="flex items-center justify-between gap-3 px-5 pb-3 pt-5">
              <div><h3 className="text-[15px] font-semibold text-slate-900">Live campus drives</h3><p className="mt-0.5 text-xs text-slate-500">Drives for {jobName}</p></div>
              <button onClick={() => go('drives')} className="inline-flex items-center gap-1 text-[13px] font-semibold text-blue-600 hover:text-blue-700">View all drives <ChevronRight className="h-4 w-4" /></button>
            </div>
            {tableRows.length ? (
              <table className="w-full text-[13px]">
                <thead><tr className="border-y border-slate-100 bg-slate-50/60 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-500"><th className="px-5 py-2">College &amp; role</th><th className="px-3 py-2">TPO status</th><th className="px-5 py-2 text-right">Action</th></tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {tableRows.map(d => {
                    const col = E.collegeOf(s, d.collegeId)
                    const r = E.byId(s.roles, d.roleId)
                    const isLive = d.status === 'live'
                    return (
                      <tr key={d.id}>
                        <td className="px-5 py-3"><div className="flex items-center gap-3"><Avatar name={col.short} /><div className="min-w-0"><p className="truncate font-semibold text-slate-900">{col.name}</p><p className="truncate text-xs text-slate-500">{r?.title} · Batch {d.batch}</p></div></div></td>
                        <td className="px-3 py-3">{isLive ? <Pill tone="green">TPO approved</Pill> : <Pill tone="amber">Pending approval</Pill>}</td>
                        <td className="px-5 py-3 text-right">
                          <button onClick={() => go(isLive ? `college-${d.collegeId}` : `drive-${d.id}`)} className="inline-flex h-8 items-center gap-1 whitespace-nowrap rounded-lg bg-blue-50 px-3 text-xs font-semibold text-blue-700 hover:bg-blue-100">{isLive ? 'Open workbench' : 'View drive'}</button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            ) : (
              <div className="px-5 pb-5">
                <Empty icon={School} title={`No drives for ${jobName} yet`} sub="Invite colleges from Roles & College Discovery." />
                <div className="mt-3 flex justify-center"><Button variant="secondary" size="sm" onClick={() => go('roles')}>Invite colleges</Button></div>
              </div>
            )}
          </div>
        </Card>

        {/* 1.6 waiting on you */}
        <Card>
          <CardHead title={<span className="flex flex-wrap items-center gap-2">Waiting on you <SourceTag src="Common practice" /></span>} sub="Oldest first. Click to go where you act." />
          {waiting.length ? (
            <div className="divide-y divide-slate-100">
              {waiting.map(w => (
                <button key={w.key} onClick={() => go(w.to)} className="flex w-full items-center gap-3 py-3 text-left hover:bg-slate-50">
                  <IconChip icon={w.icon} tone={w.tone} size="sm" />
                  <span className="min-w-0 flex-1"><span className="block text-[13px] font-semibold text-slate-800">{w.title}</span><span className="block truncate text-xs text-slate-500">{w.sub}</span></span>
                  <ChevronRight className="h-4 w-4 text-slate-300" />
                </button>
              ))}
            </div>
          ) : <Empty icon={CheckCircle2} title="Nothing is waiting on you" sub="New tasks show up here as students move." />}
        </Card>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        {/* 1.8 previous batches */}
        <Card>
          <CardHead title="Previous batches" sub="Your last closed drive" icon={Archive} tone="slate" />
          {lastClosed ? (
            <>
              <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
                <Avatar name={E.collegeOf(s, lastClosed.collegeId).short} />
                <div className="min-w-0 flex-1"><p className="truncate text-[13px] font-semibold text-slate-900">{E.collegeOf(s, lastClosed.collegeId).name}</p><p className="truncate text-xs text-slate-500">{E.byId(s.roles, lastClosed.roleId)?.title} · Batch {lastClosed.batch}</p></div>
                <div className="text-right"><p className="text-xl font-bold text-slate-900">{lastHired.length}</p><p className="text-[11px] text-slate-500">hired</p></div>
              </div>
              <p className="mt-2 text-xs text-slate-500">Batch {lastClosed.batch}: {plural(batchHired, 'hire')} across {plural(sameBatch.length, 'college')}.</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button variant="secondary" size="sm" icon={Download} onClick={exportRoster} disabled={!lastHired.length} title={lastHired.length ? 'Download a CSV of everyone hired from this drive' : 'Nobody was hired from this drive'}>Export hired roster CSV</Button>
                <Button variant="ghost" size="sm" onClick={() => go('batches')}>All batches</Button>
              </div>
            </>
          ) : <Empty icon={Archive} title="No closed drives yet" sub="Finished drives show up here with their hires." />}
        </Card>

        {/* 1.9 quick actions */}
        <Card>
          <CardHead title="Quick actions" sub="Shortcuts to common jobs" />
          <div className="divide-y divide-slate-100">
            {[
              { label: 'Merge college magic link', sub: 'Paste a link a TPO sent you', icon: Link2, tone: 'blue', run: () => setMerge(true) },
              { label: 'Invite external college', sub: 'A college outside the AIVI network', icon: Globe, tone: 'teal', run: () => go('roles') },
              { label: 'Configure ATS webhook', sub: 'Send hires to your ATS', icon: Webhook, tone: 'violet', run: () => go('ats') },
              { label: 'Add team user', sub: 'Recruiters and panelists', icon: UserPlus, tone: 'amber', run: () => go('users') },
            ].map(q => (
              <button key={q.label} onClick={q.run} className="flex w-full items-center gap-3 py-2.5 text-left hover:bg-slate-50">
                <span className={cx('grid h-8 w-8 shrink-0 place-items-center rounded-full', QA_TONE[q.tone])}><q.icon className="h-4 w-4" /></span>
                <span className="min-w-0 flex-1"><span className="block text-[13px] font-semibold text-slate-800">{q.label}</span><span className="block truncate text-xs text-slate-500">{q.sub}</span></span>
                <ChevronRight className="h-4 w-4 text-slate-300" />
              </button>
            ))}
          </div>
        </Card>

        {/* 1.11 recent activity */}
        <Card>
          <CardHead title={<span className="flex flex-wrap items-center gap-2">Recent activity <SourceTag src="Common practice" /></span>} sub="Last 10 events" right={<Button variant="ghost" size="sm" icon={Inbox} onClick={openInbox}>See all</Button>} />
          {activity.length ? (
            <ul data-testid="activity" className="divide-y divide-slate-100">
              {activity.map(a => {
                const body = <><span className="block text-[13px] text-slate-700">{a.text}</span><span className="block text-[11px] text-slate-400">{a.what} · {relative(a.at, s.now)}</span></>
                return <li key={a.id}>{a.to ? <button onClick={() => go(a.to!)} className="block w-full py-2.5 text-left hover:bg-slate-50">{body}</button> : <div className="py-2.5">{body}</div>}</li>
              })}
            </ul>
          ) : <div data-testid="activity"><Empty icon={Activity} title="No activity yet" sub="Every change you or a rule makes is listed here." /></div>}
        </Card>
      </div>

      {/* 1.10 workspace shortcuts */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Candidate screening', sub: 'Colleges and their students', icon: Search, tone: 'blue', to: 'drives' },
          { label: 'Assessment partner', sub: 'Tests and score imports', icon: FlaskConical, tone: 'violet', to: 'ats' },
          { label: 'Team & panelists', sub: 'Who can see and do what', icon: UsersRound, tone: 'emerald', to: 'users' },
          { label: 'Organization branding', sub: 'Logo, banner and brand page', icon: Palette, tone: 'amber', to: 'org' },
        ].map(t => (
          <button key={t.label} onClick={() => go(t.to)} className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-left transition hover:border-blue-300">
            <IconChip icon={t.icon} tone={t.tone} />
            <span className="min-w-0 flex-1"><span className="block text-[13px] font-semibold text-slate-900">{t.label}</span><span className="block truncate text-xs text-slate-500">{t.sub}</span></span>
            <ChevronRight className="h-4 w-4 text-slate-300" />
          </button>
        ))}
      </div>

      {merge && <MergeModal onClose={() => setMerge(false)} onMerge={(roleId, cid) => {
        update(x => mergeMagicLink(x, roleId, cid), `${E.collegeOf(s, cid).short} added under Direct TPO Links. The drive is live`)
        setMerge(false)
      }} />}
    </>
  )
}

function MergeModal({ onClose, onMerge }: { onClose: () => void; onMerge: (roleId: string, collegeId: string) => void }) {
  const { s } = useStore()
  const roles = openRoles(s)
  const [link, setLink] = useState('')
  const [roleId, setRoleId] = useState(s.activeRoleId === 'all' ? roles[0]?.id ?? '' : s.activeRoleId)
  const [cid, setCid] = useState('')
  const free = s.colleges.filter(c => !s.drives.some(d => d.roleId === roleId && d.collegeId === c.id && ACTIVE_DRIVE.includes(d.status)))
  const college = free.find(c => c.id === cid) ?? free[0]
  const okLink = /^https:\/\/\S+\.\S+/.test(link.trim())
  const why = !roleId ? 'Post a role first' : !okLink ? 'Paste the full link the TPO sent you (it starts with https://)' : !college ? 'Every college already has a drive for this job' : ''
  return (
    <Modal open onClose={onClose} title="Merge college magic link" sub="A TPO can send you a link that already approves a drive. Paste it here."
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button disabled={!!why} title={why || 'Add this drive'} onClick={() => college && onMerge(roleId, college.id)}>Merge link</Button></>}>
      <div className="space-y-3">
        <Field label="TPO link" hint="Example: https://campusos-demo.ac.in/join/abc123">
          <input className={inputCls} value={link} onChange={e => setLink(e.target.value)} placeholder="https://" />
        </Field>
        <Field label="Job">
          <select className={inputCls} value={roleId} onChange={e => { setRoleId(e.target.value); setCid('') }}>{roles.map(r => <option key={r.id} value={r.id}>{r.title}</option>)}</select>
        </Field>
        <Field label="College">
          <select className={inputCls} value={college?.id ?? ''} onChange={e => setCid(e.target.value)} disabled={!free.length}>
            {free.map(c => <option key={c.id} value={c.id}>{c.name}{c.partner ? '' : ' (outside AIVI network)'}</option>)}
          </select>
        </Field>
        {why && <p className="text-xs text-slate-500">{why}</p>}
      </div>
    </Modal>
  )
}
