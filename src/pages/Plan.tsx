import { useState } from 'react'
import { Target, Plus, Workflow, TrendingUp, Calculator, CheckCircle2 } from 'lucide-react'
import { useStore, go } from '../store'
import * as E from '../logic/engine'
import type { Requisition } from '../logic/types'
import { fmtDate } from '../logic/time'
import { Button, Card, CardHead, Field, Modal, PageHead, Pill, inputCls, cx } from '../components/ui'

const BRANCHES = ['CSE', 'IT', 'ECE', 'AI-ML', 'ME']

export function Plan() {
  const { s } = useStore()
  const [req, setReq] = useState<Requisition | null>(null)
  const [roleId, setRoleId] = useState(s.roles.find(r => r.status === 'open')?.id ?? '')
  const role = s.roles.find(r => r.id === roleId)
  // conversion from past seasons: offers per applicant
  const past = s.candidates.filter(c => c.batch === 2025)
  const conv = { applyToOffer: 0.16, offerToAccept: 0.8 }
  const need = role ? Math.ceil(role.headcount / conv.offerToAccept / conv.applyToOffer) : 0

  return (
    <>
      <PageHead eyebrow="Step 1–2 · Plan" title="Hiring plan" sub="Approved headcount comes in from Workday. Turn it into a role in one click and see whether the colleges you work with can fill it." />
      <Card>
        <CardHead title="Requisitions from Workday" sub="Synced every 15 minutes. Only approved headcount appears here." icon={Workflow} tone="orange" right={<Pill tone="green">Workday connected</Pill>} />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead><tr className="border-b border-slate-200 text-left text-[11px] uppercase tracking-wide text-slate-400"><th className="py-2 pr-3">Requisition</th><th className="pr-3">Team</th><th className="pr-3">Headcount</th><th className="pr-3">Budget</th><th className="pr-3">Approved</th><th className="pr-3">Status</th><th /></tr></thead>
            <tbody>
              {s.requisitions.map(r => (
                <tr key={r.id} className="border-b border-slate-100">
                  <td className="py-3 pr-3"><p className="font-semibold text-slate-800">{r.title}</p><p className="text-xs text-slate-500">{r.id}</p></td>
                  <td className="pr-3 text-slate-600">{r.team}</td>
                  <td className="pr-3 font-semibold">{r.headcount}</td>
                  <td className="pr-3 text-slate-600">₹{r.budgetLpa} L</td>
                  <td className="pr-3 text-slate-600">{fmtDate(r.approvedAt)} · {r.approvedBy}</td>
                  <td className="pr-3">{r.status === 'approved' ? <Pill tone="amber">Needs a role</Pill> : <Pill tone="green">Role live</Pill>}</td>
                  <td className="text-right">{r.status === 'approved' ? <Button size="sm" icon={Plus} onClick={() => setReq(r)}>Create role</Button> : <Button size="sm" variant="ghost" onClick={() => go(`role-${r.roleId}`)}>Open role</Button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card>
          <CardHead title="Pipeline you need" sub="Based on your last two seasons" icon={Calculator} tone="violet" />
          <Field label="Role"><select className={inputCls} value={roleId} onChange={e => setRoleId(e.target.value)}>{s.roles.filter(r => r.status === 'open').map(r => <option key={r.id} value={r.id}>{r.title}</option>)}</select></Field>
          {role && (
            <div className="mt-4 space-y-3 text-sm">
              <Row l="Headcount to fill" v={role.headcount} />
              <Row l="Offer acceptance (past)" v={`${Math.round(conv.offerToAccept * 100)}%`} />
              <Row l="Applicants per offer (past)" v={`${Math.round(1 / conv.applyToOffer)} : 1`} />
              <div className="rounded-lg bg-violet-50 p-3"><p className="text-xs text-violet-700">You need about</p><p className="text-2xl font-bold text-violet-800">{need} applicants</p><p className="text-xs text-violet-700">≈ {Math.ceil(role.headcount / conv.offerToAccept)} offers. Based on {past.length} hires from Batch 2025.</p></div>
            </div>
          )}
        </Card>
        <Card className="xl:col-span-2">
          <CardHead title="Supply forecast for this bar" sub="Verified students who meet the bar now, and the forecast by Day 0 from their mock-test trend" icon={TrendingUp} tone="emerald" right={<Button size="sm" variant="secondary" onClick={() => go('discovery')}>Open discovery</Button>} />
          {role && (() => {
            const rows = s.colleges.filter(c => c.partner).map(c => ({ c, f: E.supplyForecast(c, role), r: E.readiness(c, role) })).sort((a, b) => b.f.readyBySeason - a.f.readyBySeason)
            const total = rows.reduce((a, x) => a + x.r.match, 0)
            return (
              <>
                <div className={cx('mb-3 flex items-center gap-2 rounded-lg px-3 py-2 text-xs', total >= need ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700')}><CheckCircle2 className="h-4 w-4" />{total} students across the network match this bar today against the {need} applicants you need. {total >= need ? 'Supply covers the plan.' : 'Add colleges or lower the bar.'}</div>
                <div className="overflow-x-auto"><table className="w-full min-w-[560px] text-sm">
                  <thead><tr className="border-b border-slate-200 text-left text-[11px] uppercase tracking-wide text-slate-400"><th className="py-2 pr-3">College</th><th className="pr-3">Eligible</th><th className="pr-3">Match</th><th className="pr-3">Ready (80+)</th><th className="pr-3">Ready by Day 0</th><th>Trend</th></tr></thead>
                  <tbody>{rows.map(({ c, f, r }) => (
                    <tr key={c.id} className="border-b border-slate-100"><td className="py-2.5 pr-3 font-medium text-slate-800">{c.short}</td><td className="pr-3">{r.eligible}</td><td className="pr-3">{r.match}</td><td className="pr-3">{r.ready}</td><td className="pr-3 font-semibold text-emerald-700">{f.readyBySeason}</td><td><Spark data={c.mockTrend} /></td></tr>
                  ))}</tbody>
                </table></div>
              </>
            )
          })()}
        </Card>
      </div>
      {req && <CreateRoleModal req={req} onClose={() => setReq(null)} />}
    </>
  )
}

function Row({ l, v }: { l: string; v: React.ReactNode }) { return <div className="flex justify-between"><span className="text-slate-500">{l}</span><b className="text-slate-800">{v}</b></div> }

export function Spark({ data, w = 80, h = 24 }: { data: number[]; w?: number; h?: number }) {
  const min = Math.min(...data), max = Math.max(...data), span = max - min || 1
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * w},${h - ((v - min) / span) * (h - 4) - 2}`).join(' ')
  const up = data[data.length - 1] >= data[0]
  return <svg width={w} height={h} className="overflow-visible" aria-hidden><polyline points={pts} fill="none" stroke={up ? '#059669' : '#d97706'} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" /></svg>
}

function CreateRoleModal({ req, onClose }: { req: Requisition; onClose: () => void }) {
  const { update } = useStore()
  const [cgpa, setCgpa] = useState(7), [aes, setAes] = useState(70), [cutoff, setCutoff] = useState(70)
  const [min, setMin] = useState(+(req.budgetLpa / req.headcount * 0.9).toFixed(1)), [max, setMax] = useState(+(req.budgetLpa / req.headcount * 1.1).toFixed(1))
  const [br, setBr] = useState<string[]>(['CSE', 'IT'])
  return (
    <Modal open onClose={onClose} title={`Create role · ${req.title}`} sub={`${req.id} · ${req.headcount} headcount · budget ₹${req.budgetLpa} L`} footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button icon={Target} onClick={() => { update(s => E.createRoleFromReq(s, req.id, { minCgpa: cgpa, maxBacklogs: 0, minAes: aes, branches: br, batch: 2026 }, [min, max], cutoff), `Role "${req.title}" created from ${req.id}`); onClose() }}>Create role</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Minimum CGPA"><input type="number" step="0.1" className={inputCls} value={cgpa} onChange={e => setCgpa(+e.target.value)} /></Field>
        <Field label="Minimum AES"><input type="number" className={inputCls} value={aes} onChange={e => setAes(+e.target.value)} /></Field>
        <Field label="Test cutoff %"><input type="number" className={inputCls} value={cutoff} onChange={e => setCutoff(+e.target.value)} /></Field>
        <Field label="Backlogs allowed"><input className={inputCls} value="0" disabled /></Field>
        <Field label="CTC min (LPA)"><input type="number" step="0.1" className={inputCls} value={min} onChange={e => setMin(+e.target.value)} /></Field>
        <Field label="CTC max (LPA)" hint={`Budget allows ₹${(req.budgetLpa / req.headcount).toFixed(1)} L per head on average`}><input type="number" step="0.1" className={inputCls} value={max} onChange={e => setMax(+e.target.value)} /></Field>
        <div className="sm:col-span-2"><Field label="Branches"><div className="flex flex-wrap gap-1.5">{BRANCHES.map(b => <button key={b} onClick={() => setBr(x => x.includes(b) ? x.filter(y => y !== b) : [...x, b])} className={cx('rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset', br.includes(b) ? 'bg-blue-600 text-white ring-blue-600' : 'text-slate-600 ring-slate-200')}>{b}</button>)}</div></Field></div>
      </div>
      <p className="mt-4 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">The bar is set once here. Every drive, the registrar check and Rule 1 reuse it.</p>
    </Modal>
  )
}
