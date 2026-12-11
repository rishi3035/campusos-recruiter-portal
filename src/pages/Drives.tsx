import { useState } from 'react'
import { School, MessageSquare, BellRing, XCircle, ArrowLeft, Send, CalendarCheck, MapPin, Users, Pencil, CheckCircle2, Clock, Globe2 } from 'lucide-react'
import { useStore, go } from '../store'
import * as E from '../logic/engine'
import type { Drive } from '../logic/types'
import { fmtDT, fmtDate, hoursBetween, relative } from '../logic/time'
import { Avatar, Button, Card, CardHead, Empty, Field, Modal, PageHead, Pill, Tabs, cx, inputCls } from '../components/ui'

const STATUS: Record<Drive['status'], { label: string; tone: 'green' | 'amber' | 'red' | 'slate' | 'sky' }> = {
  live: { label: 'Live', tone: 'green' }, pending_tpo: { label: 'Waiting on TPO', tone: 'amber' }, invited: { label: 'Invited', tone: 'amber' },
  declined: { label: 'Declined / withdrawn', tone: 'red' }, closed: { label: 'Closed', tone: 'slate' }, draft: { label: 'Draft', tone: 'sky' },
}

export function Drives() {
  const { s, update } = useStore()
  const [tab, setTab] = useState<'active' | 'pending' | 'past'>('active')
  const list = s.drives.filter(d => tab === 'active' ? d.status === 'live' : tab === 'pending' ? ['pending_tpo', 'invited'].includes(d.status) : ['closed', 'declined'].includes(d.status))
  return (
    <>
      <PageHead eyebrow="Steps 5–6 · Drive setup" title="Campus drives" sub="Every drive has a TPO chat for logistics. Stalled invites can be nudged, edited or withdrawn." right={<Button icon={School} onClick={() => go('discovery')}>Invite colleges</Button>} />
      <Tabs value={tab} onChange={setTab} tabs={[{ id: 'active', label: 'Live', n: s.drives.filter(d => d.status === 'live').length }, { id: 'pending', label: 'Waiting on TPO', n: s.drives.filter(d => ['pending_tpo', 'invited'].includes(d.status)).length }, { id: 'past', label: 'Closed', n: s.drives.filter(d => ['closed', 'declined'].includes(d.status)).length }]} />
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        {list.map(d => {
          const c = E.collegeOf(s, d.collegeId), r = s.roles.find(x => x.id === d.roleId)!
          const cands = s.candidates.filter(x => x.driveId === d.id)
          const age = hoursBetween(d.invitedAt, s.now) / 24
          return (
            <Card key={d.id}>
              <div className="flex items-start justify-between gap-3">
                <a href={`#drive-${d.id}`} className="min-w-0"><p className="truncate text-[15px] font-semibold text-slate-900 hover:text-blue-700">{c.name}</p><p className="text-xs text-slate-500">{r.title} · Batch {d.batch}</p></a>
                <div className="flex flex-col items-end gap-1"><Pill tone={STATUS[d.status].tone}>{STATUS[d.status].label}</Pill>{d.external && <Pill tone="slate"><Globe2 className="h-3 w-3" />Outside network</Pill>}</div>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
                <div className="rounded-lg bg-slate-50 py-2"><p className="text-slate-500">Applicants</p><p className="text-sm font-bold">{cands.length}</p></div>
                <div className="rounded-lg bg-slate-50 py-2"><p className="text-slate-500">Shortlisted+</p><p className="text-sm font-bold">{cands.filter(x => E.PII_OPEN.includes(x.stage)).length}</p></div>
                <div className="rounded-lg bg-slate-50 py-2"><p className="text-slate-500">Day 0</p><p className="text-sm font-bold">{d.day0.requested ? (d.day0.confirmed ? fmtDate(d.day0.date) : 'Asked') : '—'}</p></div>
              </div>
              {['pending_tpo', 'invited'].includes(d.status) && (
                <div className="mt-3 rounded-lg bg-amber-50 p-3">
                  <p className="flex items-center gap-1.5 text-xs text-amber-800"><Clock className="h-3.5 w-3.5" />Invited {relative(d.invitedAt, s.now)}{age > 2 ? '. No reply for over 2 days.' : '.'}{d.nudges ? ` Nudged ${d.nudges}×.` : ''}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Button size="sm" variant="secondary" icon={BellRing} onClick={() => update(x => E.nudgeTpo(x, d.id), `Nudge sent to ${c.tpo.name}`)}>Nudge TPO</Button>
                    <Button size="sm" variant="secondary" icon={Pencil} onClick={() => go(`drive-${d.id}`)}>Edit</Button>
                    <Button size="sm" variant="danger" icon={XCircle} onClick={() => update(x => E.withdrawDrive(x, d.id), 'Invite withdrawn')}>Withdraw</Button>
                  </div>
                </div>
              )}
              <div className="mt-3 flex gap-2">
                <Button size="sm" variant="secondary" icon={MessageSquare} onClick={() => go(`drive-${d.id}`)}>TPO chat ({d.chat.length})</Button>
                {d.status !== 'pending_tpo' && cands.length > 0 && <Button size="sm" icon={Users} onClick={() => go(`workbench-${d.id}`)}>Workbench</Button>}
              </div>
            </Card>
          )
        })}
        {!list.length && <div className="lg:col-span-2"><Empty icon={School} title="No drives here" sub="Invite colleges from College discovery." /></div>}
      </div>
    </>
  )
}

