import { useState } from 'react'
import { Video, Eye, ClipboardEdit, CalendarClock, History, Lock, CalendarCheck } from 'lucide-react'
import { useStore } from '../store'
import * as E from '../logic/engine'
import { VERDICT_LABEL } from '../logic/engine'
import type { Candidate, Scorecard, Slot, Verdict } from '../logic/types'
import { fmtDT, relative, toMs } from '../logic/time'
import { Avatar, Button, Card, CardHead, DotChip, Drawer, Empty, Field, Modal, Pill, SourceTag, Stars, cx, inputCls } from '../components/ui'

interface Item { slot: Slot; c: Candidate; mine?: Scorecard }

// Students in interviews are shortlisted, so their names show. Contact details never do here.
const shownName = (c: Candidate) => (E.piiVisible(c) ? c.name : E.maskName(c))

export function MyInterviews() {
  const { s, toast } = useStore()
  const user = E.me(s)
  const [view, setView] = useState<Candidate | null>(null)
  const [scoring, setScoring] = useState<Item | null>(null)
  const [past, setPast] = useState<Item | null>(null)
  const items: Item[] = s.slots
    .filter(sl => sl.panelIds.includes(s.me) && sl.candidateId && E.memberSeesDrive(user, sl.driveId))
    .map(sl => { const c = E.byId(s.candidates, sl.candidateId)!; return { slot: sl, c, mine: c?.scorecards.find(k => k.panelistId === s.me) } })
    .filter(x => x.c)
  const upcoming = items.filter(x => !x.mine && ['slot_booked', 'interviewing'].includes(x.c.stage)).sort((a, b) => toMs(a.slot.at) - toMs(b.slot.at))
  const done = items.filter(x => x.mine).sort((a, b) => toMs(b.slot.at) - toMs(a.slot.at))
  const first = user.name.split(' ')[0]
  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2"><h1 className="text-2xl font-bold tracking-tight text-slate-900">My interviews</h1><DotChip tone={upcoming.length ? 'amber' : 'green'}>{upcoming.length ? `${upcoming.length} need you` : 'All done'}</DotChip></div>
          <p className="mt-1 text-sm text-slate-500">Hello {first}. These are only the interviews you are on. Give feedback right after each call.</p>
        </div>
      </div>

      <Card pad={false}>
        <div className="px-5 pt-5"><CardHead title={<span className="flex flex-wrap items-center gap-2">Upcoming <SourceTag src="HirePro" /></span>} sub="Interviews assigned to you that still need your feedback" icon={CalendarClock} tone="blue" /></div>
        {upcoming.length ? (
          <div className="divide-y divide-slate-100 border-t border-slate-100">
            {upcoming.map(it => {
              const { slot, c } = it
              const started = toMs(slot.at) <= toMs(s.now)
              const role = E.roleOf(s, c), col = E.collegeOf(s, c.collegeId)
              return (
                <div key={slot.id} data-slot={slot.id} data-drive={slot.driveId} className="flex flex-wrap items-center gap-3 px-5 py-3.5">
                  <div className="w-36 shrink-0"><p className="text-[13px] font-semibold text-slate-900">{fmtDT(slot.at).replace(' IST', '')}</p><p className="text-[11px] text-slate-500">{relative(slot.at, s.now)} · {slot.round}</p></div>
                  <Avatar name={c.name} size="sm" />
                  <div className="min-w-[160px] flex-1"><p className="text-[13px] font-semibold text-slate-800">{shownName(c)}</p><p className="truncate text-[11px] text-slate-500">{col.short} · {role.title}</p></div>
                  <Pill tone={started ? 'amber' : 'blue'}>{started ? 'Feedback due' : 'Upcoming'}</Pill>
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" variant="secondary" icon={Video} onClick={() => toast(`Opening the call at ${slot.link} (demo, no real call)`, 'info')}>Join call</Button>
                    <Button size="sm" variant="secondary" icon={Eye} onClick={() => setView(c)}>View student</Button>
                    <Button size="sm" icon={ClipboardEdit} disabled={!started} title={started ? undefined : 'Opens when the interview starts'} onClick={() => setScoring(it)}>Give feedback</Button>
                  </div>
                </div>
              )
            })}
          </div>
        ) : <div className="px-5 pb-5"><Empty icon={CalendarCheck} title="Nothing waiting for you" sub="When HR adds you to an interview panel, it shows up here with the call link." /></div>}
      </Card>

      <Card pad={false} className="mt-6">
        <div className="px-5 pt-5"><CardHead title={<span className="flex flex-wrap items-center gap-2">Past interviews <SourceTag src="HirePro" /></span>} sub="Feedback you already gave. Read only." icon={History} tone="slate" /></div>
        {done.length ? (
          <div className="overflow-x-auto border-t border-slate-100">
            <table className="w-full text-[13px]">
              <thead><tr className="bg-slate-50/60 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-500"><th className="px-5 py-2.5">Student</th><th className="px-3 py-2.5">When</th><th className="px-3 py-2.5">Your verdict</th><th className="px-3 py-2.5">Your average</th><th className="px-5 py-2.5 text-right" /></tr></thead>
              <tbody>{done.map(it => (
                <tr key={it.slot.id} data-drive={it.slot.driveId} className="border-t border-slate-100">
                  <td className="px-5 py-3"><span className="flex items-center gap-2.5"><Avatar name={it.c.name} size="sm" /><span><b className="block text-slate-800">{shownName(it.c)}</b><span className="text-[11px] text-slate-500">{E.collegeOf(s, it.c.collegeId).short} · {E.roleOf(s, it.c).title}</span></span></span></td>
                  <td className="px-3 py-3 text-[12px] text-slate-600">{fmtDT(it.slot.at)}</td>
                  <td className="px-3 py-3"><Pill tone={it.mine!.verdict === 'no_hire' ? 'red' : it.mine!.verdict === 'waitlist' ? 'amber' : 'green'}>{VERDICT_LABEL[it.mine!.verdict]}</Pill></td>
                  <td className="px-3 py-3 font-semibold text-slate-800">{E.cardAvg(it.mine!).toFixed(1)} / 5</td>
                  <td className="px-5 py-3 text-right"><button onClick={() => setPast(it)} className="rounded-lg bg-blue-50 px-2.5 py-1.5 text-[12px] font-semibold text-blue-700 hover:bg-blue-100">See feedback</button></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        ) : <p className="px-5 pb-5 text-[13px] text-slate-500">No feedback given yet. Finished interviews show here.</p>}
      </Card>

      <StudentDrawer c={view} onClose={() => setView(null)} />
      {scoring && <FeedbackModal item={scoring} onClose={() => setScoring(null)} />}
      {past && <PastModal item={past} onClose={() => setPast(null)} />}
    </>
  )
}

// 9.1 View student: short read-only profile, no contact details
function StudentDrawer({ c, onClose }: { c: Candidate | null; onClose: () => void }) {
  const { s } = useStore()
  if (!c) return null
  const col = E.collegeOf(s, c.collegeId), role = E.roleOf(s, c)
  const Row = ({ l, v }: { l: string; v: string }) => <div className="rounded-lg bg-slate-50 px-3 py-2"><p className="text-[11px] text-slate-500">{l}</p><p className="text-[13px] font-semibold text-slate-800">{v}</p></div>
  return (
    <Drawer open onClose={onClose} title={shownName(c)} sub={`${col.name} · ${role.title}`} width="max-w-lg">
      <div className="space-y-5">
        <div className="grid grid-cols-2 gap-2">
          <Row l="Branch and batch" v={`${c.branch} · ${c.batch}`} />
          <Row l="CGPA (registrar verified)" v={E.piiVisible(c) ? c.cgpa.toFixed(2) : 'Hidden until shortlisted'} />
          <Row l="Backlogs" v={String(c.backlogs)} />
          <Row l="AIVI score (AES)" v={String(c.aes)} />
          <Row l="Test score" v={c.test ? `${c.test.score}% · ${c.test.vendor}` : 'No test yet'} />
          <Row l="Test sections" v={c.test ? `DSA ${c.test.sections.dsa} · SQL ${c.test.sections.sql} · Aptitude ${c.test.sections.aptitude}` : '—'} />
        </div>
        {c.skills.length > 0 && <div><p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">Skills</p><div className="flex flex-wrap gap-1.5">{c.skills.map(k => <Pill key={k} tone="slate">{k}</Pill>)}</div></div>}
        <div><p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">Recorded answer · {c.star.topic}</p><p className="rounded-lg bg-slate-50 p-3 text-[12.5px] text-slate-700">{c.star.situation} {c.star.result}</p></div>
        <p className="flex items-center gap-1.5 rounded-lg bg-amber-50 px-3 py-2 text-[12px] text-amber-800"><Lock className="h-3.5 w-3.5" />Phone and email are hidden for panelists. HR handles all contact.</p>
      </div>
    </Drawer>
  )
}

// 9.2 Scorecard: empty form, signed-in panelist is the author
function FeedbackModal({ item, onClose }: { item: Item; onClose: () => void }) {
  const { s, update } = useStore()
  const { c, slot } = item
  const [t, setT] = useState(0), [co, setCo] = useState(0), [ps, setPs] = useState(0)
  const [verdict, setVerdict] = useState<Verdict | ''>('')
  const [notes, setNotes] = useState('')
  const missing: string[] = []
  if (!t || !co || !ps) missing.push('rate all three')
  if (!verdict) missing.push('pick a verdict')
  const why = missing.length ? `To submit, ${missing.join(' and ')}.` : ''
  const submit = () => {
    if (!verdict) return
    const next = E.runAutomations(E.submitScorecard(s, c.id, { panelistId: s.me, round: slot.round, technical: t, communication: co, problemSolving: ps, verdict, notes: notes.trim() }))
    const after = E.byId(next.candidates, c.id)!
    const left = E.missingScorers(next, after).length
    const name = shownName(after)
    const msg = after.stage === 'offer_ready' ? `Feedback sent. Every panelist has scored, so ${name} is Ready for offer`
      : after.stage === 'waitlisted' ? `Feedback sent. ${name} moved to the waitlist`
      : after.stage === 'rejected' ? `Feedback sent. ${name} is not moving forward`
      : left ? `Feedback sent. Waiting for ${left} more panelist${left === 1 ? '' : 's'}` : 'Feedback sent'
    update(() => next, msg)
    onClose()
  }
  const SCALES: [string, number, (n: number) => void][] = [['Technical', t, setT], ['Communication', co, setCo], ['Problem solving', ps, setPs]]
  return (
    <Modal open onClose={onClose} title={`Feedback for ${shownName(c)}`} sub={`${slot.round} · ${fmtDT(slot.at)} · you are the author`} footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button disabled={!!why} title={why || undefined} onClick={submit}>Submit</Button></>}>
      <div className="space-y-4">
        {SCALES.map(([l, v, f]) => (
          <div key={l} className="flex items-center justify-between gap-3"><span className="text-[13px] text-slate-700">{l} <span className="text-[11px] text-slate-400">(1 to 5)</span></span><div role="group" aria-label={l}><Stars value={v} onChange={f} /></div></div>
        ))}
        <Field label="Verdict"><select aria-label="Verdict" className={inputCls} value={verdict} onChange={e => setVerdict(e.target.value as Verdict)}><option value="">Pick one</option>{(Object.keys(VERDICT_LABEL) as Verdict[]).map(v => <option key={v} value={v}>{VERDICT_LABEL[v]}</option>)}</select></Field>
        <Field label="Note for HR (optional)"><textarea aria-label="Note for HR" rows={3} className={cx(inputCls, 'h-auto py-2')} value={notes} onChange={e => setNotes(e.target.value)} placeholder="What stood out?" /></Field>
        {why ? <p className="text-[12px] text-slate-500">{why}</p> : <p className="rounded-lg bg-slate-50 px-3 py-2 text-[12px] text-slate-600">Your average is <b>{((t + co + ps) / 3).toFixed(1)}</b>. Once every panelist has scored, an average of 4 or more moves the student to Ready for offer.</p>}
      </div>
    </Modal>
  )
}

// 9.3 Read-only feedback I gave
function PastModal({ item, onClose }: { item: Item; onClose: () => void }) {
  const k = item.mine!
  return (
    <Modal open onClose={onClose} title={`Your feedback for ${shownName(item.c)}`} sub={`${k.round} · given ${fmtDT(k.at)}`} footer={<Button variant="secondary" onClick={onClose}>Close</Button>}>
      <div className="space-y-3">
        {([['Technical', k.technical], ['Communication', k.communication], ['Problem solving', k.problemSolving]] as const).map(([l, v]) => <div key={l} className="flex items-center justify-between"><span className="text-[13px] text-slate-700">{l}</span><Stars value={v} /></div>)}
        <div className="flex items-center justify-between"><span className="text-[13px] text-slate-700">Verdict</span><Pill tone={k.verdict === 'no_hire' ? 'red' : k.verdict === 'waitlist' ? 'amber' : 'green'}>{VERDICT_LABEL[k.verdict]}</Pill></div>
        <div><p className="text-[11px] text-slate-500">Note</p><p className="mt-0.5 rounded-lg bg-slate-50 px-3 py-2 text-[13px] text-slate-700">{k.notes || 'No note added.'}</p></div>
      </div>
    </Modal>
  )
}
