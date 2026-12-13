import { useState } from 'react'
import { ArrowLeft, BellRing, CalendarCheck, CheckCircle2, Clock, Lock, MapPin, PauseCircle, PlayCircle, MessageSquare, Pencil, School, Send, Target, Users, XCircle } from 'lucide-react'
import { useStore, go } from '../store'
import * as E from '../logic/engine'
import { collegeStats } from '../logic/match'
import type { Drive } from '../logic/types'
import { fmtDT, fmtDate, relative } from '../logic/time'
import { Avatar, Button, Card, CardHead, DotChip, Empty, Field, Modal, Pill, cx, inputCls, lpa } from '../components/ui'
import { DRIVE_STATUS, isWaiting } from './CampusDrives'

export function DriveDetails({ id }: { id: string }) {
  const { s, update } = useStore()
  const d = s.drives.find(x => x.id === id)
  const [msg, setMsg] = useState('')
  const [edit, setEdit] = useState(false)
  const [closing, setClosing] = useState(false)
  if (!d) return (
    <>
      <h1 className="mb-4 text-2xl font-bold text-slate-900">Drive not found</h1>
      <Card><Empty icon={School} title="This drive is not in your list" sub="It may have been removed. Go back to all colleges." /><div className="mt-3 flex justify-center"><Button size="sm" onClick={() => go('drives')}>All colleges</Button></div></Card>
    </>
  )
  const c = E.collegeOf(s, d.collegeId), r = E.byId(s.roles, d.roleId)!
  const st = collegeStats(s, c.id, r.id)
  const pending = isWaiting(d)
  const ended = ['declined', 'closed'].includes(d.status)
  const status = DRIVE_STATUS[d.status]
  const send = () => { const t = msg.trim(); if (!t) return; update(x => E.sendChat(x, d.id, t), `Message sent to ${c.tpo.name}`); setMsg('') }

  return (
    <>
      <button onClick={() => go('drives')} className="mb-3 inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-800"><ArrowLeft className="h-3.5 w-3.5" />All colleges</button>

      {/* 2.11 header */}
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">{c.name}</h1>
            <DotChip tone={d.status === 'live' ? 'green' : pending ? 'amber' : 'blue'}>{r.title}</DotChip>
          </div>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-500">
            <Pill tone={status.tone}>{status.label}</Pill>
            <span>Batch {d.batch} · invited {fmtDT(d.invitedAt)}{d.respondedAt ? ` · TPO replied ${fmtDT(d.respondedAt)}` : ''}</span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {pending && <Button variant="danger" icon={XCircle} onClick={() => update(x => E.withdrawDrive(x, d.id), 'Invite withdrawn. The TPO was told')}>Withdraw</Button>}
          {d.status === 'live' && <Button variant="secondary" icon={PauseCircle} title="Stops new applications for now. Students already in process carry on." onClick={() => update(x => E.pauseDrive(x, d.id), `Drive paused. New applications stop. ${c.tpo.name} was told`)}>Pause drive</Button>}
          {d.status === 'paused' && <Button variant="secondary" icon={PlayCircle} onClick={() => update(x => E.pauseDrive(x, d.id), `Drive open again. ${c.tpo.name} was told`)}>Resume drive</Button>}
          {(d.status === 'live' || d.status === 'paused') && <Button variant="secondary" icon={Lock} onClick={() => setClosing(true)}>Close drive</Button>}
          <Button icon={Users} onClick={() => go(`college-${c.id}`)} className="h-10 px-5 text-sm">Open students ({st.eligible} fit)</Button>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        {/* TPO chat */}
        <Card className="flex flex-col xl:col-span-2" pad={false}>
          <div className="border-b border-slate-200 px-5 py-4"><p className="flex items-center gap-2 text-[15px] font-semibold text-slate-900"><MessageSquare className="h-4 w-4 text-blue-600" />Chat with {c.tpo.name}</p><p className="text-xs text-slate-500">Plan venue, labs, talk and Day 0 here instead of long email threads.</p></div>
          <div className="max-h-[420px] min-h-[240px] flex-1 space-y-3 overflow-y-auto bg-slate-50/60 px-5 py-4">
            {d.chat.map(m => (
              <div key={m.id} className={cx('flex gap-2', m.from === 'hr' && 'flex-row-reverse')}>
                <Avatar name={m.name} size="sm" />
                <div className={cx('max-w-[75%] rounded-2xl px-3.5 py-2 text-[13px]', m.from === 'hr' ? 'rounded-tr-sm bg-blue-600 text-white' : 'rounded-tl-sm bg-white text-slate-700 ring-1 ring-slate-200')}>
                  <p className={cx('text-[11px] font-semibold', m.from === 'hr' ? 'text-blue-100' : 'text-slate-500')}>{m.name} · {fmtDT(m.at)}</p><p>{m.text}</p>
                </div>
              </div>
            ))}
            {!d.chat.length && <p className="py-10 text-center text-sm text-slate-400">No messages yet. Say hello to the TPO.</p>}
          </div>
          <div className="flex gap-2 border-t border-slate-200 p-3">
            <input aria-label="Message to TPO" className={inputCls} value={msg} onChange={e => setMsg(e.target.value)} onKeyDown={e => e.key === 'Enter' && send()} placeholder={`Message ${c.tpo.name}`} />
            <span title={msg.trim() ? undefined : 'Type a message first'}><Button icon={Send} disabled={!msg.trim()} onClick={send}>Send</Button></span>
          </div>
        </Card>

        <div className="space-y-6">
          {pending && (
            <Card>
              <CardHead title="Waiting for the TPO" sub={`Invited ${relative(d.invitedAt, s.now)} · reminded ${d.nudges} time${d.nudges === 1 ? '' : 's'}`} icon={Clock} tone="amber" />
              <Button size="sm" variant="secondary" icon={BellRing} onClick={() => update(x => E.nudgeTpo(x, d.id), `Reminder sent to ${c.tpo.name}`)}>Remind TPO</Button>
              <div className="mt-4 rounded-lg border border-dashed border-slate-200 p-3">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Demo only: act as the TPO</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <Button size="sm" variant="success" icon={CheckCircle2} onClick={() => update(x => E.tpoRespond(x, d.id, true), `${c.short} TPO approved the drive`)}>TPO accepts</Button>
                  <Button size="sm" variant="secondary" icon={XCircle} onClick={() => update(x => E.tpoRespond(x, d.id, false), `${c.short} TPO declined the drive`)}>TPO declines</Button>
                </div>
              </div>
            </Card>
          )}

          <Card>
            <CardHead title="Logistics" icon={MapPin} tone="emerald" right={!ended ? <Button size="sm" variant="ghost" icon={Pencil} onClick={() => setEdit(true)}>Edit</Button> : undefined} />
            <dl className="space-y-2 text-[13px]">
              {([['Mode', d.logistics.mode], ['Venue', d.logistics.venue], ['Labs for the test', d.logistics.labs], ['Travelling from HR', d.logistics.travelers], ['Pre-placement talk', d.logistics.ppt ? fmtDT(d.logistics.ppt) : 'Not set'], ['Day-0 slot', d.day0.requested ? `${fmtDate(d.day0.date)} · ${d.day0.confirmed ? 'confirmed' : 'asked'}` : 'Not asked']] as [string, string | number][]).map(([k, v]) => (
                <div key={k} className="flex justify-between gap-3"><dt className="text-slate-500">{k}</dt><dd className="text-right font-medium text-slate-800">{v}</dd></div>
              ))}
            </dl>
          </Card>

          <Card>
            <CardHead title="Your bar for this drive" icon={Target} tone="blue" />
            <div className="flex flex-wrap gap-1.5"><Pill tone="sky">CGPA {r.bar.minCgpa}+</Pill><Pill tone="slate">{r.bar.maxBacklogs} backlogs</Pill><Pill tone="indigo">AES {r.bar.minAes}+</Pill><Pill tone="slate">{r.bar.branches.join(' · ')}</Pill><Pill tone="violet">Test {r.testCutoff}%+</Pill></div>
            <p className="mt-3 text-xs text-slate-500">Package {lpa(r.ctcMin)} to {lpa(r.ctcMax)} · {r.headcount} to hire · {r.location}</p>
          </Card>

          <Card>
            <CardHead title="Students at this college" icon={CalendarCheck} tone="violet" />
            <div className="space-y-1.5 text-[13px]">
              {([['Fit the job', st.eligible, ''], ['Applied', st.applied, 'applied'], ['Shortlisted', st.shortlisted, 'shortlisted'], ['Interview', st.interview, 'interview'], ['Offered', st.offered, 'offered'], ['Joined', st.joined, 'joined']] as [string, number, string][]).map(([l, n, k]) => (
                <button key={l} onClick={() => go(`college-${c.id}${k ? `~${k}` : ''}`)} className="flex w-full justify-between rounded-md px-1 py-0.5 text-left hover:bg-slate-50"><span className="text-slate-500">{l}</span><b className="text-slate-900">{n}</b></button>
              ))}
            </div>
          </Card>
        </div>
      </div>
      {edit && <EditLogistics d={d} onClose={() => setEdit(false)} />}
      {closing && (
        <Modal open onClose={() => setClosing(false)} title="Close this drive?" sub="Students stop applying and the TPO is told. People already in interviews or offers keep going."
          footer={<><Button variant="secondary" onClick={() => setClosing(false)}>Keep open</Button><Button variant="danger" icon={Lock} onClick={() => { update(x => ({ ...x, drives: x.drives.map(y => y.id === d.id ? { ...y, status: 'closed' as const, chat: [...y.chat, { id: `m-close-${x.seq + 1}`, from: 'hr' as const, name: E.memberName(x, x.me), at: x.now, text: 'We are closing new applications for this drive. Thank you for the support.' }] } : y), seq: x.seq + 1 }), 'Drive closed. The TPO was told'); setClosing(false) }}>Close drive</Button></>}>
          <p className="text-[13px] text-slate-600">{c.name} · {r.title}</p>
        </Modal>
      )}
    </>
  )
}

