import { useEffect, useState } from 'react'
import { Play, Square, ShieldCheck, Lock, Phone, Mail, GraduationCap, Clock3, CheckCircle2, AlertTriangle, CalendarClock, Send, Video as VideoIcon, Sparkles } from 'lucide-react'
import type { Candidate, Verdict } from '../logic/types'
import * as E from '../logic/engine'
import { STAGE_META, VERDICT_LABEL } from '../logic/engine'
import { fmtDT, fmtDate, relative } from '../logic/time'
import { useStore } from '../store'
import { Avatar, Bar, Button, Card, Drawer, Field, Modal, Pill, Stars, cx, inputCls, lpa } from './ui'

export function StagePill({ c }: { c: Candidate }) {
  const m = STAGE_META[c.stage]
  return <Pill tone={m.tone}>{m.label}</Pill>
}

export function displayName(c: Candidate, blind: boolean) {
  return blind && !E.piiVisible(c) ? E.maskName(c) : c.name
}

export function aesTone(n: number) { return n >= 85 ? 'text-emerald-600' : n >= 75 ? 'text-blue-600' : n >= 65 ? 'text-amber-600' : 'text-slate-500' }

export function Dossier({ id, onClose }: { id: string | null; onClose: () => void }) {
  const { s, update } = useStore()
  const c = s.candidates.find(x => x.id === id)
  const [modal, setModal] = useState<string | null>(null)
  if (!c) return null
  const role = E.roleOf(s, c), col = E.collegeOf(s, c.collegeId)
  const open = E.piiVisible(c)
  const blind = true // 3.0: names stay hidden until shortlist, same as the college table (Zero-PII pre-shortlist)
  const name = displayName(c, blind)
  const actions = E.allowedActions(c)
  const avg = E.panelAvg(c)
  const missing = E.missingScorers(s, c)
  const by = E.memberName(s, s.me)

  const act = (a: string) => {
    switch (a) {
      case 'check_eligibility': return update(x => E.runAutomations(x), 'Registrar check ran')
      case 'shortlist': return update(x => E.shortlist(x, c.id, by), `${c.name} shortlisted. Booking link sent`)
      case 'mark_held': return update(x => E.markInterviewHeld(x, c.id), 'Interview marked as held')
      case 'waitlist': return update(x => E.waitlist(x, c.id, by), `${c.name} moved to the waitlist`)
      case 'promote': return update(x => E.promoteFromWaitlist(x, c.id, by), `${c.name} is offer ready`)
      case 'send_offer': return update(x => E.sendOffers(x, [c.id], s.me, 'Portal'), `Offer sent to ${c.name} for Aadhaar eSign`)
      case 'esign': return update(x => E.esign(x, c.id), `${c.name} e-signed with Aadhaar`)
      case 'decline': return update(x => E.declineOffer(x, c.id), `${c.name} declined. Backfill rule ran`)
      case 'tpo_lock': return update(x => E.tpoLock(x, c.id), `${col.short} TPO locked ${c.name} as Placed`)
      case 'renege': return update(x => E.renege(x, c.id), `Renege recorded. Backfill rule ran`)
      case 'push_hrms': return update(x => E.pushHrms(x, c.id), `${c.name} pushed to ${s.company.hrms}`)
      case 'mark_joined': return update(x => E.markJoined(x, c.id, true), `${c.name} joined on Day 1`)
      case 'reject': return update(x => E.reject(x, c.id, by), `${c.name} rejected. Branded note goes out after the delay`)
      default: setModal(a)
    }
  }

  return (
    <Drawer open={!!id} onClose={onClose} width="max-w-3xl"
      title={<div className="flex items-center gap-3"><Avatar name={c.name} size="lg" masked={blind && !open} /><div><h2 className="text-lg font-semibold text-slate-900">{name}</h2><p className="text-xs text-slate-500">{c.branch} · Batch {c.batch} · {col.name} · Roll {c.roll}</p><div className="mt-1 flex flex-wrap gap-1.5"><StagePill c={c} /><Pill tone="slate">{role.title}</Pill></div></div></div>}
      footer={actions.length ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-auto text-[11px] text-slate-500">Next steps allowed at <b>{STAGE_META[c.stage].label}</b>. Stage order is enforced.</span>
          {actions.map(a => <Button key={a} size="sm" variant={a === 'reject' || a === 'renege' || a === 'decline' ? 'danger' : ['send_offer', 'shortlist', 'promote', 'push_hrms', 'scorecard', 'book_slot', 'record_score', 'tpo_lock', 'esign', 'mark_joined'].includes(a) ? 'primary' : 'secondary'} onClick={() => act(a)}>{E.ACTION_LABEL[a]}</Button>)}
        </div>
      ) : undefined}>
      <div className="space-y-5">
        <div className="grid gap-3 sm:grid-cols-4">
          <Card className="sm:col-span-1"><p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">AES</p><p className={cx('text-3xl font-bold', aesTone(c.aes))}>{c.aes}</p><Pill tone="indigo" className="mt-1"><Sparkles className="h-3 w-3" />AIVI Computed</Pill></Card>
          <Card className="sm:col-span-3">
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-400">4-pillar breakdown</p>
            <div className="grid grid-cols-2 gap-x-5 gap-y-2">
              {([['Technical', c.pillars.technical], ['Communication', c.pillars.communication], ['Problem solving', c.pillars.problemSolving], ['Behavioural', c.pillars.behavioural]] as const).map(([l, v]) => (
                <div key={l}><div className="mb-1 flex justify-between text-xs"><span className="text-slate-600">{l}</span><b className="text-slate-800">{v}</b></div><Bar value={v} /></div>
              ))}
            </div>
          </Card>
        </div>

        <Card>
          <div className="grid gap-4 sm:grid-cols-3">
            <Info icon={GraduationCap} label="CGPA (registrar)" value={open ? c.cgpa.toFixed(2) : `≥ ${role.bar.minCgpa} verified`} locked={!open} />
            <Info icon={Phone} label="Phone" value={open ? c.phone : 'Unlocks at shortlist'} locked={!open} />
            <Info icon={Mail} label="Email" value={open ? c.email : 'Unlocks at shortlist'} locked={!open} />
          </div>
          <p className="mt-3 flex items-center gap-1.5 text-[11px] text-slate-500"><ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />DPDP: contact details and exact CGPA stay masked until Rule 1 shortlists the student. Backlogs: {c.backlogs}. Skills: {c.skills.join(', ')}.</p>
        </Card>

        {c.test && (
          <Card>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><p className="text-sm font-semibold text-slate-900">Assessment · {c.test.vendor}</p><span className="text-xs text-slate-500">Received {fmtDT(c.test.at)} · cutoff {role.testCutoff}%</span></div>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
              <div><p className="text-[11px] text-slate-500">Score</p><p className={cx('text-2xl font-bold', c.test.score >= role.testCutoff ? 'text-emerald-600' : 'text-red-600')}>{c.test.score}%</p></div>
              {(['dsa', 'sql', 'aptitude'] as const).map(k => <div key={k}><p className="text-[11px] uppercase text-slate-500">{k}</p><p className="text-lg font-semibold text-slate-800">{c.test!.sections[k]}%</p></div>)}
              <div><p className="text-[11px] text-slate-500">Proctor flags</p><p className={cx('text-lg font-semibold', c.test.proctorFlags ? 'text-amber-600' : 'text-emerald-600')}>{c.test.proctorFlags}</p></div>
            </div>
          </Card>
        )}

        <StarCard c={c} />

        {(c.scorecards.length > 0 || c.slotId) && (
          <Card>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-slate-900">Panel scorecards</p>
              <div className="flex items-center gap-2">{avg !== null && <Pill tone={avg >= 4 ? 'green' : avg >= 3.5 ? 'amber' : 'red'}>Average {avg.toFixed(2)} / 5</Pill>}{missing.length > 0 && <Pill tone="orange">Waiting on {missing.map(m => E.memberName(s, m).split(' ')[0]).join(', ')}</Pill>}</div>
            </div>
            {c.slotId && (() => { const sl = s.slots.find(x => x.id === c.slotId)!; return <p className="mb-3 flex items-center gap-1.5 text-xs text-slate-500"><VideoIcon className="h-3.5 w-3.5" />{sl.round} · {fmtDT(sl.at)} · {sl.link}</p> })()}
            <div className="space-y-2">
              {c.scorecards.map(k => (
                <div key={k.panelistId} className="rounded-lg border border-slate-100 bg-slate-50 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-[13px] font-semibold text-slate-800">{E.memberName(s, k.panelistId)}</p><div className="flex gap-1.5"><Pill tone={k.verdict === 'strong_hire' || k.verdict === 'hire' ? 'green' : k.verdict === 'waitlist' ? 'amber' : 'red'}>{VERDICT_LABEL[k.verdict]}</Pill><Pill tone="slate">{E.cardAvg(k).toFixed(1)}</Pill></div></div>
                  <p className="mt-1 text-xs text-slate-500">Technical {k.technical} · Communication {k.communication} · Problem solving {k.problemSolving}</p>
                  {k.notes && <p className="mt-1 text-xs italic text-slate-600">“{k.notes}”</p>}
                </div>
              ))}
            </div>
          </Card>
        )}

        {c.offer && (
          <Card>
            <div className="mb-3 flex items-center justify-between"><p className="text-sm font-semibold text-slate-900">Offer</p>{c.offer.esign && <Pill tone={c.offer.esign.status === 'signed' ? 'green' : 'orange'}>{c.offer.esign.status === 'signed' ? 'Aadhaar eSign done' : 'Waiting for eSign'}</Pill>}</div>
            <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
              <div><p className="text-[11px] text-slate-500">CTC</p><p className="font-semibold">{lpa(c.offer.ctcLpa)}</p></div>
              <div><p className="text-[11px] text-slate-500">Joining bonus</p><p className="font-semibold">₹{c.offer.joiningBonus.toLocaleString('en-IN')}</p></div>
              <div><p className="text-[11px] text-slate-500">Joining</p><p className="font-semibold">{fmtDate(c.offer.joiningDate)} {c.offer.joiningDate.slice(0, 4)}</p></div>
              <div><p className="text-[11px] text-slate-500">Expires</p><p className="font-semibold">{fmtDT(c.offer.expiresAt)}</p></div>
            </div>
            {c.offer.approvalChannel && <p className="mt-2 text-xs text-slate-500">Approved by {E.memberName(s, c.offer.approvedBy)} in {c.offer.approvalChannel}. Renege risk: <b className={E.renegeRisk(c) === 'High' ? 'text-red-600' : E.renegeRisk(c) === 'Medium' ? 'text-amber-600' : 'text-emerald-600'}>{E.renegeRisk(c)}</b> ({c.otherOffers} other offer{c.otherOffers === 1 ? '' : 's'} on the TPO board)</p>}
          </Card>
        )}

        <Card>
          <p className="mb-3 text-sm font-semibold text-slate-900">Timeline</p>
          <ol className="relative space-y-3 border-l border-slate-200 pl-4">
            {[...c.history].reverse().map((h, i) => (
              <li key={i} className="relative">
                <span className={cx('absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full ring-2 ring-white', h.stage === 'note' ? 'bg-slate-300' : 'bg-blue-600')} />
                <p className="text-[13px] text-slate-700"><b className="font-semibold">{h.stage === 'note' ? h.by : STAGE_META[h.stage].label}</b>{h.stage !== 'note' && <span className="text-slate-400"> · {h.by}</span>}</p>
                <p className="text-xs text-slate-500">{h.note}</p>
                <p className="text-[11px] text-slate-400">{fmtDT(h.at)}</p>
              </li>
            ))}
          </ol>
        </Card>
      </div>
      {modal === 'scorecard' && <ScorecardModal c={c} onClose={() => setModal(null)} />}
      {modal === 'book_slot' && <SlotModal c={c} onClose={() => setModal(null)} />}
      {modal === 'record_score' && <ScoreModal c={c} onClose={() => setModal(null)} />}
      {modal === 'rate' && <RateModal c={c} onClose={() => setModal(null)} />}
    </Drawer>
  )
}

