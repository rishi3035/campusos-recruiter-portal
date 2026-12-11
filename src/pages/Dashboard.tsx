import { useMemo } from 'react'
import { Briefcase, School, Users, FileSignature, Timer, Zap, ArrowRight, AlertTriangle, CalendarClock, Target, Rocket, CheckCircle2, ClipboardCheck } from 'lucide-react'
import { useStore, go } from '../store'
import * as E from '../logic/engine'
import { fmtDT, fmtTime, fmtWeekday, relative, toMs, dayKey } from '../logic/time'
import { Button, Card, CardHead, Kpi, PageHead, Pill, Bar, IconChip, Avatar } from '../components/ui'

export function Dashboard() {
  const { s, update } = useStore()
  const live = s.candidates.filter(c => c.batch === 2026)
  const openRoles = s.roles.filter(r => r.status === 'open')
  const heads = openRoles.reduce((a, r) => a + r.headcount, 0)
  const accepted = openRoles.reduce((a, r) => a + E.acceptedCount(s, r.id), 0)
  const inFlight = live.filter(c => !['rejected', 'ineligible', 'declined', 'reneged', 'joined'].includes(c.stage)).length
  const liveDrives = s.drives.filter(d => d.status === 'live').length
  const pendingDrives = s.drives.filter(d => d.status === 'pending_tpo')

  const preview = useMemo(() => {
    const after = E.runAutomations(s)
    return after.candidates.filter((c, i) => c.stage !== s.candidates[i].stage || c.history.length !== s.candidates[i].history.length).map(c => ({ name: c.name, stage: c.stage }))
  }, [s])

  const queue = [
    { n: s.requisitions.filter(r => r.status === 'approved').length, text: 'approved requisitions from Workday need a role', href: 'plan', icon: Target, tone: 'blue' },
    { n: pendingDrives.length, text: 'drive invites are waiting on a TPO', href: 'drives', icon: School, tone: 'amber' },
    { n: live.filter(c => c.stage === 'interviewing' && E.missingScorers(s, c).length).length, text: 'interviews are missing a panel scorecard', href: 'interviews', icon: ClipboardCheck, tone: 'orange' },
    { n: live.filter(c => c.stage === 'offer_ready').length, text: 'students are offer ready for bulk approval', href: 'offers', icon: FileSignature, tone: 'emerald' },
    { n: live.filter(c => c.stage === 'accepted').length, text: 'e-signed offers are waiting for the TPO lock', href: 'offers', icon: CheckCircle2, tone: 'teal' },
    { n: live.filter(c => c.stage === 'placed' && !c.hrms?.pushedAt).length, text: 'placed hires are not in Workday yet', href: 'prejoin', icon: Rocket, tone: 'violet' },
    { n: live.filter(c => c.stage === 'offer_sent' && E.renegeRisk(c) === 'High').length, text: 'pending offers have a high renege risk', href: 'offers', icon: AlertTriangle, tone: 'rose' },
  ].filter(q => q.n > 0)

  const upcoming = s.slots.filter(sl => sl.candidateId && toMs(sl.at) >= toMs(s.now) - 3 * 3600e3).sort((a, b) => toMs(a.at) - toMs(b.at)).slice(0, 5)
  const funnel = E.funnelCounts(live)

  return (
    <>
      <PageHead eyebrow={`${fmtWeekday(s.now)}, ${fmtDT(s.now)}`} title={`Good evening, ${E.me(s).name.split(' ')[0]}`} sub="Batch 2026 campus season. Everything below updates live as rules run and students move." right={<><Button variant="secondary" icon={Users} onClick={() => go('workbench')}>Open workbench</Button><Button icon={Zap} onClick={() => update(E.runAutomations, preview.length ? `${preview.length} students moved by rules` : 'Rules ran. Nothing new to move')}>Run rules{preview.length ? ` (${preview.length})` : ''}</Button></>} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <Kpi label="Headcount filled" value={`${accepted} / ${heads}`} sub={`${openRoles.length} open roles from Workday`} icon={Briefcase} onClick={() => go('roles')} />
        <Kpi label="Live campus drives" value={liveDrives} sub={`${pendingDrives.length} waiting on TPO`} icon={School} tone="emerald" onClick={() => go('drives')} />
        <Kpi label="Students in pipeline" value={inFlight} sub={`${live.length} applied this season`} icon={Users} tone="violet" onClick={() => go('workbench')} />
        <Kpi label="Offers accepted" value={live.filter(c => ['accepted', 'placed', 'joined'].includes(c.stage)).length} sub={`${live.filter(c => c.stage === 'offer_sent').length} waiting for eSign`} icon={FileSignature} tone="amber" onClick={() => go('offers')} />
        <Kpi label="Median days to offer" value="19" sub="Down from 58 last season" icon={Timer} tone="sky" onClick={() => go('analytics')} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHead title="Needs you" sub="Only the steps a person has to take. Rules handle the rest." icon={AlertTriangle} tone="amber" />
          {queue.length ? <div className="divide-y divide-slate-100">
            {queue.map(q => (
              <button key={q.text} onClick={() => go(q.href)} className="flex w-full items-center gap-3 py-3 text-left hover:bg-slate-50">
                <IconChip icon={q.icon} tone={q.tone} size="sm" /><span className="flex-1 text-sm text-slate-700"><b className="text-slate-900">{q.n}</b> {q.text}</span><ArrowRight className="h-4 w-4 text-slate-300" />
              </button>
            ))}
          </div> : <p className="text-sm text-slate-500">Nothing needs you right now.</p>}
          {preview.length > 0 && (
            <div className="mt-4 rounded-xl border border-blue-100 bg-blue-50/60 p-4">
              <p className="flex items-center gap-1.5 text-sm font-semibold text-blue-800"><Zap className="h-4 w-4" />Rules are ready to move {preview.length} student{preview.length > 1 ? 's' : ''}</p>
              <p className="mt-1 text-xs text-blue-700">{preview.slice(0, 6).map(p => `${p.name} → ${E.STAGE_META[p.stage].label}`).join(' · ')}</p>
            </div>
          )}
        </Card>

        <Card>
          <CardHead title="Upcoming interviews" sub="Calendar invites and video links are sent on booking" icon={CalendarClock} tone="blue" right={<Button size="sm" variant="ghost" onClick={() => go('interviews')}>All</Button>} />
          <div className="space-y-3">
            {upcoming.map(sl => { const c = s.candidates.find(x => x.id === sl.candidateId)!; return (
              <div key={sl.id} className="flex items-center gap-3">
                <div className="w-14 shrink-0 rounded-lg bg-slate-50 py-1 text-center"><p className="text-[10px] font-semibold uppercase text-slate-400">{dayKey(sl.at) === dayKey(s.now) ? 'Today' : fmtWeekday(sl.at).slice(0, 3)}</p><p className="text-xs font-bold text-slate-800">{fmtTime(sl.at)}</p></div>
                <Avatar name={c.name} size="sm" /><div className="min-w-0 flex-1"><p className="truncate text-[13px] font-semibold text-slate-800">{c.name}</p><p className="truncate text-[11px] text-slate-500">{E.collegeOf(s, c.collegeId).short} · {sl.panelIds.map(p => E.memberName(s, p).split(' ')[0]).join(' & ')}</p></div>
              </div>
            ) })}
            {!upcoming.length && <p className="text-sm text-slate-500">No interviews booked.</p>}
          </div>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHead title="Season funnel · Batch 2026" sub="Students who reached each stage, across every drive" right={<Button size="sm" variant="ghost" onClick={() => go('funnel')}>Funnel map</Button>} />
          <div className="space-y-2.5">
            {funnel.map(f => (
              <div key={f.key} className="grid grid-cols-[110px_1fr_40px] items-center gap-3 text-sm"><span className="text-slate-600">{f.label}</span><Bar value={f.n} max={funnel[0].n || 1} h="h-2.5" /><b className="text-right text-slate-800">{f.n}</b></div>
            ))}
          </div>
        </Card>
        <Card>
          <CardHead title="Roles" sub="Accepted offers against approved headcount" icon={Briefcase} />
          <div className="space-y-4">
            {openRoles.map(r => { const a = E.acceptedCount(s, r.id); return (
              <a key={r.id} href={`#role-${r.id}`} className="block"><div className="mb-1 flex justify-between gap-2 text-[13px]"><span className="truncate font-medium text-slate-800">{r.title}</span><span className="shrink-0 text-slate-500">{a}/{r.headcount}</span></div><Bar value={a} max={r.headcount} tone="bg-emerald-500" /><p className="mt-1 text-[11px] text-slate-400">{r.reqId} · Rule 5 closes it at {r.headcount}</p></a>
            ) })}
          </div>
        </Card>
      </div>

      <Card className="mt-6">
        <CardHead title="Automation activity" sub="Every rule action is logged with the reason" icon={Zap} tone="violet" right={<Button size="sm" variant="ghost" onClick={() => go('automations')}>Rules</Button>} />
        <div className="divide-y divide-slate-100">
          {s.log.slice(0, 8).map(l => <div key={l.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5"><Pill tone="violet">{l.rule}</Pill><span className="flex-1 text-[13px] text-slate-700">{l.text}</span><span className="text-[11px] text-slate-400">{relative(l.at, s.now)}</span></div>)}
        </div>
      </Card>
    </>
  )
}