function EditLogistics({ d, onClose }: { d: Drive; onClose: () => void }) {
  const { update } = useStore()
  const [l, setL] = useState(d.logistics)
  const [day0, setDay0] = useState(d.day0.date?.slice(0, 10) ?? '')
  const save = () => {
    update(s => ({ ...s, drives: s.drives.map(x => x.id === d.id ? { ...x, logistics: l, day0: day0 ? { ...x.day0, requested: true, date: `${day0}T09:00:00+05:30` } : x.day0 } : x) }), 'Logistics saved. The TPO and students were told')
    onClose()
  }
  return (
    <Modal open onClose={onClose} title="Edit dates and logistics" sub="The TPO and students are told about any change." footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={save}>Save</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Mode"><select className={inputCls} value={l.mode} onChange={e => setL({ ...l, mode: e.target.value as typeof l.mode })}>{['Virtual', 'On campus', 'Hybrid'].map(m => <option key={m}>{m}</option>)}</select></Field>
        <Field label="Venue"><input className={inputCls} value={l.venue} onChange={e => setL({ ...l, venue: e.target.value })} /></Field>
        <Field label="Labs for the test"><input type="number" min={0} className={inputCls} value={l.labs} onChange={e => setL({ ...l, labs: Math.max(0, +e.target.value) })} /></Field>
        <Field label="Travelling from HR"><input type="number" min={0} className={inputCls} value={l.travelers} onChange={e => setL({ ...l, travelers: Math.max(0, +e.target.value) })} /></Field>
        <Field label="Day-0 date"><input type="date" className={inputCls} value={day0} onChange={e => setDay0(e.target.value)} /></Field>
      </div>
    </Modal>
  )
}
