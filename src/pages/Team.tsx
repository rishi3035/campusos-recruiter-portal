import { useState } from 'react'
import { UserPlus, Lock, ShieldCheck, KeyRound, Check, X } from 'lucide-react'
import { useStore } from '../store'
import * as E from '../logic/engine'
import type { MemberRole } from '../logic/types'
import { Avatar, Button, Card, CardHead, Field, Modal, PageHead, Pill, Toggle, inputCls } from '../components/ui'

const ROLE: Record<MemberRole, string> = { lead_hr: 'Lead HR', co_recruiter: 'Co-recruiter', hiring_manager: 'Hiring manager', panelist: 'Panelist' }
const PERMS: [string, MemberRole[]][] = [
  ['Create roles and invite colleges', ['lead_hr', 'co_recruiter']],
  ['Shortlist and reject', ['lead_hr', 'co_recruiter']],
  ['See unmasked CGPA, phone, email', ['lead_hr', 'co_recruiter', 'hiring_manager']],
  ['Submit interview scorecards', ['lead_hr', 'co_recruiter', 'hiring_manager', 'panelist']],
  ['Approve and send offers', ['lead_hr', 'hiring_manager']],
  ['Edit automation rules and integrations', ['lead_hr']],
]

export function Team() {
  const { s, update } = useStore()
  const [invite, setInvite] = useState(false)
  const lead = E.me(s)
  const setM = (id: string, fn: (m: typeof s.members[number]) => void, msg?: string) => update(x => { const d = E.clone(x); fn(d.members.find(m => m.id === id)!); return d }, msg)

  return (
    <>
      <PageHead eyebrow="Workspace" title="Team & access" sub="Everyone who touches campus hiring, with a role that decides what they can see and do. Panelists only see the students they interview." right={<Button icon={UserPlus} onClick={() => setInvite(true)}>Invite teammate</Button>} />
      <Card pad={false}>
        <table className="w-full text-[13px]">
          <thead className="bg-slate-50 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-500"><tr><th className="px-5 py-3">Member</th><th className="px-3 py-3">Role</th><th className="px-3 py-3">Sign-in</th><th className="px-3 py-3">Status</th><th className="px-5 py-3 text-right">Actions</th></tr></thead>
          <tbody>{s.members.map(m => (
            <tr key={m.id} className="border-t border-slate-100">
              <td className="px-5 py-3"><span className="flex items-center gap-2.5"><Avatar name={m.name} size="sm" /><span><b className="text-slate-800">{m.name}{m.id === s.me ? ' (you)' : ''}</b><span className="block text-[11px] text-slate-500">{m.title} · {m.email}</span></span></span></td>
              <td className="px-3 py-3">{m.id === s.me ? <Pill tone="blue">{ROLE[m.role]}</Pill> : <select aria-label={`Role for ${m.name}`} value={m.role} onChange={e => setM(m.id, x => { x.role = e.target.value as MemberRole }, `${m.name} is now ${ROLE[e.target.value as MemberRole]}`)} className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs">{Object.entries(ROLE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>}</td>
              <td className="px-3 py-3">{m.sso ? <Pill tone="green"><Lock className="h-3 w-3" />Okta SSO</Pill> : <Pill tone="amber">Password</Pill>}</td>
              <td className="px-3 py-3"><Pill tone={m.status === 'active' ? 'green' : m.status === 'invited' ? 'sky' : 'red'}>{m.status === 'active' ? 'Active' : m.status === 'invited' ? 'Invited' : 'Suspended'}</Pill></td>
              <td className="px-5 py-3 text-right">{m.id !== s.me && <Button size="sm" variant="ghost" onClick={() => setM(m.id, x => { x.status = x.status === 'suspended' ? 'active' : 'suspended' }, m.status === 'suspended' ? `${m.name} restored` : `${m.name} suspended`)}>{m.status === 'suspended' ? 'Restore' : 'Suspend'}</Button>}</td>
            </tr>
          ))}</tbody>
        </table>
      </Card>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHead title="What each role can do" icon={ShieldCheck} tone="violet" />
          <table className="w-full text-[12px]"><thead><tr className="text-left text-[10.5px] uppercase tracking-wide text-slate-400"><th className="pb-2" />{Object.values(ROLE).map(r => <th key={r} className="pb-2 text-center">{r}</th>)}</tr></thead><tbody>
            {PERMS.map(([p, rs]) => <tr key={p} className="border-t border-slate-100"><td className="py-2 pr-2 text-slate-700">{p}</td>{(Object.keys(ROLE) as MemberRole[]).map(r => <td key={r} className="py-2 text-center">{rs.includes(r) ? <Check className="mx-auto h-4 w-4 text-emerald-600" /> : <X className="mx-auto h-4 w-4 text-slate-300" />}</td>)}</tr>)}
          </tbody></table>
        </Card>
        <Card>
          <CardHead title="Your sign-in" sub="Signed in through your company's Okta single sign-on" icon={KeyRound} tone="blue" />
          <div className="space-y-3 text-[13px]">
            <div className="flex justify-between rounded-lg bg-slate-50 px-3 py-2"><span className="text-slate-500">Account</span><b>{lead.email}</b></div>
            <div className="flex justify-between rounded-lg bg-slate-50 px-3 py-2"><span className="text-slate-500">Role</span><b>{ROLE[lead.role]}</b></div>
            <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2"><span className="text-slate-500">Require SSO for everyone</span><Toggle on={s.members.every(m => m.sso)} onChange={v => update(x => { const d = E.clone(x); d.members.forEach(m => { m.sso = v || m.id === d.me }); return d }, v ? 'SSO required for all members' : 'Password sign-in allowed')} /></div>
            <p className="text-[11px] text-slate-400">Passwords are managed by Okta, so there is no password form here.</p>
          </div>
        </Card>
      </div>
      {invite && <InviteModal onClose={() => setInvite(false)} />}
    </>
  )
}

function InviteModal({ onClose }: { onClose: () => void }) {
  const { update } = useStore()
  const [name, setName] = useState(''), [email, setEmail] = useState(''), [title, setTitle] = useState(''), [role, setRole] = useState<MemberRole>('panelist')
  const ok = name.trim() && /^\S+@\S+\.\S+$/.test(email)
  return (
    <Modal open onClose={onClose} title="Invite a teammate" sub="Demo only: no email is sent." footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button disabled={!ok} onClick={() => { update(x => { const d = E.clone(x); d.seq += 1; d.members.push({ id: `m-${d.seq}`, name: name.trim(), email: email.trim(), title: title.trim() || ROLE[role], role, status: 'invited', sso: true }); return d }, `${name.trim()} invited`); onClose() }}>Send invite</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name"><input className={inputCls} value={name} onChange={e => setName(e.target.value)} /></Field>
        <Field label="Work email"><input className={inputCls} value={email} onChange={e => setEmail(e.target.value)} placeholder="name@company.com" /></Field>
        <Field label="Title"><input className={inputCls} value={title} onChange={e => setTitle(e.target.value)} /></Field>
        <Field label="Role"><select className={inputCls} value={role} onChange={e => setRole(e.target.value as MemberRole)}>{Object.entries(ROLE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
      </div>
    </Modal>
  )
}
