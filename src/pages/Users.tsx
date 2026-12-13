import { useRef, useState } from 'react'
import { UserPlus, ShieldCheck, Bell, KeyRound, Check, X, HelpCircle, Lock, LogOut, Users as UsersIcon } from 'lucide-react'
import { useStore } from '../store'
import * as E from '../logic/engine'
import type { Member, MemberRole } from '../logic/types'
import { Avatar, Button, Card, CardHead, DotChip, Field, Modal, Pill, SourceTag, Toggle, cx, inputCls } from '../components/ui'

const ROLE: Record<MemberRole, string> = { lead_hr: 'Lead HR', co_recruiter: 'Co-recruiter', hiring_manager: 'Hiring manager', panelist: 'Panelist' }
const ROLE_MEANING: Record<MemberRole, string> = {
  lead_hr: 'Lead HR sees and does everything, including offer approval and settings.',
  co_recruiter: 'Co-recruiter does everything except approve offers and change settings.',
  hiring_manager: 'Hiring manager reviews shortlisted students, scores interviews and approves offers.',
  panelist: 'Panelist sees only My interviews: their own students, with no contact details.',
}
const DOMAIN = '@rsystems-demo.com'

// 7.2 matrix: what each role can see
const SEES: [string, MemberRole[], string?][] = [
  ['Student names before shortlist', [], 'Hidden for everyone until a student is shortlisted'],
  ['Student names after shortlist', ['lead_hr', 'co_recruiter', 'hiring_manager', 'panelist'], 'Panelists only see the students they interview'],
  ['CGPA and marks', ['lead_hr', 'co_recruiter', 'hiring_manager', 'panelist'], 'Shown after shortlist'],
  ['Phone and email', ['lead_hr', 'co_recruiter', 'hiring_manager']],
  ['Offers (see)', ['lead_hr', 'co_recruiter', 'hiring_manager']],
  ['Offers (approve)', ['lead_hr', 'hiring_manager']],
  ['Settings, rules and users', ['lead_hr']],
]

export function Users() {
  const { s } = useStore()
  const [adding, setAdding] = useState(false)
  const active = s.members.filter(m => m.status !== 'suspended').length
  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2"><h1 className="text-2xl font-bold tracking-tight text-slate-900">Users & Password</h1><DotChip>{active} people</DotChip></div>
          <p className="mt-1 text-sm text-slate-500">Who can open the workspace, what each person sees, and your own sign in.</p>
        </div>
        <Button icon={UserPlus} onClick={() => setAdding(true)}>Add user</Button>
      </div>
      <TeamTable onAdd={() => setAdding(true)} />
      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <WhoSeesWhat />
        <Notifications />
      </div>
      <Security />
      {adding && <AddUserModal onClose={() => setAdding(false)} />}
    </>
  )
}

