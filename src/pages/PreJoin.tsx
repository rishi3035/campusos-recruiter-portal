import { useState } from 'react'
import { Rocket, Send, IdCard, Mail, Laptop, ShieldCheck, FileCheck2, GraduationCap, CalendarCheck, CheckCircle2, Clock3, UserX, BookOpen } from 'lucide-react'
import { useStore } from '../store'
import * as E from '../logic/engine'
import type { Candidate } from '../logic/types'
import { fmtDT, fmtDateY } from '../logic/time'
import { Avatar, Bar, Button, Card, CardHead, Kpi, PageHead, Pill, cx } from '../components/ui'
import { Dossier } from '../components/Candidate'

const STEPS = ['E-signed', 'TPO locked', 'Pushed to HRMS', 'Pre-hire created', 'Onboarding', 'Day 1']

const PATH = [
  { week: 'Week 1', title: 'Company and product basics', mins: 90 },
  { week: 'Week 2', title: 'Git, code review and our stack', mins: 120 },
  { week: 'Week 3', title: 'Cloud fundamentals lab', mins: 150 },
  { week: 'Week 4', title: 'Mini project with a buddy', mins: 240 },
]

export function PreJoin() {
  const { s, update } = useStore()
  const [open, setOpen] = useState<string | null>(null)
  const people = s.candidates.filter(c => c.batch === 2026 && ['accepted', 'placed', 'joined'].includes(c.stage))
  const notPushed = people.filter(c => c.stage === 'placed' && !c.hrms?.pushedAt)
  const withId = people.filter(c => c.hrms?.employeeId).length
  const joined = people.filter(c => c.stage === 'joined').length

  return (
    <>
      <PageHead eyebrow="Steps 19–23 · HRMS bridge" title="Pre-joining" sub={`No more re-typing hires into ${s.company.hrms}. A placed student is pushed as a pre-hire, the employee ID, work email, BGV and Day 1 attendance come back here on their own.`} right={<Button icon={Send} disabled={!notPushed.length} onClick={() => update(x => notPushed.reduce((y, c) => E.pushHrms(y, c.id), x), `${notPushed.length} hires pushed to ${s.company.hrms}`)}>Push {notPushed.length || ''} to {s.company.hrms}</Button>} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Accepted or placed" value={people.length} sub="Batch 2026" icon={CheckCircle2} tone="emerald" />
        <Kpi label="Waiting to push" value={notPushed.length} sub={`Placed, not in ${s.company.hrms}`} icon={Rocket} tone="violet" />
        <Kpi label="Employee IDs issued" value={withId} sub="Pulled back from HRMS" icon={IdCard} tone="blue" />
        <Kpi label="Joined on Day 1" value={joined} sub={`Joining ${fmtDateY(s.settings.offerTemplate.joiningDate)}`} icon={CalendarCheck} tone="amber" />
      </div>

      <Card className="mt-6" pad={false}>
        <div className="border-b border-slate-100 px-5 py-4"><CardHead title="New-hire tracker" sub="Each bar is one hire moving through the 6-step bridge. Use the demo clock in the top bar (+1 day, +3 days) to watch Workday answer." icon={Rocket} tone="violet" /></div>
        <div className="divide-y divide-slate-100">
          {people.map(c => <Row key={c.id} c={c} onOpen={() => setOpen(c.id)} />)}
          {!people.length && <p className="py-10 text-center text-sm text-slate-500">No accepted offers yet.</p>}
        </div>
      </Card>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHead title="Pre-joining learning path" sub="Assigned to every hire once the employee ID is issued. Progress keeps hires engaged and lowers Day 1 no-shows." icon={GraduationCap} tone="teal" />
          <ol className="space-y-2.5">{PATH.map((p, i) => <li key={p.week} className="flex items-center gap-3 rounded-lg border border-slate-100 p-3"><span className="grid h-7 w-7 place-items-center rounded-full bg-teal-50 text-xs font-bold text-teal-700">{i + 1}</span><div className="flex-1"><p className="text-[13px] font-semibold text-slate-800">{p.title}</p><p className="text-[11px] text-slate-500">{p.week} · {p.mins} min</p></div><BookOpen className="h-4 w-4 text-slate-300" /></li>)}</ol>
        </Card>
        <Card>
          <CardHead title="Why this matters" sub="From the gap analysis" icon={ShieldCheck} tone="blue" />
          <ul className="space-y-3 text-[13px] text-slate-700">
            <li className="flex gap-2"><span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-red-500" />Today HR re-types every campus hire into the HRMS by hand. That is the second red step in the current funnel.</li>
            <li className="flex gap-2"><span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />Now a signed API call creates the pre-hire. Employee ID, work email, laptop kit, BGV and DigiLocker documents come back without anyone chasing.</li>
            <li className="flex gap-2"><span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />Day 1 attendance closes the loop. A no-show counts as a renege and Rule 6 backfills from the waitlist.</li>
          </ul>
        </Card>
      </div>
      <Dossier id={open} onClose={() => setOpen(null)} />
    </>
  )

  function Row({ c, onOpen }: { c: Candidate; onOpen: () => void }) {
    const step = E.hrmsStep(c), h = c.hrms
    return (
      <div className="px-5 py-4">
        <div className="flex flex-wrap items-center gap-3">
          <button onClick={onOpen} className="flex min-w-[220px] items-center gap-2.5 text-left"><Avatar name={c.name} size="sm" /><span><b className="block text-[13px] text-slate-800">{c.name}</b><span className="text-[11px] text-slate-500">{E.collegeOf(s, c.collegeId).short} · {E.roleOf(s, c).title}</span></span></button>
          <div className="flex flex-1 flex-wrap gap-1.5">{STEPS.map((t, i) => <span key={t} className={cx('rounded-full px-2 py-0.5 text-[10.5px] font-semibold', i < step ? 'bg-emerald-50 text-emerald-700' : i === step ? 'bg-blue-50 text-blue-700 ring-1 ring-blue-200' : 'bg-slate-50 text-slate-400')}>{i < step ? '✓ ' : ''}{t}</span>)}</div>
          <div className="flex gap-2">
            {c.stage === 'accepted' && <Pill tone="amber"><Clock3 className="h-3 w-3" />Waiting for TPO lock</Pill>}
            {c.stage === 'placed' && !h?.pushedAt && <Button size="sm" icon={Send} onClick={() => update(x => E.pushHrms(x, c.id), `${c.name} pushed to ${s.company.hrms}`)}>Push to {s.company.hrms}</Button>}
            {c.stage === 'placed' && h?.employeeId && h.bgv === 'clear' && <><Button size="sm" variant="success" onClick={() => update(x => E.markJoined(x, c.id, true), `${c.name} joined on Day 1`)}>Joined</Button><Button size="sm" variant="secondary" icon={UserX} onClick={() => update(x => E.markJoined(x, c.id, false), `${c.name} marked no-show. Rule 6 ran`)}>No-show</Button></>}
            {c.stage === 'joined' && <Pill tone="green"><CheckCircle2 className="h-3 w-3" />Joined</Pill>}
          </div>
        </div>
        {h?.pushedAt && (
          <div className="mt-3 grid gap-2 text-[11.5px] sm:grid-cols-3 lg:grid-cols-6">
            <Cell icon={IdCard} label="Pre-hire" value={h.preHireId ?? 'Waiting'} ok={!!h.preHireId} />
            <Cell icon={IdCard} label="Employee ID" value={h.employeeId ?? 'Waiting'} ok={!!h.employeeId} />
            <Cell icon={Mail} label="Work email" value={h.workEmail ?? 'Waiting'} ok={!!h.workEmail} />
            <Cell icon={Laptop} label="Laptop kit" value={h.kit ? 'Ordered' : 'Waiting'} ok={h.kit} />
            <Cell icon={ShieldCheck} label="BGV" value={h.bgv === 'clear' ? 'Clear' : h.bgv === 'in_progress' ? 'In progress' : h.bgv === 'flagged' ? 'Flagged' : 'Not started'} ok={h.bgv === 'clear'} />
            <Cell icon={FileCheck2} label="DigiLocker" value={h.digilocker ? 'Documents in' : 'Waiting'} ok={h.digilocker} />
          </div>
        )}
        {h?.pushedAt && <div className="mt-2 flex items-center gap-3 text-[11px] text-slate-500"><span className="w-28">Learning path {h.learningPct}%</span><div className="max-w-xs flex-1"><Bar value={h.learningPct} tone="bg-teal-500" /></div><span>Pushed {fmtDT(h.pushedAt)}</span></div>}
      </div>
    )
  }
}

function Cell({ icon: I, label, value, ok }: { icon: React.ComponentType<{ className?: string }>; label: string; value: string; ok: boolean }) {
  return <div className={cx('rounded-lg px-2.5 py-2', ok ? 'bg-emerald-50/70' : 'bg-slate-50')}><p className="flex items-center gap-1 text-slate-500"><I className="h-3 w-3" />{label}</p><p className={cx('truncate font-semibold', ok ? 'text-emerald-800' : 'text-slate-400')}>{value}</p></div>
}