function Info({ icon: I, label, value, locked }: { icon: React.ComponentType<{ className?: string }>; label: string; value: string; locked?: boolean }) {
  return <div><p className="flex items-center gap-1 text-[11px] text-slate-500"><I className="h-3.5 w-3.5" />{label}</p><p className={cx('mt-0.5 flex items-center gap-1 text-[13px] font-semibold', locked ? 'text-slate-400' : 'text-slate-800')}>{locked && <Lock className="h-3 w-3" />}{value}</p></div>
}

export function StarCard({ c }: { c: Candidate }) {
  const [playing, setPlaying] = useState(false)
  useEffect(() => () => { try { window.speechSynthesis?.cancel() } catch { /* */ } }, [])
  const s = c.star
  const play = () => {
    try {
      const synth = window.speechSynthesis
      if (!synth) return
      if (playing) { synth.cancel(); setPlaying(false); return }
      const u = new SpeechSynthesisUtterance(`${s.situation} ${s.task} ${s.action} ${s.result}`)
      u.rate = Math.max(0.8, Math.min(1.3, s.wpm / 140)); u.lang = 'en-IN'
      u.onend = () => setPlaying(false)
      synth.speak(u); setPlaying(true)
    } catch { setPlaying(false) }
  }
  const tone = s.clarity === 'High' ? 'green' : s.clarity === 'Medium' ? 'amber' : 'red'
  return (
    <Card>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div><p className="text-sm font-semibold text-slate-900">Async STAR answer · “{s.topic}”</p><p className="text-xs text-slate-500">Recorded once in CampusOS, reused by every employer. {Math.floor(s.durationSec / 60)}:{String(s.durationSec % 60).padStart(2, '0')} long</p></div>
        <Button size="sm" variant={playing ? 'dark' : 'secondary'} icon={playing ? Square : Play} onClick={play}>{playing ? 'Stop' : 'Play answer'}</Button>
      </div>
      <div className="mb-3 flex flex-wrap gap-1.5"><Pill tone="blue">{s.wpm} WPM</Pill><Pill tone={s.fillerPct < 3 ? 'green' : 'amber'}>Filler words {s.fillerPct}%</Pill><Pill tone={tone}>Clarity {s.clarity}</Pill>{c.asyncStar && <Pill tone="violet">AI STAR score {c.asyncStar.score}/5</Pill>}</div>
      <dl className="grid gap-2 text-[13px] sm:grid-cols-2">
        {(['situation', 'task', 'action', 'result'] as const).map(k => <div key={k} className="rounded-lg bg-slate-50 p-3"><dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{k}</dt><dd className="mt-0.5 text-slate-700">{s[k]}</dd></div>)}
      </dl>
      <p className="mt-2 text-[11px] text-slate-400">Audio is the device voice reading the transcript in this demo.</p>
    </Card>
  )
}

