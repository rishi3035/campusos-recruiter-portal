// 5. Roles & College Discovery (5.1–5.5) and Role details.
import { useMemo, useState } from 'react'
import {
  ArrowLeft, Briefcase, Building2, CheckSquare, Download, Globe2, Lock, Mail, Plus, Send, ShieldCheck, Square, TrendingDown, TrendingUp, Users, Workflow, XCircle,
} from 'lucide-react'
import { useStore, go } from '../store'
import * as E from '../logic/engine'
import { activeRole, openRoles } from '../logic/match'
import type { DriveStatus, Requisition, Role, RoleDraftSaved, State } from '../logic/types'
import { fmtDate, relative } from '../logic/time'
import { Avatar, Bar, Button, Card, CardHead, DotChip, Empty, Field, Pill, SourceTag, cx, inputCls, lpa } from '../components/ui'
import { PostRole } from '../components/PostRole'

const TH = 'py-2 pr-3 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-500'
const LIGHT_BTN = 'inline-flex h-8 items-center gap-1.5 rounded-lg bg-blue-50 px-3 text-xs font-semibold text-blue-700 hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-50'

const DRIVE_PILL: Record<DriveStatus, { label: string; tone: 'green' | 'amber' | 'red' | 'slate' | 'blue' }> = {
  live: { label: 'TPO approved', tone: 'green' },
  pending_tpo: { label: 'Pending approval', tone: 'amber' },
  invited: { label: 'Invited', tone: 'blue' },
  draft: { label: 'Draft', tone: 'slate' },
  declined: { label: 'Declined', tone: 'red' },
  closed: { label: 'Closed', tone: 'slate' },
  paused: { label: 'Paused', tone: 'slate' },
}

/** Live (not declined) drive for a role at a college. */
const driveFor = (s: State, roleId: string, collegeId: string) => s.drives.find(d => d.roleId === roleId && d.collegeId === collegeId && d.status !== 'declined')
const invitedCount = (s: State, roleId: string) => s.drives.filter(d => d.roleId === roleId && d.status !== 'declined').length

export function barInWords(r: Role): string {
  const b = r.bar
  return `${b.branches.join(', ')} students of batch ${b.batch} with CGPA ${b.minCgpa} or more, ${b.maxBacklogs === 0 ? 'no backlogs' : `at most ${b.maxBacklogs} backlogs`} and AES ${b.minAes} or more. A test score of ${r.testCutoff}% or more gets them shortlisted.`
}

