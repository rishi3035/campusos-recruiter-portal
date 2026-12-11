import { useState } from 'react'
import { Video, CalendarPlus, BellRing, ClipboardEdit, CheckCircle2, Mic, MessageCircle } from 'lucide-react'
import { useStore } from '../store'
import * as E from '../logic/engine'
import type { Candidate } from '../logic/types'
import { addHours, dayKey, fmtDate, fmtTime, fmtWeekday, toMs } from '../logic/time'
import { Avatar, Button, Card, CardHead, Field, Modal, PageHead, Pill, Tabs, cx, inputCls } from '../components/ui'
import { Dossier, ScorecardModal, StagePill, displayName } from '../components/Candidate'

export function Interviews() {
  const { s, update } = useStore()
  const [tab, setTab] = useState<'schedule' | 'scorecards' | 'star'>('schedule')
  const [open, setOpen] = useState<string | null>(null)
  const [score, setScore] = useState<Candidate | null>(null)
  const [adding, setAdding] = useState(false)
  const blind = s.settings.blindMode
  const slots = s.slots.filter(sl => s.drives.find(d => d.id === sl.driveId)?.status === 'live').sort((a, b) => toMs(a.at) - toMs(b.at))
  const days = [...new Set(slots.map(sl => dayKey(sl.at)))]
  const needScore = s.candidates.filter(c => ['interviewing', 'slot_booked'].includes(c.stage) && c.slotId && toMs(s.slots.find(x => x.id === c.slotId)!.at) <= toMs(s.now))
  const starQ = s.candidates.filter(c => ['shortlisted', 'slot_booked'].includes(c.stage))
  const r3 = E.rule(s, 'r3_reminders')

  return (
    <>
      <PageHead eyebrow="Steps 12–15 · Interview" title="Interviews" sub="Students book their own slot from a WhatsApp link. Calendar invites and video links go out on booking. Rule 2 moves a student once every panelist has scored." right={<Button icon={CalendarPlus} onClick={() => setAdding(true)}>Add panel slot</Button>} />
      <Tabs value={tab} onChange={setTab} tabs={[{ id: 'schedule', label: 'Schedule', n: slots.filter(x => toMs(x.at) >= toMs(s.now)).length }, { id: 'scorecards', label: 'Scorecards due', n: needScore.filter(c => E.missingScorers(s, c).length).length }, { id: 'star', label: 'Async STAR review', n: starQ.length }]} />

      {tab === 'schedule' && (
        <div className="mt-4 space-y-5">
          {days.map(day => (
            <div key={day}>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">{fmtWeekday(`${day}T12:00:00+05:30`)}, {fmtDate(`${day}T12:00:00+05:30`)}{day === dayKey(s.now) && <span className="ml-2 rounded bg-blue-600 px-1.5 py-0.5 text-[10px] text-white">Today</span>}</p>
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {slots.filter(sl => dayKey(sl.at) === day).map(sl => {
                  const c = s.candidates.find(x => x.id === sl.candidateId)
                  const past = toMs(sl.at) < toMs(s.now)
                  const col = E.collegeOf(s, s.drives.find(d => d.id === sl.driveId)!.collegeId)
                  return (
                    <Card key={sl.id} className={cx('!p-4', !c && 'border-dashed bg-slate-50/60')}>
                      <div className="flex items-center justify-between"><p className="text-sm font-bold text-slate-900">{fmtTime(sl.at)}</p><Pill tone={c ? (past ? 'slate' : 'blue') : 'green'}>{c ? (past ? 'Held' : 'Booked') : 'Open'}</Pill></div>
                      <p className="mt-0.5 text-[11px] text-slate-500">{sl.round} · {col.short}</p>
                      {c ? (
                        <button onClick={() => setOpen(c.id)} className="mt-3 flex w-full items-center gap-2 text-left"><Avatar name={c.name} size="sm" masked={blind && !E.piiVisible(c)} /><span className="flex-1 truncate text-[13px] font-semibold text-slate-800">{displayName(c, blind)}</span><StagePill c={c} /></button>
                      ) : <p className="mt-3 text-xs text-slate-400">Shown to shortlisted students in their booking link</p>}
                      <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5"><span className="truncate text-[11px] text-slate-500">{sl.panelIds.map(p => E.memberName(s, p)).join(', ')}</span><span className="flex shrink-0 items-center gap-1 text-[11px] text-blue-600"><Video className="h-3.5 w-3.5" />Meet</span></div>
                    </Card>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'scorecards' && (
        <Card className="mt-4">
          <CardHead title="Scorecards due" sub={`Rule 3 reminds panelists ${r3.params.panelHours} hours after the interview`} icon={ClipboardEdit} tone="orange" />
          <div className="divide-y divide-slate-100">
            {needScore.map(c => {
              const miss = E.missingScorers(s, c), panel = E.requiredPanel(s, c), avg = E.panelAvg(c)
              const sl = s.slots.find(x => x.id === c.slotId)!
              return (
                <div key={c.id} className="flex flex-wrap items-center gap-3 py-3">
                  <Avatar name={c.name} size="sm" masked={blind && !E.piiVisible(c)} />
                  <button onClick={() => setOpen(c.id)} className="min-w-[160px] text-left"><p className="text-[13px] font-semibold text-slate-800">{displayName(c, blind)}</p><p className="text-[11px] text-slate-500">{fmtDate(sl.at)}, {fmtTime(sl.at)}</p></button>
                  <div className="flex flex-1 flex-wrap gap-1.5">{panel.map(p => <Pill key={p} tone={miss.includes(p) ? 'orange' : 'green'}>{miss.includes(p) ? '' : <CheckCircle2 className="h-3 w-3" />}{E.memberName(s, p)}</Pill>)}</div>
                  {avg !== null && <span className="text-xs text-slate-500">avg {avg.toFixed(2)}</span>}
                  {miss.length > 0 ? <><Button size="sm" variant="secondary" icon={BellRing} onClick={() => update(x => ({ ...x, candidates: x.candidates.map(y => y.id === c.id ? { ...y, history: [...y.history, { at: x.now, stage: 'note' as const, by: 'Rule 3 · Reminder', note: `Scorecard reminder sent to ${miss.map(m => E.memberName(x, m)).join(', ')}` }] } : y) }), `Reminder sent to ${miss.map(m => E.memberName(s, m)).join(', ')}`)}>Remind</Button><Button size="sm" icon={ClipboardEdit} onClick={() => setScore(c)}>Add scorecard</Button></> : <Pill tone="green">All scored</Pill>}
                </div>
              )
            })}
            {!needScore.length && <p className="py-6 text-center text-sm text-slate-500">No interviews waiting for scores.</p>}
          </div>
        </Card>
      )}

      {tab === 'star' && (
        <Card className="mt-4">
          <CardHead title="Async STAR round" sub="Students answered once in CampusOS. Review the answer and speech telemetry before the live panel." icon={Mic} tone="violet" />
          <div className="grid gap-3 md:grid-cols-2">
            {starQ.map(c => (
              <button key={c.id} onClick={() => setOpen(c.id)} className="rounded-xl border border-slate-200 p-4 text-left hover:border-blue-300">
                <div className="flex items-center gap-2"><Avatar name={c.name} size="sm" masked={blind && !E.piiVisible(c)} /><p className="flex-1 text-[13px] font-semibold text-slate-800">{displayName(c, blind)}</p><Pill tone="violet"><MessageCircle className="h-3 w-3" />{c.star.topic}</Pill></div>
                <p className="mt-2 line-clamp-2 text-xs text-slate-600">{c.star.situation} {c.star.result}</p>
                <div className="mt-2 flex flex-wrap gap-1.5"><Pill tone="blue">{c.star.wpm} WPM</Pill><Pill tone={c.star.fillerPct < 3 ? 'green' : 'amber'}>Filler {c.star.fillerPct}%</Pill><Pill tone={c.star.clarity === 'High' ? 'green' : 'amber'}>Clarity {c.star.clarity}</Pill></div>
              </button>
            ))}
          </div>
        </Card>
      )}

      <Dossier id={open} onClose={() => setOpen(null)} />
      {score && <ScorecardModal c={score} onClose={() => setScore(null)} />}
      {adding && <AddSlot onClose={() => setAdding(false)} />}
    </>
  )
}

function AddSlot({ onClose }: { onClose: () => void }) {
  const { s, update } = useStore()
  const live = s.drives.filter(d => d.status === 'live')
  const [drive, setDrive] = useState(live[0]?.id ?? '')
  const [date, setDate] = useState('2026-12-17'), [time, setTime] = useState('11:00')
  const [panel, setPanel] = useState<string[]>(['m-ananya', 'm-rahul'])
  const panelists = s.members.filter(m => m.role === 'panelist' || m.role === 'hiring_manager')
  return (
    <Modal open onClose={onClose} title="Add a panel slot" sub="Open slots appear in every shortlisted student's booking link for that drive." footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button disabled={!panel.length} onClick={() => { update(x => { const at = `${date}T${time}:00+05:30`; const id = `sl-${Date.now()}`; return { ...x, slots: [...x.slots, { id, driveId: drive, at: toMs(at) > toMs(x.now) ? at : addHours(x.now, 24), round: 'Technical panel', panelIds: panel, link: `meet.rsystems-demo.com/${id}` }] } }, 'Slot added and calendar hold sent to the panel'); onClose() }}>Add slot</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2"><Field label="Drive"><select className={inputCls} value={drive} onChange={e => setDrive(e.target.value)}>{live.map(d => <option key={d.id} value={d.id}>{E.collegeOf(s, d.collegeId).short} · {s.roles.find(r => r.id === d.roleId)!.title}</option>)}</select></Field></div>
        <Field label="Date"><input type="date" className={inputCls} value={date} onChange={e => setDate(e.target.value)} /></Field>
        <Field label="Time (IST)"><input type="time" className={inputCls} value={time} onChange={e => setTime(e.target.value)} /></Field>
        <div className="sm:col-span-2"><Field label="Panel"><div className="flex flex-wrap gap-1.5">{panelists.map(m => <button key={m.id} onClick={() => setPanel(p => p.includes(m.id) ? p.filter(x => x !== m.id) : [...p, m.id])} className={cx('rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset', panel.includes(m.id) ? 'bg-blue-600 text-white ring-blue-600' : 'text-slate-600 ring-slate-200')}>{m.name}</button>)}</div></Field></div>
      </div>
    </Modal>
  )
}