export function ScorecardModal({ c, onClose }: { c: Candidate; onClose: () => void }) {
  const { s, update } = useStore()
  const panel = E.requiredPanel(s, c)
  const [pid, setPid] = useState(E.missingScorers(s, c)[0] ?? panel[0] ?? s.me)
  const [t, setT] = useState(4), [co, setCo] = useState(4), [ps, setPs] = useState(4)
  const [verdict, setVerdict] = useState<Verdict>('hire')
  const [notes, setNotes] = useState('')
  const avg = (t + co + ps) / 3
  return (
    <Modal open onClose={onClose} title={`Panel scorecard · ${c.name}`} sub="Rule 2 moves the student once every assigned panelist has scored." footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={() => { update(x => E.runAutomations(E.submitScorecard(x, c.id, { panelistId: pid, round: s.slots.find(z => z.id === c.slotId)?.round ?? 'Technical panel', technical: t, communication: co, problemSolving: ps, verdict, notes })), 'Scorecard saved. Rules ran'); onClose() }}>Save scorecard</Button></>}>
      <div className="space-y-4">
        <Field label="Panelist"><select className={inputCls} value={pid} onChange={e => setPid(e.target.value)}>{(panel.length ? panel : s.members.map(m => m.id)).map(id => <option key={id} value={id}>{E.memberName(s, id)}{c.scorecards.some(k => k.panelistId === id) ? ' (scored, will update)' : ''}</option>)}</select></Field>
        {([['Technical depth', t, setT], ['Communication', co, setCo], ['Problem solving', ps, setPs]] as const).map(([l, v, f]) => <div key={l} className="flex items-center justify-between gap-3"><span className="text-sm text-slate-700">{l}</span><Stars value={v} onChange={f} /></div>)}
        <Field label="Verdict"><div className="grid grid-cols-4 gap-1.5">{(Object.keys(VERDICT_LABEL) as Verdict[]).map(v => <button key={v} onClick={() => setVerdict(v)} className={cx('rounded-lg py-2 text-xs font-semibold ring-1 ring-inset', verdict === v ? 'bg-blue-600 text-white ring-blue-600' : 'text-slate-600 ring-slate-200 hover:bg-slate-50')}>{VERDICT_LABEL[v]}</button>)}</div></Field>
        <Field label="Notes"><textarea rows={3} className={cx(inputCls, 'h-auto py-2')} value={notes} onChange={e => setNotes(e.target.value)} placeholder="What stood out?" /></Field>
        <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">This card averages <b>{avg.toFixed(2)}</b>. Offer ready needs every panelist scored and an overall average of {E.rule(s, 'r2_advance').params.minAvg}+.</p>
      </div>
    </Modal>
  )
}