// 7.1
function TeamTable({ onAdd }: { onAdd: () => void }) {
  const { s, update } = useStore()
  const [confirm, setConfirm] = useState<{ m: Member; role: MemberRole } | null>(null)
  const [drivesOf, setDrivesOf] = useState<Member | null>(null)
  const drivesFor = (m: Member) => {
    if (m.role !== 'panelist') return 'All drives'
    const ids = m.driveIds?.length ? m.driveIds : [...new Set(s.slots.filter(sl => sl.panelIds.includes(m.id)).map(sl => sl.driveId))]
    if (!ids.length) return 'No drives yet'
    return ids.map(id => { const d = E.byId(s.drives, id); return d ? E.collegeOf(s, d.collegeId).short : '' }).filter(Boolean).join(', ')
  }
  const setM = (id: string, fn: (m: Member) => void, msg: string) => update(x => { const d = E.clone(x); fn(d.members.find(m => m.id === id)!); return d }, msg)
  return (
    <Card pad={false}>
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-5"><CardHead title="Team & panelist access" sub="Everyone who can sign in, their role, and the drives they can open" icon={UsersIcon} tone="blue" /><Button variant="secondary" size="sm" icon={UserPlus} onClick={onAdd}>Add user</Button></div>
      <div className="overflow-x-auto">
        <table className="w-full text-[13px]">
          <thead><tr className="border-y border-slate-100 bg-slate-50/60 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-500"><th className="px-5 py-2.5">Person</th><th className="px-3 py-2.5">Role</th><th className="px-3 py-2.5">Drives</th><th className="px-3 py-2.5">Status</th><th className="px-3 py-2.5">Sign in</th><th className="px-5 py-2.5 text-right">Action</th></tr></thead>
          <tbody>{s.members.map(m => {
            const self = m.id === s.me
            return (
              <tr key={m.id} className="border-t border-slate-100">
                <td className="px-5 py-3"><span className="flex items-center gap-2.5"><Avatar name={m.name} size="sm" /><span className="min-w-0"><b className="block truncate text-slate-800">{m.name}{self ? ' (you)' : ''}</b><span className="block truncate text-[11px] text-slate-500">{m.title} · {m.email}</span></span></span></td>
                <td className="px-3 py-3">{self ? <span title="You can't change your own role"><Pill tone="blue">{ROLE[m.role]}</Pill></span> : <select aria-label={`Role for ${m.name}`} value={m.role} onChange={e => setConfirm({ m, role: e.target.value as MemberRole })} className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs">{Object.entries(ROLE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>}</td>
                <td className="max-w-[220px] px-3 py-3 text-[12px] text-slate-600"><span className="flex items-center gap-2"><span className="truncate">{drivesFor(m)}</span>{m.role === 'panelist' && <button aria-label={`Add ${m.name} to drives`} onClick={() => setDrivesOf(m)} className="shrink-0 rounded-md bg-blue-50 px-2 py-1 text-[11px] font-semibold text-blue-700 hover:bg-blue-100">Add to drives</button>}</span></td>
                <td className="px-3 py-3"><Pill tone={m.status === 'active' ? 'green' : m.status === 'invited' ? 'amber' : 'red'}>{m.status === 'active' ? 'Active' : m.status === 'invited' ? 'Invited' : 'Suspended'}</Pill></td>
                <td className="px-3 py-3">{m.sso ? <Pill tone="green"><Lock className="h-3 w-3" />Company SSO</Pill> : <Pill tone="slate">Password</Pill>}</td>
                <td className="px-5 py-3 text-right">{self ? <span className="text-[11px] text-slate-400">That's you</span> : <button onClick={() => setM(m.id, x => { x.status = x.status === 'suspended' ? 'active' : 'suspended' }, m.status === 'suspended' ? `${m.name} can sign in again` : `${m.name} is suspended and cannot sign in`)} className={cx('rounded-lg px-2.5 py-1.5 text-[12px] font-semibold', m.status === 'suspended' ? 'bg-blue-50 text-blue-700 hover:bg-blue-100' : 'bg-red-50 text-red-700 hover:bg-red-100')}>{m.status === 'suspended' ? 'Reactivate' : 'Suspend'}</button>}</td>
              </tr>
            )
          })}</tbody>
        </table>
      </div>
      {drivesOf && <DrivesModal m={drivesOf} onClose={() => setDrivesOf(null)} />}
      {confirm && (
        <Modal open onClose={() => setConfirm(null)} title={`Make ${confirm.m.name} ${ROLE[confirm.role]}?`} sub="Access changes at once." footer={<><Button variant="secondary" onClick={() => setConfirm(null)}>Cancel</Button><Button onClick={() => { setM(confirm.m.id, x => { x.role = confirm.role }, `${confirm.m.name} is now ${ROLE[confirm.role]}`); setConfirm(null) }}>Change role</Button></>}>
          <p className="text-[13px] text-slate-600">{ROLE_MEANING[confirm.role]}</p>
        </Modal>
      )}
    </Card>
  )
}

function AddUserModal({ onClose }: { onClose: () => void }) {
  const { s, update } = useStore()
  const [name, setName] = useState(''), [email, setEmail] = useState(''), [role, setRole] = useState<MemberRole>('panelist')
  const [error, setError] = useState('')
  const submit = () => {
    const n = name.trim(), e = email.trim().toLowerCase()
    if (!n) return setError('Type the person’s full name.')
    if (!/^[^\s@]+@[^\s@]+$/.test(e) || !e.endsWith(DOMAIN)) return setError(`Use their work email. It must end with ${DOMAIN}.`)
    if (s.members.some(m => m.email.toLowerCase() === e)) return setError('Someone with this email is already in the list.')
    update(x => { const d = E.clone(x); d.seq += 1; d.members.push({ id: `m-${d.seq}`, name: n, email: e, title: ROLE[role], role, status: 'invited', sso: true }); return d }, `${n} invited as ${ROLE[role]}. Invite email sent`)
    onClose()
  }
  return (
    <Modal open onClose={onClose} title="Add user" sub="They get an invite email and sign in with company SSO." footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button icon={UserPlus} onClick={submit}>Send invite</Button></>}>
      <div className="grid gap-4">
        <Field label="Full name"><input aria-label="Full name" className={inputCls} value={name} onChange={e => { setName(e.target.value); setError('') }} placeholder="Priya Nair" /></Field>
        <Field label="Work email" hint={`Must end with ${DOMAIN}`}><input aria-label="Work email" type="email" className={inputCls} value={email} onChange={e => { setEmail(e.target.value); setError('') }} placeholder={`name${DOMAIN}`} /></Field>
        <Field label="Role"><select aria-label="Role" className={inputCls} value={role} onChange={e => setRole(e.target.value as MemberRole)}>{(['co_recruiter', 'hiring_manager', 'panelist'] as MemberRole[]).map(r => <option key={r} value={r}>{ROLE[r]}</option>)}</select></Field>
        <p className="text-[12px] text-slate-500">{ROLE_MEANING[role]}</p>
        {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-[12px] font-medium text-red-700">{error}</p>}
      </div>
    </Modal>
  )
}

// 7.2
function WhoSeesWhat() {
  const [help, setHelp] = useState<MemberRole | null>(null)
  const roles = Object.keys(ROLE) as MemberRole[]
  return (
    <Card>
      <CardHead title={<span className="flex flex-wrap items-center gap-2">Who sees what <SourceTag src="Common practice" /></span>} sub="Tap ? next to a role for what it means" icon={ShieldCheck} tone="violet" />
      <div className="overflow-x-auto">
        <table className="w-full text-[12px]">
          <thead><tr className="text-left text-[11px] font-semibold uppercase tracking-wide text-slate-500"><th className="pb-2" />{roles.map(r => <th key={r} className="pb-2 text-center"><span className="inline-flex items-center gap-0.5">{ROLE[r]}<button aria-label={`What ${ROLE[r]} means`} onClick={() => setHelp(h => h === r ? null : r)} className="rounded p-0.5 text-slate-400 hover:text-blue-600"><HelpCircle className="h-3.5 w-3.5" /></button></span></th>)}</tr></thead>
          <tbody>{SEES.map(([what, rs, note]) => (
            <tr key={what} className="border-t border-slate-100">
              <td className="py-2 pr-2 text-slate-700" title={note}>{what}{note && <span className="block text-[10.5px] text-slate-400">{note}</span>}</td>
              {roles.map(r => <td key={r} className="py-2 text-center">{rs.includes(r) ? <Check aria-label="Yes" className="mx-auto h-4 w-4 text-emerald-600" /> : <X aria-label="No" className="mx-auto h-4 w-4 text-slate-300" />}</td>)}
            </tr>
          ))}</tbody>
        </table>
      </div>
      {help && <p className="mt-3 rounded-lg bg-blue-50 px-3 py-2 text-[12px] text-blue-800">{ROLE_MEANING[help]}</p>}
    </Card>
  )
}

// 7.3
const NOTES: { id: string; label: string; sub: string }[] = [
  { id: 'tpo', label: 'TPO replies', sub: 'A college accepts, declines or messages you' },
  { id: 'score', label: 'Scorecards in', sub: 'A panelist submits feedback' },
  { id: 'missing', label: 'Missing scorecards', sub: 'A panelist is late by 24 hours' },
  { id: 'signed', label: 'Offers signed or declined', sub: 'A student answers an offer' },
  { id: 'digest', label: 'Daily summary email', sub: 'One email at 9 AM with what needs you' },
]
// 7.1 Add to drives (HirePro panel access). Empty list = every drive.
function DrivesModal({ m, onClose }: { m: Member; onClose: () => void }) {
  const { s, update } = useStore()
  const list = s.drives.filter(d => d.status !== 'declined')
  const [picked, setPicked] = useState<string[]>(m.driveIds ?? [])
  const flip = (id: string) => setPicked(x => x.includes(id) ? x.filter(y => y !== id) : [...x, id])
  return (
    <Modal open onClose={onClose} title={`Which drives can ${m.name} see?`} sub="A panelist only sees interviews and students from these drives. Tick none to allow every drive."
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button icon={Check} onClick={() => { update(x => E.setMemberDrives(x, m.id, picked), picked.length ? `${m.name} can now see ${picked.length} drive${picked.length === 1 ? '' : 's'}` : `${m.name} can see every drive`); onClose() }}>Save drives</Button></>}>
      <ul className="max-h-72 space-y-1 overflow-y-auto">{list.map(d => {
        const c = E.collegeOf(s, d.collegeId), r = E.byId(s.roles, d.roleId)
        return (
          <li key={d.id}><label className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-[13px] hover:bg-slate-50">
            <input type="checkbox" value={d.id} aria-label={`${c.short} ${r?.title ?? ''}`} className="accent-blue-600" checked={picked.includes(d.id)} onChange={() => flip(d.id)} />
            <span className="min-w-0 flex-1 truncate"><b className="text-slate-800">{c.short}</b> · {r?.title ?? 'Role'} · Batch {d.batch}</span>
          </label></li>
        )
      })}</ul>
    </Modal>
  )
}

const NOTE_DEFAULT: Record<string, boolean> = { tpo: true, score: true, missing: true, signed: true, digest: false }

function Notifications() {
  const { s, update, toast } = useStore()
  const on = { ...NOTE_DEFAULT, ...(s.prefs?.notify ?? {}) }
  const setOn = (fn: (p: Record<string, boolean>) => Record<string, boolean>) => update(x => E.setPref(x, 'notify', fn({ ...NOTE_DEFAULT, ...(x.prefs?.notify ?? {}) })))
  return (
    <Card>
      <CardHead title={<span className="flex flex-wrap items-center gap-2">Notifications <SourceTag src="Common practice" /></span>} sub="Emails and bell alerts you get. Saved for you only." icon={Bell} tone="amber" />
      <div className="divide-y divide-slate-100">{NOTES.map(n => (
        <div key={n.id} className="flex items-center gap-3 py-2.5">
          <div className="min-w-0 flex-1"><p className="text-[13px] font-semibold text-slate-800">{n.label}</p><p className="text-[11px] text-slate-500">{n.sub}</p></div>
          <Toggle label={n.label} on={on[n.id]} onChange={v => { setOn(p => ({ ...p, [n.id]: v })); toast(`${n.label}: ${v ? 'on' : 'off'}`, 'info') }} />
        </div>
      ))}</div>
    </Card>
  )
}

// 7.4 Password form is UI only: values are never kept in state, saved or shown.
function Security() {
  const { s, toast } = useStore()
  const user = E.me(s)
  const cur = useRef<HTMLInputElement>(null), nxt = useRef<HTMLInputElement>(null), conf = useRef<HTMLInputElement>(null)
  const [checks, setChecks] = useState({ filled: false, long: false, number: false, match: false })
  const recheck = () => {
    const a = cur.current?.value ?? '', b = nxt.current?.value ?? '', c = conf.current?.value ?? ''
    setChecks({ filled: !!a, long: b.length >= 8, number: /\d/.test(b), match: !!b && b === c })
  }
  const ready = checks.filled && checks.long && checks.number && checks.match
  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!ready) return
    for (const r of [cur, nxt, conf]) if (r.current) r.current.value = ''
    recheck()
    toast('Password change request recorded for the demo')
  }
  const Check3 = ({ ok, label }: { ok: boolean; label: string }) => <li className={cx('flex items-center gap-1.5', ok ? 'text-emerald-700' : 'text-slate-500')}>{ok ? <Check className="h-3.5 w-3.5" /> : <X className="h-3.5 w-3.5" />}{label}</li>
  return (
    <Card className="mt-6">
      <CardHead title="Password & account security" sub={`Signed in as ${user.email}`} icon={KeyRound} tone="slate" />
      <div className="grid gap-6 lg:grid-cols-2">
        <form onSubmit={submit} className="space-y-3" autoComplete="off">
          <Field label="Current password"><input ref={cur} aria-label="Current password" type="password" autoComplete="off" className={inputCls} onChange={recheck} /></Field>
          <Field label="New password"><input ref={nxt} aria-label="New password" type="password" autoComplete="new-password" className={inputCls} onChange={recheck} /></Field>
          <Field label="Confirm new password"><input ref={conf} aria-label="Confirm new password" type="password" autoComplete="new-password" className={inputCls} onChange={recheck} /></Field>
          <ul className="space-y-1 text-[12px]"><Check3 ok={checks.long} label="At least 8 characters" /><Check3 ok={checks.number} label="Has a number" /><Check3 ok={checks.match} label="Both new boxes match" /></ul>
          <Button type="submit" disabled={!ready} title={ready ? undefined : 'Fill all three boxes and meet the 3 checks'}>Update password</Button>
          {!ready && <p className="text-[11px] text-slate-400">Fill all three boxes and meet the 3 checks to update.</p>}
        </form>
        <div className="space-y-3 text-[13px]">
          <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2.5"><span className="text-slate-500">Company single sign-on</span>{user.sso ? <Pill tone="green"><Lock className="h-3 w-3" />On (Okta)</Pill> : <Pill tone="amber">Off, using password</Pill>}</div>
          <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2.5"><span className="text-slate-500">Your role</span><b className="text-slate-800">{ROLE[user.role]}</b></div>
          <p className="text-[12px] text-slate-500">{user.sso ? 'You sign in with your company account, so this password is only a backup.' : 'Ask Lead HR to turn on company sign-in for you.'}</p>
          <Button variant="secondary" icon={LogOut} onClick={() => toast('Signed out of all other devices')}>Sign out everywhere</Button>
        </div>
      </div>
    </Card>
  )
}
