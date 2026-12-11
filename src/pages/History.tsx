import { useState } from 'react'
import { History as HistoryIcon, Upload, FileSignature, CheckCircle2, Clock3, IndianRupee, TrendingUp } from 'lucide-react'
import { useStore } from '../store'
import * as E from '../logic/engine'
import type { Candidate, State } from '../logic/types'
import { fmtDateY } from '../logic/time'
import { Avatar, Button, Card, CardHead, Field, Kpi, Modal, PageHead, Pill, inputCls, lpa } from '../components/ui'
import { Dossier, StagePill } from '../components/Candidate'

const SAMPLE = `name,college,branch,batch,ctc_lpa,joined,rating_12m
Rhea Malhotra,MNNIT,CSE,2024,9.5,yes,4.3
Varun Sethi,AIVI IT,IT,2024,9,yes,3.7
Tanya Saxena,IIIT L,CSE,2024,10,yes,4.5`

export function History() {
  const { s } = useStore()
  const [open, setOpen] = useState<string | null>(null)
  const [imp, setImp] = useState(false)
  const past = s.candidates.filter(c => c.offer && (c.batch < 2026 || ['accepted', 'placed', 'joined'].includes(c.stage)))
  const placed = past.filter(c => ['placed', 'joined'].includes(c.stage))
  const pending = past.filter(c => c.stage === 'accepted')
  const ctcs = past.map(c => c.offer!.ctcLpa)
  const drives = [...new Set(past.map(c => c.driveId))].map(id => s.drives.find(d => d.id === id)).filter(Boolean)

  return (
    <>
      <PageHead eyebrow="Learn" title="Past batches" sub="Every offer you have made through CampusOS, grouped by drive. Import older seasons so analytics and college scorecards have history to learn from." right={<Button variant="secondary" icon={Upload} onClick={() => setImp(true)}>Import past season</Button>} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Offers made" value={past.length} sub="All batches" icon={FileSignature} />
        <Kpi label="Placed or joined" value={placed.length} sub="TPO verified" icon={CheckCircle2} tone="emerald" />
        <Kpi label="Waiting for TPO lock" value={pending.length} sub="E-signed, batch 2026" icon={Clock3} tone="amber" />
        <Kpi label="Average CTC" value={ctcs.length ? lpa(+(ctcs.reduce((a, b) => a + b, 0) / ctcs.length).toFixed(1)) : '—'} sub={ctcs.length ? `Highest ${lpa(Math.max(...ctcs))}` : ''} icon={IndianRupee} tone="violet" />
      </div>

      <div className="mt-6 space-y-5">
        {drives.map(d => {
          const col = E.collegeOf(s, d!.collegeId), role = s.roles.find(r => r.id === d!.roleId)!
          const rows = past.filter(c => c.driveId === d!.id)
          return (
            <Card key={d!.id} pad={false}>
              <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 px-5 py-3.5"><HistoryIcon className="h-4 w-4 text-slate-400" /><b className="text-[14px] text-slate-900">{col.name}</b><Pill tone="slate">Batch {d!.batch}</Pill><span className="text-xs text-slate-500">{role.title}</span><span className="ml-auto text-xs text-slate-500">{rows.length} offer{rows.length > 1 ? 's' : ''}</span></div>
              <table className="w-full text-[13px]"><tbody>{rows.map(c => (
                <tr key={c.id} className="cursor-pointer border-b border-slate-50 hover:bg-slate-50" onClick={() => setOpen(c.id)}>
                  <td className="px-5 py-2.5"><span className="flex items-center gap-2.5"><Avatar name={c.name} size="sm" /><span><b className="text-slate-800">{c.name}</b><span className="block text-[11px] text-slate-500">{c.branch} · batch {c.batch}</span></span></span></td>
                  <td className="px-3 py-2.5 font-semibold">{lpa(c.offer!.ctcLpa)}</td>
                  <td className="px-3 py-2.5 text-xs text-slate-500">Joining {fmtDateY(c.offer!.joiningDate)}</td>
                  <td className="px-3 py-2.5">{c.rating12 ? <span className="flex items-center gap-1 text-xs"><TrendingUp className="h-3.5 w-3.5 text-emerald-600" />12-mo rating <b>{c.rating12.toFixed(1)}</b></span> : null}</td>
                  <td className="px-5 py-2.5 text-right"><StagePill c={c} /></td>
                </tr>
              ))}</tbody></table>
            </Card>
          )
        })}
      </div>
      <Dossier id={open} onClose={() => setOpen(null)} />
      {imp && <ImportModal onClose={() => setImp(false)} />}
    </>
  )
}

