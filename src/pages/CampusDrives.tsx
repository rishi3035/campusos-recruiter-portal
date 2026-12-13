import { useMemo, useState } from 'react'
import { BellRing, ChevronRight, Link2, Send, School, Users } from 'lucide-react'
import { useStore, go } from '../store'
import * as E from '../logic/engine'
import { collegeStats, openRoles } from '../logic/match'
import type { College, Drive, Role, State } from '../logic/types'
import { relative } from '../logic/time'
import { Avatar, Button, Card, DotChip, Empty, Field, Modal, Pill, SourceTag, cx, inputCls } from '../components/ui'

// ---------- small helpers shared by the drive pages ----------
export const DRIVE_STATUS: Record<Drive['status'], { label: string; tone: 'green' | 'amber' | 'red' | 'slate' | 'sky' }> = {
  live: { label: 'TPO approved', tone: 'green' },
  pending_tpo: { label: 'Pending approval', tone: 'amber' },
  invited: { label: 'Pending approval', tone: 'amber' },
  declined: { label: 'Declined', tone: 'red' },
  closed: { label: 'Closed', tone: 'slate' },
  draft: { label: 'Draft', tone: 'sky' },
  paused: { label: 'Paused', tone: 'slate' },
}
const RANK: Record<Drive['status'], number> = { live: 0, paused: 1, pending_tpo: 1, invited: 1, draft: 2, closed: 3, declined: 4 }

/** "Software Development Engineer (SDE-1)" → "SDE-1". */
export function shortTitle(r?: Role) {
  if (!r) return 'any open job'
  return r.title.match(/\(([^)]+)\)/)?.[1] ?? r.title
}

/** Drives in scope of the job picker ('all' = every open job). */
export function drivesInScope(s: State) {
  const ids = s.activeRoleId === 'all' ? new Set(openRoles(s).map(r => r.id)) : new Set([s.activeRoleId])
  return s.drives.filter(d => ids.has(d.roleId))
}

/** Best drive first: live, then waiting, then closed. */
export const sortDrives = (list: Drive[]) => [...list].sort((a, b) => RANK[a.status] - RANK[b.status])

export const isWaiting = (d?: Drive) => !!d && ['pending_tpo', 'invited'].includes(d.status)

type Tab = 'all' | 'live' | 'waiting' | 'closed'
const COUNTS: { k: keyof ReturnType<typeof collegeStats>; label: string; to: string }[] = [
  { k: 'eligible', label: 'Fit the job', to: '' },
  { k: 'best', label: 'Best matches 80+', to: 'best' },
  { k: 'applied', label: 'Applied', to: 'applied' },
  { k: 'shortlisted', label: 'Shortlisted', to: 'shortlisted' },
  { k: 'interview', label: 'Interview', to: 'interview' },
  { k: 'offered', label: 'Offered', to: 'offered' },
  { k: 'joined', label: 'Joined', to: 'joined' },
]