function Spark({ data, w = 72, h = 22 }: { data: number[]; w?: number; h?: number }) {
  if (data.length < 2) return null
  const min = Math.min(...data), max = Math.max(...data), span = max - min || 1
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * w},${h - ((v - min) / span) * (h - 4) - 2}`).join(' ')
  const up = data[data.length - 1] >= data[0]
  return <svg width={w} height={h} className="overflow-visible" aria-hidden><polyline points={pts} fill="none" stroke={up ? '#059669' : '#d97706'} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" /></svg>
}

const scrollTo = (id: string) => { try { document.getElementById(id)?.scrollIntoView?.({ behavior: 'smooth', block: 'start' }) } catch { /* old browsers */ } }

export function Roles() {
  const { s, update, toast } = useStore()
  const [posting, setPosting] = useState<{ req?: Requisition; draft?: RoleDraftSaved } | null>(null)
  const [showReqs, setShowReqs] = useState(false)
  const open = openRoles(s)
  const approved = s.requisitions.filter(r => r.status === 'approved')

  const importHrms = () => {
    setShowReqs(true)
    toast(approved.length ? `${s.company.hrms} synced: ${approved.length} approved requisition${approved.length > 1 ? 's' : ''} waiting for a role` : `${s.company.hrms} synced: nothing new to post`, 'info')
    setTimeout(() => scrollTo('hrms-reqs'), 0)
  }

  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2"><h1 className="text-2xl font-bold tracking-tight text-slate-900">Roles & College Discovery</h1><DotChip>{open.length} open role{open.length === 1 ? '' : 's'}</DotChip></div>
          <p className="mt-1 text-sm text-slate-500">Post a job, set who can apply, then pick the colleges with the most students who fit.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" icon={Globe2} onClick={() => scrollTo('outreach')}>Invite External College</Button>
          <Button variant="secondary" icon={Download} onClick={importHrms}>Import from HRMS</Button>
          <Button icon={Plus} onClick={() => setPosting({})}>Post New Role</Button>
        </div>
      </div>

      {(s.roleDrafts?.length ?? 0) > 0 && (
        <Card className="mb-6">
          <CardHead title={<span className="flex flex-wrap items-center gap-2">Drafts <SourceTag src="Naukri Campus" /></span>} sub="Roles you started but have not published. Students and colleges can't see these." />
          <ul className="divide-y divide-slate-100">{s.roleDrafts!.map(dr => (
            <li key={dr.id} className="flex flex-wrap items-center gap-3 py-2.5">
              <span className="min-w-0 flex-1"><b className="block truncate text-[13px] text-slate-800">{dr.title}</b><span className="text-[11px] text-slate-500">Saved {relative(dr.at, s.now)} · step {Number(dr.data.step) || 1} of 3</span></span>
              <Button size="sm" aria-label={`Continue ${dr.title}`} onClick={() => setPosting({ draft: dr })}>Continue</Button>
              <Button size="sm" variant="ghost" aria-label={`Delete draft ${dr.title}`} onClick={() => update(x => E.deleteRoleDraft(x, dr.id), `Draft "${dr.title}" deleted`)}>Delete</Button>
            </li>
          ))}</ul>
        </Card>
      )}

      {showReqs && <HrmsRequisitions reqs={approved} onPost={r => setPosting({ req: r })} onHide={() => setShowReqs(false)} />}

      <Requisitions onInvite={id => { if (s.activeRoleId !== id) update(x => E.setActiveRole(x, id)); scrollTo('directory') }} onPost={() => setPosting({})} />
      <Directory />
      <Outreach />

      <PostRole key={posting?.draft?.id ?? 'new'} open={!!posting} req={posting?.req} draft={posting?.draft} onClose={() => setPosting(null)} />
    </>
  )
}

function HrmsRequisitions({ reqs, onPost, onHide }: { reqs: Requisition[]; onPost: (r: Requisition) => void; onHide: () => void }) {
  const { s } = useStore()
  return (
    <div id="hrms-reqs">
      <Card className="mb-6">
        <CardHead title={`Approved requisitions from ${s.company.hrms}`} sub="Headcount your leaders already approved. Post a role from any of them in three steps." icon={Workflow} tone="orange" right={<Button size="sm" variant="ghost" onClick={onHide}>Hide</Button>} />
        {reqs.length === 0 ? <Empty icon={CheckSquare} title="Every approved requisition already has a role" sub="New approvals show up here after the next sync." /> : (
          <div className="divide-y divide-slate-100">
            {reqs.map(r => (
              <div key={r.id} className="flex flex-wrap items-center gap-3 py-3">
                <Avatar name={r.title} />
                <div className="min-w-0 flex-1"><p className="truncate text-[13px] font-semibold text-slate-800">{r.title}</p><p className="text-xs text-slate-500">{r.team} · {r.headcount} to hire · budget ₹{r.budgetLpa} L · approved {fmtDate(r.approvedAt)} by {r.approvedBy}</p></div>
                <Pill tone="amber">Needs a role</Pill>
                <button className={LIGHT_BTN} onClick={() => onPost(r)}><Plus className="h-3.5 w-3.5" />Post role</button>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  )
}

// ---------- 5.3 ----------
function Requisitions({ onInvite, onPost }: { onInvite: (roleId: string) => void; onPost: () => void }) {
  const { s } = useStore()
  const rows = [...s.roles].sort((a, b) => Number(b.status === 'open') - Number(a.status === 'open'))
  return (
    <Card className="mb-6">
      <CardHead title="Published job requisitions" sub="Every job you posted. Click a row to see its details." icon={Briefcase} />
      {rows.length === 0 ? <div className="space-y-3"><Empty icon={Briefcase} title="No roles yet" sub="Post your first role to start inviting colleges." /><div className="text-center"><Button icon={Plus} onClick={onPost}>Post New Role</Button></div></div> : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-[13px]">
            <thead><tr className="border-b border-slate-200"><th className={TH}>Role</th><th className={TH}>Requisition</th><th className={TH}>Headcount</th><th className={TH}>Filled</th><th className={TH}>Status</th><th className={TH}>Colleges invited</th><th className={TH} /></tr></thead>
            <tbody>
              {rows.map(r => {
                const filled = E.acceptedCount(s, r.id)
                return (
                  <tr key={r.id} onClick={() => go(`role-${r.id}`)} className="cursor-pointer border-b border-slate-100 last:border-0 hover:bg-slate-50">
                    <td className="py-3 pr-3"><div className="flex items-center gap-3"><Avatar name={r.title} /><div className="min-w-0"><a href={`#role-${r.id}`} onClick={e => e.stopPropagation()} className="block truncate font-semibold text-slate-900 hover:text-blue-700">{r.title}</a><p className="truncate text-xs text-slate-500">{r.team} · {r.location} · {lpa(r.ctcMin)}–{r.ctcMax} LPA</p></div></div></td>
                    <td className="pr-3 text-slate-600">{r.reqId}</td>
                    <td className="pr-3 font-semibold text-slate-800">{r.headcount}</td>
                    <td className="pr-3"><div className="w-24"><p className="mb-1 text-xs font-semibold text-slate-700">{filled} of {r.headcount}</p><Bar value={filled} max={r.headcount} tone="bg-emerald-500" /></div></td>
                    <td className="pr-3">{r.status === 'open' ? <Pill tone="green">Open</Pill> : <Pill tone="slate">Closed</Pill>}</td>
                    <td className="pr-3 text-slate-700">{invitedCount(s, r.id)}</td>
                    <td className="text-right">
                      <button className={LIGHT_BTN} disabled={r.status !== 'open'} title={r.status !== 'open' ? 'This role is closed. Reopen it to invite colleges.' : undefined} onClick={e => { e.stopPropagation(); onInvite(r.id) }}>Invite colleges</button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  )
}