export function DriveDetail({ id }: { id: string }) {
  const { s, update } = useStore()
  const d = s.drives.find(x => x.id === id)
  const [msg, setMsg] = useState('')
  const [edit, setEdit] = useState(false)
  if (!d) return <Empty icon={School} title="Drive not found" />
  const c = E.collegeOf(s, d.collegeId), r = s.roles.find(x => x.id === d.roleId)!
  const cands = s.candidates.filter(x => x.driveId === d.id)
  const pending = ['pending_tpo', 'invited'].includes(d.status)
  const send = () => { if (!msg.trim()) return; update(x => E.sendChat(x, d.id, msg.trim())); setMsg('') }
  return (
    <>
      <button onClick={() => go('drives')} className="mb-3 inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-800"><ArrowLeft className="h-3.5 w-3.5" />All drives</button>
      <PageHead eyebrow={`${r.title} · Batch ${d.batch}`} title={c.name} sub={`TPO ${c.tpo.name} · ${c.tpo.email} · invited ${fmtDT(d.invitedAt)}`} right={<><Pill tone={STATUS[d.status].tone}>{STATUS[d.status].label}</Pill>{cands.length > 0 && <Button icon={Users} onClick={() => go(`workbench-${d.id}`)}>Open workbench</Button>}</>} />
      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="flex flex-col xl:col-span-2" pad={false}>
          <div className="border-b border-slate-200 px-5 py-4"><p className="flex items-center gap-2 text-[15px] font-semibold"><MessageSquare className="h-4 w-4 text-blue-600" />TPO chat</p><p className="text-xs text-slate-500">Plan venue, labs, PPT and Day 0 in one place, instead of email threads.</p></div>
          <div className="max-h-[420px] min-h-[260px] flex-1 space-y-3 overflow-y-auto bg-slate-50/60 px-5 py-4">
            {d.chat.map(m => (
              <div key={m.id} className={cx('flex gap-2', m.from === 'hr' && 'flex-row-reverse')}>
                <Avatar name={m.name} size="sm" />
                <div className={cx('max-w-[75%] rounded-2xl px-3.5 py-2 text-[13px]', m.from === 'hr' ? 'rounded-tr-sm bg-blue-600 text-white' : 'rounded-tl-sm bg-white text-slate-700 ring-1 ring-slate-200')}>
                  <p className={cx('text-[11px] font-semibold', m.from === 'hr' ? 'text-blue-100' : 'text-slate-500')}>{m.name} · {fmtDT(m.at)}</p><p>{m.text}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="flex gap-2 border-t border-slate-200 p-3"><input className={inputCls} value={msg} onChange={e => setMsg(e.target.value)} onKeyDown={e => e.key === 'Enter' && send()} placeholder={`Message ${c.tpo.name}`} /><Button icon={Send} onClick={send}>Send</Button></div>
        </Card>
        <div className="space-y-6">
          <Card>
            <CardHead title="Logistics" icon={MapPin} tone="emerald" right={<Button size="sm" variant="ghost" icon={Pencil} onClick={() => setEdit(true)}>Edit</Button>} />
            <dl className="space-y-2 text-sm">{[['Mode', d.logistics.mode], ['Venue', d.logistics.venue], ['Labs for test', d.logistics.labs], ['Travelling from HR', d.logistics.travelers], ['Pre-placement talk', d.logistics.ppt ? fmtDT(d.logistics.ppt) : 'Not set'], ['Day-0 slot', d.day0.requested ? `${fmtDate(d.day0.date)} · ${d.day0.confirmed ? 'confirmed' : 'asked'}` : 'Not asked']].map(([k, v]) => <div key={String(k)} className="flex justify-between gap-3"><dt className="text-slate-500">{k}</dt><dd className="text-right font-medium text-slate-800">{v}</dd></div>)}</dl>
          </Card>
          {pending && (
            <Card>
              <CardHead title="Waiting on the TPO" sub={`Invited ${relative(d.invitedAt, s.now)} · nudged ${d.nudges}×`} icon={Clock} tone="amber" />
              <div className="flex flex-wrap gap-2"><Button size="sm" variant="secondary" icon={BellRing} onClick={() => update(x => E.nudgeTpo(x, d.id), 'Nudge sent')}>Nudge</Button><Button size="sm" variant="danger" icon={XCircle} onClick={() => update(x => E.withdrawDrive(x, d.id), 'Invite withdrawn')}>Withdraw</Button></div>
              <div className="mt-4 rounded-lg border border-dashed border-slate-200 p-3"><p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Demo: act as the TPO</p><div className="mt-2 flex gap-2"><Button size="sm" variant="success" icon={CheckCircle2} onClick={() => update(x => E.tpoRespond(x, d.id, true), `${c.short} accepted the drive`)}>TPO accepts</Button><Button size="sm" variant="secondary" onClick={() => update(x => E.tpoRespond(x, d.id, false), `${c.short} declined`)}>TPO declines</Button></div></div>
            </Card>
          )}
          <Card>
            <CardHead title="Pipeline" icon={CalendarCheck} tone="violet" />
            <div className="space-y-1.5 text-sm">{E.funnelCounts(cands).slice(0, 7).map(f => <div key={f.key} className="flex justify-between"><span className="text-slate-500">{f.label}</span><b>{f.n}</b></div>)}</div>
          </Card>
        </div>
      </div>
      {edit && <EditLogistics d={d} onClose={() => setEdit(false)} />}
    </>
  )
}

function EditLogistics({ d, onClose }: { d: Drive; onClose: () => void }) {
  const { update } = useStore()
  const [l, setL] = useState(d.logistics)
  const [day0, setDay0] = useState(d.day0.date?.slice(0, 10) ?? '')
  return (
    <Modal open onClose={onClose} title="Edit drive logistics" footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={() => { update(s => ({ ...s, drives: s.drives.map(x => x.id === d.id ? { ...x, logistics: l, day0: day0 ? { ...x.day0, requested: true, date: `${day0}T09:00:00+05:30` } : x.day0 } : x) }), 'Logistics saved and shared in the TPO chat'); onClose() }}>Save</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Mode"><select className={inputCls} value={l.mode} onChange={e => setL({ ...l, mode: e.target.value as typeof l.mode })}>{['Virtual', 'On campus', 'Hybrid'].map(m => <option key={m}>{m}</option>)}</select></Field>
        <Field label="Venue"><input className={inputCls} value={l.venue} onChange={e => setL({ ...l, venue: e.target.value })} /></Field>
        <Field label="Labs for test"><input type="number" className={inputCls} value={l.labs} onChange={e => setL({ ...l, labs: +e.target.value })} /></Field>
        <Field label="Travelling from HR"><input type="number" className={inputCls} value={l.travelers} onChange={e => setL({ ...l, travelers: +e.target.value })} /></Field>
        <Field label="Day-0 date"><input type="date" className={inputCls} value={day0} onChange={e => setDay0(e.target.value)} /></Field>
      </div>
    </Modal>
  )
}