export function CampusDrives() {
  const { s, update } = useStore()
  const [tab, setTab] = useState<Tab>('all')
  const [sort, setSort] = useState<'matches' | 'name'>('matches')
  const [inviting, setInviting] = useState(false)
  const [merging, setMerging] = useState(false)
  const [batch, setBatch] = useState<'all' | string>('all')
  const role = s.activeRoleId === 'all' ? undefined : E.byId(s.roles, s.activeRoleId)
  const batches = useMemo(() => [...new Set(s.drives.map(d => d.batch))].sort((a, b) => b - a), [s.drives])
  const scope = useMemo(() => drivesInScope(s).filter(d => batch === 'all' || d.batch === Number(batch)), [s, batch])

  const rows = useMemo(() => s.colleges
    .map(c => {
      const drives = sortDrives(scope.filter(d => d.collegeId === c.id))
      return { c, drives, drive: drives[0] as Drive | undefined, st: collegeStats(s, c.id, s.activeRoleId) }
    })
    .filter(x => x.drives.length || (batch === 'all' && x.c.partner)), [s, scope, batch])

  const inTab = (x: (typeof rows)[number], t: Tab) => t === 'all' || (t === 'live' ? x.drive?.status === 'live' : t === 'waiting' ? isWaiting(x.drive) : !!x.drive && ['closed', 'declined'].includes(x.drive.status))
  const list = rows.filter(x => inTab(x, tab)).sort((a, b) => sort === 'name' ? a.c.name.localeCompare(b.c.name) : (b.st.best - a.st.best) || (b.st.eligible - a.st.eligible) || a.c.name.localeCompare(b.c.name))
  const tabs: { id: Tab; label: string }[] = [{ id: 'all', label: 'All' }, { id: 'live', label: 'Live' }, { id: 'waiting', label: 'Waiting for TPO' }, { id: 'closed', label: 'Closed' }]

  const inviteOne = (c: College) => {
    if (!role) return
    update(x => E.inviteColleges(x, role.id, [c.id]), `Invite sent to ${c.tpo.name} at ${c.short} for ${shortTitle(role)}`)
  }

  return (
    <>
      {/* 2.1 header */}
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Campus Drives & Approvals</h1>
            <span data-testid="drive-count"><DotChip>{scope.length} drive{scope.length === 1 ? '' : 's'}</DotChip></span>
          </div>
          <p className="mt-1 max-w-3xl text-sm text-slate-500">Colleges for {role ? role.title : 'all your open jobs'}. Click a college to see every student who fits, best match first.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" icon={Link2} onClick={() => setMerging(true)}>Merge College Magic Link</Button>
          <Button icon={Send} onClick={() => setInviting(true)}>Invite college</Button>
        </div>
      </div>

      {/* 2.2 filter tabs + 2.3 sort */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-white p-1">
          {tabs.map(t => {
            const n = rows.filter(x => inTab(x, t.id)).length
            const on = tab === t.id
            return (
              <button key={t.id} onClick={() => setTab(t.id)} aria-pressed={on} className={cx('inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-semibold transition', on ? 'bg-blue-50 text-blue-700' : 'text-slate-500 hover:text-slate-800')}>
                {t.label}<span className={cx('rounded-full px-1.5 py-0.5 text-[10px]', on ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-500')}>{n}</span>
              </button>
            )
          })}
        </div>
        <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-xs font-medium text-slate-500">
          <SourceTag src="Naukri Campus" />Batch
          <select aria-label="Batch" value={batch} onChange={e => setBatch(e.target.value)} className={cx(inputCls, 'h-8 w-32 text-[13px]')}>
            <option value="all">All batches</option>
            {batches.map(b => <option key={b} value={String(b)}>Batch {b}</option>)}
          </select>
        </label>
        <label className="flex items-center gap-2 text-xs font-medium text-slate-500">
          <SourceTag src="Superset" />Sort
          <select aria-label="Sort colleges" value={sort} onChange={e => setSort(e.target.value as 'matches' | 'name')} className={cx(inputCls, 'h-8 w-40 text-[13px]')}>
            <option value="matches">Most matches</option>
            <option value="name">Name</option>
          </select>
        </label>
        </div>
      </div>

      {/* 2.3 college list */}
      <div className="space-y-3">
        {list.map(({ c, drives, drive, st }) => {
          const waiting = isWaiting(drive)
          return (
            <Card key={c.id} className="cursor-pointer transition hover:border-blue-300">
              <div data-college={c.id} data-batch={drive?.batch} data-best={st.best} data-name={c.name} onClick={() => go(`college-${c.id}`)}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar name={c.short} />
                    <div className="min-w-0">
                      <p className="truncate text-[15px] font-semibold text-slate-900">{c.name}</p>
                      <p className="text-xs text-slate-500">{c.city}, {c.state} · TPO {c.tpo.name}{s.activeRoleId === 'all' && drive ? ` · ${shortTitle(E.byId(s.roles, drive.roleId))}` : ''}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {drive ? <Pill tone={DRIVE_STATUS[drive.status].tone}>{DRIVE_STATUS[drive.status].label}</Pill> : <Pill tone="slate">No drive yet</Pill>}
                    {drives.length > 1 && <Pill tone="slate">+{drives.length - 1} more drive{drives.length > 2 ? 's' : ''}</Pill>}
                    {c.partner ? <Pill tone="green">AIVI partner</Pill> : <Pill tone="slate">Outside network</Pill>}
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
                  {COUNTS.map(x => (
                    <button key={x.k} data-k={x.k} onClick={e => { e.stopPropagation(); go(`college-${c.id}${x.to ? `~${x.to}` : ''}`) }} title={`Open ${c.short} students: ${x.label}`}
                      className={cx('rounded-xl px-3 py-2 text-left transition hover:bg-blue-50 hover:ring-1 hover:ring-blue-200', x.k === 'eligible' ? 'bg-blue-50/70' : 'bg-slate-50')}>
                      <span className={cx('block text-lg font-bold', x.k === 'eligible' ? 'text-blue-700' : 'text-slate-900')}>{st[x.k]}</span>
                      <span className="block text-[11px] text-slate-500">{x.label}</span>
                    </button>
                  ))}
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3" onClick={e => e.stopPropagation()}>
                  {waiting && drive && (
                    <>
                      <Button size="sm" variant="secondary" icon={BellRing} onClick={() => update(x => E.nudgeTpo(x, drive.id), `Reminder sent to ${c.tpo.name}`)}>Remind TPO</Button>
                      <span className="text-[11px] text-amber-700">Invited {relative(drive.invitedAt, s.now)}{drive.nudges ? ` · reminded ${drive.nudges} time${drive.nudges === 1 ? '' : 's'}` : ' · not reminded yet'}</span>
                    </>
                  )}
                  {!drive && (
                    <span title={role ? undefined : 'Pick one job in the top bar first'}>
                      <Button size="sm" variant="secondary" icon={Send} disabled={!role} onClick={() => inviteOne(c)}>Invite</Button>
                    </span>
                  )}
                  <span className="ml-auto flex flex-wrap gap-2">
                    {drive && <Button size="sm" variant="ghost" onClick={() => go(`drive-${drive.id}`)}>Open drive</Button>}
                    <button onClick={() => go(`college-${c.id}`)} className="inline-flex h-8 items-center gap-1 rounded-lg bg-blue-50 px-3 text-xs font-semibold text-blue-700 hover:bg-blue-100"><Users className="h-3.5 w-3.5" />Open students<ChevronRight className="h-3.5 w-3.5" /></button>
                  </span>
                </div>
              </div>
            </Card>
          )
        })}
        {!list.length && (
          <Card><Empty icon={School} title="No colleges in this tab" sub="Try All, or invite a college to this job." /><div className="mt-3 flex justify-center"><Button size="sm" onClick={() => setTab('all')}>Show all</Button></div></Card>
        )}
      </div>

      {inviting && <InviteModal onClose={() => setInviting(false)} />}
      {merging && <MergeModal onClose={() => setMerging(false)} />}
    </>
  )
}

function InviteModal({ onClose }: { onClose: () => void }) {
  const { s, update } = useStore()
  const roles = openRoles(s)
  const [roleId, setRoleId] = useState(s.activeRoleId === 'all' ? roles[0]?.id ?? '' : s.activeRoleId)
  const [sel, setSel] = useState<string[]>([])
  const role = E.byId(s.roles, roleId)
  const has = (cid: string) => s.drives.some(d => d.roleId === roleId && d.collegeId === cid && d.status !== 'declined')
  const toggle = (id: string) => setSel(x => x.includes(id) ? x.filter(y => y !== id) : [...x, id])
  const send = () => {
    if (!role || !sel.length) return
    update(x => E.inviteColleges(x, role.id, sel), `Invite sent to ${sel.length} college${sel.length === 1 ? '' : 's'} for ${shortTitle(role)}. Waiting for the TPO`)
    onClose()
  }
  return (
    <Modal open onClose={onClose} title="Invite college" sub="The TPO gets your invite and approves the drive. You will see it under Waiting for TPO."
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><span title={sel.length ? undefined : 'Tick at least one college'}><Button icon={Send} disabled={!sel.length} onClick={send}>Send invite{sel.length > 1 ? 's' : ''}</Button></span></>}>
      <div className="space-y-4">
        {s.activeRoleId === 'all' && (
          <Field label="Job"><select className={inputCls} value={roleId} onChange={e => { setRoleId(e.target.value); setSel([]) }}>{roles.map(r => <option key={r.id} value={r.id}>{r.title}</option>)}</select></Field>
        )}
        {role && <p className="text-xs text-slate-500">Inviting for <b className="text-slate-700">{role.title}</b></p>}
        <div className="space-y-2">
          {s.colleges.map(c => {
            const done = has(c.id)
            return (
              <label key={c.id} title={done ? 'Already invited to this job' : undefined} className={cx('flex items-center gap-3 rounded-xl border p-3', done ? 'border-slate-100 bg-slate-50 text-slate-400' : sel.includes(c.id) ? 'border-blue-300 bg-blue-50/50' : 'border-slate-200')}>
                <input type="checkbox" className="accent-blue-600" disabled={done} checked={sel.includes(c.id)} onChange={() => toggle(c.id)} aria-label={`Invite ${c.name}`} />
                <span className="min-w-0 flex-1"><span className="block text-[13px] font-semibold">{c.name}</span><span className="block text-[11px] text-slate-500">{c.city} · TPO {c.tpo.name}</span></span>
                {done ? <Pill tone="slate">Already invited</Pill> : c.partner ? <Pill tone="green">AIVI partner</Pill> : <Pill tone="slate">Outside network</Pill>}
              </label>
            )
          })}
        </div>
      </div>
    </Modal>
  )
}

function MergeModal({ onClose }: { onClose: () => void }) {
  const { s, update } = useStore()
  const [code, setCode] = useState('')
  const [err, setErr] = useState('')
  const roles = openRoles(s)
  const role = s.activeRoleId === 'all' ? roles[0] : E.byId(s.roles, s.activeRoleId)
  const add = () => {
    const m = code.trim().toUpperCase().match(/^SEC-REC-(\d{4})$/)
    if (!m) { setErr('That code does not look right. It looks like SEC-REC-1234 and comes from the TPO.'); return }
    if (!role) { setErr('Open a job first, then paste the code again.'); return }
    const free = s.colleges.filter(c => !s.drives.some(d => d.roleId === role.id && d.collegeId === c.id && d.status !== 'declined'))
    if (!free.length) { setErr(`Every college already has a drive for ${shortTitle(role)}.`); return }
    const c = free[Number(m[1]) % free.length]
    update(x => E.inviteColleges(x, role.id, [c.id]), `${c.name} joined the list for ${shortTitle(role)}. Waiting for the TPO`)
    onClose()
  }
  return (
    <Modal open onClose={onClose} title="Merge College Magic Link" sub="Paste the code a TPO sent you. The drive joins your list straight away."
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button icon={Link2} onClick={add}>Add drive</Button></>}>
      <Field label="Code from the TPO" hint="Example: SEC-REC-1234">
        <input aria-label="Magic link code" className={inputCls} value={code} placeholder="SEC-REC-1234" onChange={e => { setCode(e.target.value); setErr('') }} onKeyDown={e => e.key === 'Enter' && add()} />
      </Field>
      {err && <p role="alert" className="mt-2 text-xs font-medium text-red-600">{err}</p>}
      {role && <p className="mt-3 text-xs text-slate-500">The drive is added for {role.title}.</p>}
    </Modal>
  )
}
