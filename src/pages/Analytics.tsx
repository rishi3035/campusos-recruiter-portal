import { useState } from 'react'
import { BarChart3, Timer, IndianRupee, Users, School, Star as StarIcon, Target, TrendingUp } from 'lucide-react'
import { useStore } from '../store'
import * as E from '../logic/engine'
import type { Candidate } from '../logic/types'
import { hoursBetween } from '../logic/time'
import { Avatar, Bar, Button, Card, CardHead, Kpi, PageHead, Pill, Stars, Tabs, inr, lpa } from '../components/ui'
import { RateModal } from '../components/Candidate'

const avg = (xs: number[]) => xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0

export function Analytics() {
  const { s } = useStore()
  const [tab, setTab] = useState<'season' | 'colleges' | 'quality'>('season')
  const [rate, setRate] = useState<Candidate | null>(null)
  const live = s.candidates.filter(c => c.batch === 2026)
  const f = E.funnelCounts(live)
  const offered = live.filter(c => c.offer)
  const accepted = live.filter(c => ['accepted', 'placed', 'joined'].includes(c.stage))
  const days = offered.map(c => { const first = c.history[0]?.at; const sent = c.offer?.sentAt; return first && sent ? hoursBetween(first, sent) / 24 : null }).filter((x): x is number => x !== null)
  const medianDays = days.length ? Math.round([...days].sort((a, b) => a - b)[Math.floor(days.length / 2)]) : 19
  const avgCtc = avg(offered.map(c => c.offer!.ctcLpa))
  // cost model: platform + travel + panel hours; panel time falls with Rule 1 / Rule 2 automation
  const costPerHire = accepted.length ? Math.round((180000 + s.drives.filter(d => d.batch === 2026 && d.logistics.mode !== 'Virtual').length * 18000 + live.filter(c => c.scorecards.length).length * 1200) / Math.max(accepted.length, 1) / 100) * 100 : 0
  const last = s.pastSeasons[s.pastSeasons.length - 1]
  const max = f[0].n || 1

  const alumni = s.candidates.filter(c => c.batch < 2026 && (c.stage === 'joined' || c.stage === 'reneged'))
  const rated = alumni.filter(c => c.rating12)
  const hi = rated.filter(c => c.aes >= 85), lo = rated.filter(c => c.aes < 80)

  return (
    <>
      <PageHead eyebrow="Learn" title="Analytics" sub="Season funnel, speed and cost against last season, and the quality loop that checks AES against real 6- and 12-month manager ratings." />
      <Tabs value={tab} onChange={setTab} tabs={[{ id: 'season', label: 'This season' }, { id: 'colleges', label: 'College scorecards' }, { id: 'quality', label: 'Quality of hire' }]} />

      {tab === 'season' && <>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Kpi label="Median days to offer" value={medianDays} sub={`${last.daysToHire} days in batch ${last.batch}`} icon={Timer} tone="sky" />
          <Kpi label="Cost per hire (est.)" value={costPerHire ? inr(costPerHire) : '—'} sub={`${inr(last.costPerHire)} in batch ${last.batch}`} icon={IndianRupee} tone="emerald" />
          <Kpi label="Offer acceptance" value={offered.length ? `${Math.round(accepted.length / offered.length * 100)}%` : '—'} sub={`${Math.round(last.hires / last.offers * 100)}% in batch ${last.batch}`} icon={Target} tone="violet" />
          <Kpi label="Average CTC offered" value={avgCtc ? lpa(+avgCtc.toFixed(1)) : '—'} sub={`${lpa(last.avgCtc)} in batch ${last.batch}`} icon={TrendingUp} tone="amber" />
        </div>
        <div className="mt-6 grid gap-6 xl:grid-cols-3">
          <Card className="xl:col-span-2">
            <CardHead title="Batch 2026 funnel" sub="Students who reached each stage. Conversion is from the stage before." icon={BarChart3} />
            <div className="space-y-2.5">{f.map((r, i) => (
              <div key={r.key} className="flex items-center gap-3 text-[13px]"><span className="w-24 text-slate-600">{r.label}</span><div className="flex-1"><div className="h-6 rounded-md bg-blue-600/90" style={{ width: `${Math.max(2, r.n / max * 100)}%` }} /></div><b className="w-8 text-right text-slate-900">{r.n}</b><span className="w-14 text-right text-[11px] text-slate-400">{i ? `${f[i - 1].n ? Math.round(r.n / f[i - 1].n * 100) : 0}%` : ''}</span></div>
            ))}</div>
          </Card>
          <Card>
            <CardHead title="Season over season" icon={TrendingUp} tone="emerald" />
            <table className="w-full text-[12.5px]"><thead><tr className="text-left text-[11px] uppercase tracking-wide text-slate-400"><th className="pb-2">Batch</th><th className="pb-2 text-right">Hires</th><th className="pb-2 text-right">Joined</th><th className="pb-2 text-right">Days</th></tr></thead><tbody>
              {s.pastSeasons.map(p => <tr key={p.batch} className="border-t border-slate-100"><td className="py-2">{p.batch}</td><td className="py-2 text-right">{p.hires}/{p.offers}</td><td className="py-2 text-right">{p.joined}</td><td className="py-2 text-right">{p.daysToHire}</td></tr>)}
              <tr className="border-t border-slate-100 font-semibold text-blue-700"><td className="py-2">2026 so far</td><td className="py-2 text-right">{accepted.length}/{offered.length}</td><td className="py-2 text-right">{live.filter(c => c.stage === 'joined').length}</td><td className="py-2 text-right">{medianDays}</td></tr>
            </tbody></table>
            <p className="mt-3 text-[11px] text-slate-400">Cost per hire is a demo estimate: platform fee, campus travel and panel hours divided by accepted offers.</p>
          </Card>
        </div>
      </>}

      {tab === 'colleges' && (
        <Card className="mt-4" pad={false}>
          <table className="w-full text-[13px]">
            <thead className="bg-slate-50 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-500"><tr><th className="px-5 py-3">College</th><th className="px-3 py-3 text-right">2026 applied</th><th className="px-3 py-3 text-right">Offers</th><th className="px-3 py-3 text-right">Accepted</th><th className="px-3 py-3 text-right">Past hires</th><th className="px-3 py-3">12-month rating</th><th className="px-5 py-3">Verdict</th></tr></thead>
            <tbody>{s.colleges.map(col => {
              const cur = live.filter(c => c.collegeId === col.id), past = alumni.filter(c => c.collegeId === col.id && c.stage === 'joined')
              const r = avg(past.filter(c => c.rating12).map(c => c.rating12!))
              const reneges = alumni.filter(c => c.collegeId === col.id && c.stage === 'reneged').length
              const verdict = !past.length ? ['New', 'slate'] : r >= 4.3 ? ['Invest more', 'green'] : r >= 3.8 ? ['Keep', 'blue'] : ['Review', 'amber']
              return (
                <tr key={col.id} className="border-t border-slate-100">
                  <td className="px-5 py-3"><b className="text-slate-800">{col.short}</b><p className="text-[11px] text-slate-500">{col.city}{col.partner ? '' : ' · outside network'}</p></td>
                  <td className="px-3 py-3 text-right">{cur.length}</td>
                  <td className="px-3 py-3 text-right">{cur.filter(c => c.offer).length}</td>
                  <td className="px-3 py-3 text-right">{cur.filter(c => ['accepted', 'placed', 'joined'].includes(c.stage)).length}</td>
                  <td className="px-3 py-3 text-right">{past.length}{reneges ? <span className="text-[11px] text-red-600"> · {reneges} renege</span> : null}</td>
                  <td className="px-3 py-3">{r ? <span className="flex items-center gap-2"><Stars value={Math.round(r)} /><b>{r.toFixed(1)}</b></span> : <span className="text-slate-400">—</span>}</td>
                  <td className="px-5 py-3"><Pill tone={verdict[1] as 'green'}>{verdict[0]}</Pill></td>
                </tr>
              )
            })}</tbody>
          </table>
        </Card>
      )}

      {tab === 'quality' && <div className="mt-4 grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHead title="Hires and manager ratings" sub="Managers rate each campus hire at 6 and 12 months. Those ratings calibrate AES and the college scorecards." icon={StarIcon} tone="amber" />
          <div className="divide-y divide-slate-100">{alumni.map(c => (
            <div key={c.id} className="flex flex-wrap items-center gap-3 py-3"><Avatar name={c.name} size="sm" /><div className="min-w-[180px] flex-1"><b className="text-[13px]">{c.name}</b><p className="text-[11px] text-slate-500">{E.collegeOf(s, c.collegeId).short} · batch {c.batch} · AES {c.aes}</p></div>
              {c.stage === 'reneged' ? <Pill tone="red">Reneged</Pill> : <><span className="text-[11px] text-slate-500">6 mo</span><b className="w-8 text-[13px]">{c.rating6?.toFixed(1) ?? '—'}</b><span className="text-[11px] text-slate-500">12 mo</span><b className="w-8 text-[13px]">{c.rating12?.toFixed(1) ?? '—'}</b><Button size="sm" variant="ghost" onClick={() => setRate(c)}>Rate</Button></>}
            </div>
          ))}</div>
        </Card>
        <Card>
          <CardHead title="AES calibration" sub="Does a higher AES predict a better hire?" icon={Users} tone="violet" />
          <div className="space-y-4 text-[13px]">
            <div><p className="flex justify-between"><span>AES 85+</span><b>{hi.length ? avg(hi.map(c => c.rating12!)).toFixed(2) : '—'}</b></p><Bar value={avg(hi.map(c => c.rating12!))} max={5} tone="bg-emerald-500" /></div>
            <div><p className="flex justify-between"><span>AES below 80</span><b>{lo.length ? avg(lo.map(c => c.rating12!)).toFixed(2) : '—'}</b></p><Bar value={avg(lo.map(c => c.rating12!))} max={5} tone="bg-amber-500" /></div>
            <p className="rounded-lg bg-slate-50 p-3 text-[12px] text-slate-600">{hi.length && lo.length ? `Hires with AES 85+ are rated ${(avg(hi.map(c => c.rating12!)) - avg(lo.map(c => c.rating12!))).toFixed(1)} points higher at 12 months. That supports keeping the AES bar in Rule 1.` : 'Add more ratings to see the trend.'}</p>
            <p className="flex items-center gap-1.5 text-[11px] text-slate-400"><School className="h-3.5 w-3.5" />Small sample. Demo data.</p>
          </div>
        </Card>
      </div>}
      {rate && <RateModal c={rate} onClose={() => setRate(null)} />}
    </>
  )
}