function ImportModal({ onClose }: { onClose: () => void }) {
  const { s, update } = useStore()
  const [text, setText] = useState(SAMPLE)
  const lines = text.trim().split('\n').slice(1).filter(Boolean).map(l => l.split(',').map(x => x.trim()))
  const rows = lines.map(([name, college, branch, batch, ctc, joined, r12]) => ({ name, college: s.colleges.find(c => c.short.toLowerCase() === (college ?? '').toLowerCase()), branch, batch: +batch, ctc: +ctc, joined: joined?.toLowerCase() === 'yes', r12: r12 ? +r12 : undefined }))
  const ok = rows.filter(r => r.name && r.college && r.batch && r.batch < 2026 && r.ctc > 0)
  const bad = rows.length - ok.length

  const run = (x: State): State => {
    const d = E.clone(x)
    const tpl = d.candidates.find(c => c.batch < 2026 && c.stage === 'joined')!
    ok.forEach((r, i) => {
      d.seq += 1
      const c: Candidate = { ...E.clone(tpl), id: `cd-imp-${d.seq}`, name: r.name, branch: r.branch, batch: r.batch, collegeId: r.college!.id, roll: `IMP${r.batch}${String(d.seq).slice(-4)}`, stage: r.joined ? 'joined' : 'reneged', rating12: r.r12, rating6: r.r12, hrms: undefined, scorecards: [], history: [{ at: `${r.batch}-07-15T09:30:00+05:30`, stage: r.joined ? 'joined' : 'reneged', by: 'History import', note: 'Imported from a past-season CSV' }] }
      c.offer = { ...c.offer!, ctcLpa: r.ctc, joiningDate: `${r.batch}-07-15T09:30:00+05:30` }
      const drive = d.drives.find(dr => dr.collegeId === r.college!.id && dr.batch === r.batch)
      if (drive) c.driveId = drive.id
      else { const id = `drv-imp-${r.college!.id}-${r.batch}`; if (!d.drives.some(dr => dr.id === id)) d.drives.push({ ...E.clone(d.drives.find(dr => dr.status === 'closed')!), id, collegeId: r.college!.id, batch: r.batch, status: 'closed', chat: [] }); c.driveId = id }
      d.candidates.push(c)
      void i
    })
    for (const b of [...new Set(ok.map(r => r.batch))]) {
      const rs = ok.filter(r => r.batch === b), p = d.pastSeasons.find(x => x.batch === b)
      if (p) { p.offers += rs.length; p.hires += rs.length; p.joined += rs.filter(r => r.joined).length }
      else d.pastSeasons.unshift({ batch: b, offers: rs.length, hires: rs.length, joined: rs.filter(r => r.joined).length, avgCtc: rs.reduce((a, r) => a + r.ctc, 0) / rs.length, costPerHire: 60000, daysToHire: 70 })
    }
    E.log(d, 'History import', `${ok.length} past hires imported`)
    return d
  }

  return (
    <Modal open onClose={onClose} title="Import a past season" sub="Paste a CSV export from your old tracker. Columns: name, college, branch, batch, ctc_lpa, joined, rating_12m" width="max-w-2xl" footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button icon={Upload} disabled={!ok.length} onClick={() => { update(run, `${ok.length} past hires imported`); onClose() }}>Import {ok.length} rows</Button></>}>
      <Field label="CSV"><textarea className={`${inputCls} h-36 py-2 font-mono text-xs`} value={text} onChange={e => setText(e.target.value)} /></Field>
      <p className="mt-2 text-xs text-slate-500">{ok.length} rows ready{bad ? `, ${bad} skipped (unknown college short name or batch 2026 or later)` : ''}. College must match a short name such as {s.colleges.slice(0, 3).map(c => c.short).join(', ')}.</p>
    </Modal>
  )
}