export function SlotModal({ c, onClose }: { c: Candidate; onClose: () => void }) {
  const { s, update } = useStore()
  const slots = E.openSlots(s, c.driveId)
  return (
    <Modal open onClose={onClose} title={`Book a slot for ${c.name}`} sub="Students normally pick a slot from the WhatsApp link. You can book for them here." footer={<Button variant="secondary" onClick={onClose}>Close</Button>}>
      {slots.length ? <div className="space-y-2">{slots.map(sl => (
        <div key={sl.id} className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 p-3">
          <div><p className="flex items-center gap-1.5 text-sm font-semibold text-slate-800"><CalendarClock className="h-4 w-4 text-blue-600" />{fmtDT(sl.at)}</p><p className="text-xs text-slate-500">{sl.round} · {sl.panelIds.map(p => E.memberName(s, p)).join(', ')}</p></div>
          <Button size="sm" onClick={() => { update(x => E.bookSlot(x, c.id, sl.id, E.memberName(x, x.me)), 'Slot booked. Calendar invite and video link sent'); onClose() }}>Book</Button>
        </div>
      ))}</div> : <p className="text-sm text-slate-500">No open slots left for this drive. Add panel slots on the Interviews page.</p>}
    </Modal>
  )
}

export function ScoreModal({ c, onClose }: { c: Candidate; onClose: () => void }) {
  const { s, update } = useStore()
  const [score, setScore] = useState(c.aes)
  const [vendor, setVendor] = useState<'AIVI Benchmark' | 'AIVI Proctored' | 'HackerRank' | 'Mettl' | 'CodeSignal'>('AIVI Proctored')
  const role = E.roleOf(s, c)
  return (
    <Modal open onClose={onClose} title={`Record test score · ${c.name}`} sub="In production this arrives by signed webhook. No CSV import." footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={() => { update(x => E.runAutomations(E.recordScore(x, c.id, score, vendor)), 'Score recorded. Rules ran'); onClose() }}>Save and run rules</Button></>}>
      <div className="space-y-4">
        <Field label="Source"><select className={inputCls} value={vendor} onChange={e => setVendor(e.target.value as typeof vendor)}>{['AIVI Benchmark', 'AIVI Proctored', 'HackerRank', 'Mettl', 'CodeSignal'].map(v => <option key={v}>{v}</option>)}</select></Field>
        <Field label={`Score: ${score}%`}><input type="range" min={30} max={100} value={score} onChange={e => setScore(+e.target.value)} className="w-full accent-blue-600" /></Field>
        <p className={cx('flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs', score >= role.testCutoff && c.aes >= role.bar.minAes ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700')}>{score >= role.testCutoff && c.aes >= role.bar.minAes ? <CheckCircle2 className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}{score >= role.testCutoff && c.aes >= role.bar.minAes ? `Rule 1 will shortlist and send the booking link (cutoff ${role.testCutoff}%).` : `Below the ${role.testCutoff}% cutoff. The student stays Assessed for manual review.`}</p>
      </div>
    </Modal>
  )
}

export function RateModal({ c, onClose }: { c: Candidate; onClose: () => void }) {
  const { update } = useStore()
  const [r6, setR6] = useState(c.rating6 ?? 4), [r12, setR12] = useState(c.rating12 ?? 0)
  return (
    <Modal open onClose={onClose} title={`Quality rating · ${c.name}`} sub="Manager ratings feed back into AES calibration and the college scorecard." footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button icon={Send} onClick={() => { update(x => { let y = E.rate(x, c.id, 'rating6', r6); if (r12) y = E.rate(y, c.id, 'rating12', r12); return y }, 'Rating saved to the quality loop'); onClose() }}>Save</Button></>}>
      <div className="space-y-4">
        <div className="flex items-center justify-between"><span className="flex items-center gap-1.5 text-sm text-slate-700"><Clock3 className="h-4 w-4" />6-month rating</span><Stars value={r6} onChange={setR6} /></div>
        <div className="flex items-center justify-between"><span className="flex items-center gap-1.5 text-sm text-slate-700"><Clock3 className="h-4 w-4" />12-month rating</span><Stars value={r12} onChange={setR12} /></div>
      </div>
    </Modal>
  )
}

export { relative }