// ---------- 5.4 ----------
function Directory() {
  const { s, update } = useStore()
  const role = activeRole(s) ?? openRoles(s)[0]
  const [sel, setSel] = useState<string[]>([])
  const rows = useMemo(() => role ? s.colleges.filter(c => c.partner).map(c => {
    const r = E.readiness(c, role)
    const pct = c.verifiedProfiles ? Math.round(100 * r.match / c.verifiedProfiles) : 0
    const t = c.mockTrend
    return { c, r, pct, trend: t[t.length - 1] - t[0], drive: driveFor(s, role.id, c.id) }
  }).sort((a, b) => b.r.match - a.r.match) : [], [s, role])

  if (!role) return (
    <div id="directory"><Card className="mb-6"><CardHead title="Partner campus readiness directory" icon={Building2} /><Empty icon={Building2} title="No open job" sub="Post a role first, then come back to pick colleges." /></Card></div>
  )
  const free = rows.filter(x => !x.drive).map(x => x.c.id)
  const matching = rows.filter(x => !x.drive && x.r.match >= 20).map(x => x.c.id)
  const invite = (ids: string[]) => {
    if (!ids.length) return
    update(x => E.inviteColleges(x, role.id, ids), ids.length === 1 ? `Invite sent to the ${E.collegeOf(s, ids[0]).short} TPO for ${role.title}` : `Invites sent to ${ids.length} TPOs for ${role.title}`)
    setSel(x => x.filter(id => !ids.includes(id)))
  }
  const toggle = (id: string) => setSel(x => x.includes(id) ? x.filter(y => y !== id) : [...x, id])
  const selFree = sel.filter(id => free.includes(id))

  return (
    <div id="directory">
      <Card className="mb-6">
        <CardHead title={<span className="flex flex-wrap items-center gap-2">Partner campus readiness directory <SourceTag src="Superset" /></span>} sub={<>For <b className="text-slate-700">{role.title}</b>{s.activeRoleId === 'all' && ' (pick a job at the top to change)'}. Verified students only; names stay hidden until shortlist.</>} icon={Building2} tone="emerald"
          right={<div className="flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" disabled={!matching.length} title={matching.length ? 'Invites every college with 20 or more students who fit' : 'Every matching college is already invited'} onClick={() => invite(matching)}>Invite all matching</Button>
            <Button size="sm" icon={Send} disabled={!selFree.length} title={selFree.length ? undefined : 'Tick colleges first'} onClick={() => invite(selFree)}>Invite selected ({selFree.length})</Button>
          </div>} />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-[13px]">
            <thead><tr className="border-b border-slate-200"><th className={cx(TH, 'w-8')} /><th className={TH}>College</th><th className={TH}>Verified profiles</th><th className={TH}>Above your bar</th><th className={TH}>Ready (AES 80+)</th><th className={TH}>Trend</th><th className={TH}>Status</th><th className={TH} /></tr></thead>
            <tbody>
              {rows.map(({ c, r, pct, trend, drive }) => {
                const on = sel.includes(c.id)
                return (
                  <tr key={c.id} className="border-b border-slate-100 last:border-0">
                    <td className="py-3 pr-2">{drive ? <CheckSquare className="h-4 w-4 text-slate-300" aria-hidden /> : <button aria-label={`Tick ${c.short}`} aria-pressed={on} onClick={() => toggle(c.id)} className="text-blue-600">{on ? <CheckSquare className="h-4 w-4" /> : <Square className="h-4 w-4 text-slate-300" />}</button>}</td>
                    <td className="py-3 pr-3"><div className="flex items-center gap-3"><Avatar name={c.name} /><div className="min-w-0"><p className="truncate font-semibold text-slate-900">{c.name}</p><p className="truncate text-xs text-slate-500">{c.city} · TPO {c.tpo.name}</p></div></div></td>
                    <td className="pr-3 font-semibold text-slate-800">{c.verifiedProfiles}</td>
                    <td className="pr-3"><div className="w-28"><p className="mb-1 text-xs"><b className="text-slate-800">{pct}%</b> <span className="text-slate-500">· {r.match} students</span></p><Bar value={pct} tone="bg-blue-500" /></div></td>
                    <td className="pr-3 font-semibold text-emerald-700">{r.ready}</td>
                    <td className="pr-3"><div className="flex items-center gap-2"><Spark data={c.mockTrend} /><span className={cx('flex items-center gap-0.5 text-xs font-semibold', trend >= 0 ? 'text-emerald-600' : 'text-amber-600')}>{trend >= 0 ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}{trend >= 0 ? '+' : ''}{trend}</span></div></td>
                    <td className="pr-3">{drive ? <Pill tone={DRIVE_PILL[drive.status].tone}>{DRIVE_PILL[drive.status].label}</Pill> : <Pill tone="slate">Not invited</Pill>}</td>
                    <td className="text-right">{drive
                      ? <button className={LIGHT_BTN} onClick={() => go(`drive-${drive.id}`)}>Open drive</button>
                      : <button className={LIGHT_BTN} disabled={r.match === 0} title={r.match === 0 ? 'No verified student here fits this bar yet' : undefined} onClick={() => invite([c.id])}><Send className="h-3.5 w-3.5" />Invite</button>}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-[11px] text-slate-500">Trend is the change in average mock-test AES over the last 6 months.</p>
      </Card>
    </div>
  )
}

// ---------- 5.5 ----------
const DEMO_EMAIL = /^[^\s@]+@[^\s@]+-demo\.ac\.in$/i

function Outreach() {
  const { s, toast } = useStore()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')
  const [sent, setSent] = useState<{ name: string; email: string }[]>([])
  const external = s.colleges.filter(c => !c.partner)
  const placeholder = `Hello, ${s.company.name} would like to run a campus drive for Batch 2026 at your college. Students apply with a verified CampusOS profile.`

  const send = () => {
    if (!name.trim()) { setErr('Type the college name.'); return }
    if (!DEMO_EMAIL.test(email.trim())) { setErr('Use the TPO’s college email ending in -demo.ac.in (for example tpo@college-demo.ac.in). This demo only uses made-up addresses.'); return }
    setErr('')
    setSent(x => [{ name: name.trim(), email: email.trim() }, ...x])
    setName(''); setEmail(''); setMsg('')
    toast('Invite sent to TPO')
  }

  return (
    <div id="outreach">
      <Card>
        <CardHead title="External college outreach" sub="Colleges outside the AIVI network. The TPO gets a free join link so students apply with verified profiles. Nothing really leaves this demo." icon={Globe2} tone="violet" />
        <div className="grid gap-6 lg:grid-cols-5">
          <div className="space-y-3 lg:col-span-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="College name"><input aria-label="College name" className={inputCls} placeholder="e.g. Example Institute of Technology" value={name} onChange={e => { setName(e.target.value); setErr('') }} /></Field>
              <Field label="TPO email"><input aria-label="TPO email" type="email" className={inputCls} placeholder="tpo@college-demo.ac.in" value={email} onChange={e => { setEmail(e.target.value); setErr('') }} /></Field>
            </div>
            <Field label="Message (optional)"><textarea aria-label="Message" rows={3} className={cx(inputCls, 'h-auto py-2')} placeholder={placeholder} value={msg} onChange={e => setMsg(e.target.value)} /></Field>
            {err && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">{err}</p>}
            <div className="flex flex-wrap items-center gap-3"><Button icon={Mail} onClick={send}>Send invite</Button><span className="flex items-center gap-1 text-[11px] text-slate-500"><ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />Only -demo.ac.in addresses in this demo</span></div>
          </div>
          <div className="lg:col-span-2">
            <p className="mb-2 text-xs font-semibold text-slate-600">Outside colleges you contacted</p>
            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
              {sent.map((x, i) => <div key={i} className="flex items-center gap-3 px-3 py-2.5"><Avatar name={x.name} size="sm" /><div className="min-w-0 flex-1"><p className="truncate text-[13px] font-semibold text-slate-800">{x.name}</p><p className="truncate text-[11px] text-slate-500">{x.email}</p></div><Pill tone="blue">Invite sent</Pill></div>)}
              {external.map(c => {
                const d = s.drives.find(x => x.collegeId === c.id)
                return <div key={c.id} className="flex items-center gap-3 px-3 py-2.5"><Avatar name={c.name} size="sm" /><div className="min-w-0 flex-1"><p className="truncate text-[13px] font-semibold text-slate-800">{c.name}</p><p className="truncate text-[11px] text-slate-500">{c.city} · TPO {c.tpo.name}</p></div>{d ? <Pill tone={DRIVE_PILL[d.status].tone}>{DRIVE_PILL[d.status].label}</Pill> : <Pill tone="slate">Not invited</Pill>}</div>
              })}
              {!sent.length && !external.length && <p className="px-3 py-4 text-center text-xs text-slate-500">None yet. Fill the form to invite one.</p>}
            </div>
          </div>
        </div>
      </Card>
    </div>
  )
}

// ---------- Role details ----------
export function RoleDetail({ id }: { id: string }) {
  const { s, update } = useStore()
  const r = s.roles.find(x => x.id === id)
  if (!r) return (
    <>
      <h1 className="mb-4 text-2xl font-bold text-slate-900">Role not found</h1>
      <Card><Empty icon={Briefcase} title="This role does not exist any more" sub="Go back to the list of roles." /><div className="mt-3 text-center"><Button variant="secondary" icon={ArrowLeft} onClick={() => go('roles')}>All roles</Button></div></Card>
    </>
  )
  const drives = s.drives.filter(d => d.roleId === r.id)
  const cands = s.candidates.filter(c => drives.some(d => d.id === c.driveId))
  const funnel = E.funnelCounts(cands)
  const top = Math.max(1, funnel[0]?.n ?? 1)
  const filled = E.acceptedCount(s, r.id)
  const isOpen = r.status === 'open'

  const close = () => update(x => {
    const d = E.clone(x)
    const role = d.roles.find(y => y.id === id)!
    role.status = 'closed'; role.closedAt = d.now
    E.log(d, 'Role closed', `${role.title} closed by ${E.memberName(d, d.me)}`)
    if (d.activeRoleId === id) d.activeRoleId = d.roles.find(y => y.status === 'open')?.id ?? 'all'
    return d
  }, `${r.title} closed. Students can no longer apply.`)
  const reopen = () => update(x => {
    const d = E.clone(x)
    const role = d.roles.find(y => y.id === id)!
    role.status = 'open'; delete role.closedAt
    E.log(d, 'Role reopened', `${role.title} reopened by ${E.memberName(d, d.me)}`)
    return d
  }, `${r.title} is open again`)
  const pick = (route: string) => { update(x => E.setActiveRole(x, r.id)); go(route) }

  return (
    <>
      <button onClick={() => go('roles')} className="mb-3 inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-800"><ArrowLeft className="h-3.5 w-3.5" />All roles</button>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2"><h1 className="text-2xl font-bold tracking-tight text-slate-900">{r.title}</h1>{isOpen ? <DotChip tone="green">Open</DotChip> : <DotChip tone="amber">Closed {fmtDate(r.closedAt)}</DotChip>}</div>
          <p className="mt-1 text-sm text-slate-500">{r.team} · {r.location} · {lpa(r.ctcMin)}–{r.ctcMax} LPA · hiring manager {E.memberName(s, r.hiringManagerId)}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {isOpen
            ? <Button variant="danger" icon={XCircle} onClick={close}>Close role</Button>
            : <Button variant="secondary" onClick={reopen}>Reopen role</Button>}
          <Button variant="secondary" icon={Send} disabled={!isOpen} title={isOpen ? undefined : 'Reopen the role to invite colleges'} onClick={() => pick('roles')}>Invite colleges</Button>
          <Button icon={Users} disabled={!isOpen} title={isOpen ? undefined : 'This role is closed. Reopen it to see its students by college.'} onClick={() => pick('drives')}>See students</Button>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <Card>
            <CardHead title="Who can apply" sub="Set once. Every college, test and automatic rule uses it." icon={Lock} tone="indigo" />
            <p className="rounded-xl bg-slate-50 px-4 py-3 text-[13px] leading-relaxed text-slate-700">{barInWords(r)}</p>
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {([['People to hire', r.headcount], ['Hired so far', filled], ['Colleges invited', invitedCount(s, r.id)], ['Applicants', cands.length]] as [string, number][]).map(([k, v]) => <div key={k} className="rounded-lg bg-white px-3 py-2 ring-1 ring-inset ring-slate-200"><p className="text-[11px] text-slate-500">{k}</p><p className="text-lg font-bold text-slate-900">{v}</p></div>)}
            </div>
          </Card>
          <Card>
            <CardHead title="Where students are" sub="How many reached each step for this role" icon={TrendingUp} tone="blue" />
            {cands.length === 0 ? <Empty icon={Users} title="No applicants yet" sub="Invite colleges. Students apply in one tap once their TPO approves." /> : (
              <div className="space-y-2">
                {funnel.map(f => <div key={f.key} className="flex items-center gap-3 text-[13px]"><span className="w-24 shrink-0 text-slate-600">{f.label}</span><div className="flex-1"><Bar value={f.n} max={top} h="h-2.5" /></div><b className="w-8 text-right text-slate-800">{f.n}</b></div>)}
              </div>
            )}
          </Card>
        </div>
        <Card>
          <CardHead title="Colleges invited" sub={`${drives.length} so far`} icon={Building2} tone="emerald" />
          {drives.length === 0 ? <div className="space-y-3"><Empty icon={Building2} title="No colleges invited yet" sub="Pick colleges from the readiness directory." /><div className="text-center"><Button size="sm" disabled={!isOpen} title={isOpen ? undefined : 'Reopen the role first'} onClick={() => pick('roles')}>Pick colleges</Button></div></div> : (
            <div className="divide-y divide-slate-100">
              {drives.map(d => {
                const c = E.collegeOf(s, d.collegeId)
                const p = DRIVE_PILL[d.status]
                return (
                  <a key={d.id} href={`#drive-${d.id}`} className="flex items-center gap-3 py-2.5 hover:bg-slate-50">
                    <Avatar name={c.name} size="sm" />
                    <span className="min-w-0 flex-1"><span className="block truncate text-[13px] font-semibold text-slate-800">{c.name}</span><span className="block text-[11px] text-slate-500">Invited {fmtDate(d.invitedAt)}{d.external ? ' · outside network' : ''}</span></span>
                    <Pill tone={p.tone}>{p.label}</Pill>
                  </a>
                )
              })}
            </div>
          )}
        </Card>
      </div>
    </>
  )
}
