import { useState } from 'react'
import { ClipboardCheck, Recycle, ShieldCheck, Webhook, Zap, Timer, Camera, Copy } from 'lucide-react'
import { useStore } from '../store'
import * as E from '../logic/engine'
import { fmtDT } from '../logic/time'
import { Button, Card, CardHead, PageHead, Pill, cx } from '../components/ui'
import { ScoreModal, displayName } from '../components/Candidate'
import type { Candidate } from '../logic/types'

export function Assessments() {
  const { s, update, toast } = useStore()
  const [rec, setRec] = useState<Candidate | null>(null)
  const live = s.drives.filter(d => d.status === 'live')
  const scored = s.candidates.filter(c => c.test && c.batch === 2026).sort((a, b) => b.test!.at.localeCompare(a.test!.at))
  const blind = s.settings.blindMode
  return (
    <>
      <PageHead eyebrow="Step 10 · Assess" title="Assessments" sub="Reuse the AIVI benchmark the student already took as round 1, or run a proctored test. Vendor scores land by signed webhook, so nobody imports a CSV." />
      <div className="grid gap-4 md:grid-cols-3">
        <Card><CardHead title="Reuse AIVI benchmark" sub="Students skip a repeat test. Their AES becomes the round-1 score." icon={Recycle} tone="emerald" /><p className="text-xs text-slate-500">Best for high-volume drives. Saves about 2 hours per student.</p></Card>
        <Card><CardHead title="AIVI proctored test" sub="Aptitude, DSA and SQL with webcam and tab-switch checks" icon={Camera} tone="blue" /><div className="flex flex-wrap gap-1.5"><Pill tone="slate"><Timer className="h-3 w-3" />75 min</Pill><Pill tone="slate">3 sections</Pill><Pill tone="green"><ShieldCheck className="h-3 w-3" />Proctored</Pill></div></Card>
        <Card><CardHead title="Vendor webhooks" sub="HackerRank connected. Mettl and CodeSignal available." icon={Webhook} tone="violet" /><button onClick={() => { try { navigator.clipboard.writeText('https://hooks.campusos.in/v1/scores/rsys-demo'); toast('Webhook address copied') } catch { toast('Copy not allowed here', 'warn') } }} className="flex w-full items-center gap-2 truncate rounded-lg bg-slate-50 px-3 py-2 text-left font-mono text-[11px] text-slate-600 hover:bg-slate-100"><Copy className="h-3.5 w-3.5 shrink-0" />hooks.campusos.in/v1/scores/rsys-demo</button></Card>
      </div>

      <div className="mt-6 space-y-4">
        {live.map(d => {
          const r = s.roles.find(x => x.id === d.roleId)!, col = E.collegeOf(s, d.collegeId)
          const waiting = s.candidates.filter(c => c.driveId === d.id && c.stage === 'eligible')
          const assessed = s.candidates.filter(c => c.driveId === d.id && c.test)
          const pass = assessed.filter(c => c.test!.score >= r.testCutoff).length
          return (
            <Card key={d.id}>
              <CardHead title={`${col.short} · ${r.title}`} sub={`Cutoff ${r.testCutoff}% · ${assessed.length} scored · ${pass} at or above cutoff`} icon={ClipboardCheck} right={<div className="flex gap-2"><Button size="sm" variant="secondary" icon={Recycle} disabled={!waiting.length} onClick={() => update(x => E.runAutomations(E.reuseBenchmark(x, d.id)), `AIVI benchmark reused for ${waiting.length} students. Rules ran`)}>Reuse benchmark ({waiting.length})</Button><Button size="sm" icon={Zap} onClick={() => update(E.runAutomations, 'Rules ran')}>Run Rule 1</Button></div>} />
              <Histogram scores={assessed.map(c => c.test!.score)} cutoff={r.testCutoff} />
              {waiting.length > 0 && (
                <div className="mt-4"><p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-400">Waiting for a score</p>
                  <div className="flex flex-wrap gap-2">{waiting.map(c => <button key={c.id} onClick={() => setRec(c)} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-blue-300 hover:bg-blue-50">{displayName(c, blind)} · AES {c.aes} · <span className="text-blue-600">simulate webhook</span></button>)}</div>
                </div>
              )}
            </Card>
          )
        })}
      </div>

      <Card className="mt-6">
        <CardHead title="Score feed" sub="Latest results received, newest first" icon={Webhook} tone="violet" />
        <div className="divide-y divide-slate-100">
          {scored.slice(0, 12).map(c => { const r = E.roleOf(s, c); return (
            <div key={c.id} className="flex flex-wrap items-center gap-3 py-2.5 text-sm">
              <span className="w-44 truncate font-medium text-slate-800">{displayName(c, blind)}</span>
              <Pill tone="slate">{c.test!.vendor}</Pill>
              <span className={cx('font-bold', c.test!.score >= r.testCutoff ? 'text-emerald-600' : 'text-red-600')}>{c.test!.score}%</span>
              <span className="text-xs text-slate-500">DSA {c.test!.sections.dsa} · SQL {c.test!.sections.sql} · Apt {c.test!.sections.aptitude}</span>
              {c.test!.proctorFlags > 0 && <Pill tone="amber">{c.test!.proctorFlags} proctor flag</Pill>}
              <span className="ml-auto text-[11px] text-slate-400">{fmtDT(c.test!.at)}</span>
            </div>
          ) })}
        </div>
      </Card>
      {rec && <ScoreModal c={rec} onClose={() => setRec(null)} />}
    </>
  )
}

function Histogram({ scores, cutoff }: { scores: number[]; cutoff: number }) {
  const bins = Array.from({ length: 8 }, (_, i) => 30 + i * 10)
  const counts = bins.map(b => scores.filter(x => x >= b && x < b + 10).length)
  const max = Math.max(1, ...counts)
  return (
    <div>
      <div className="flex h-24 items-end gap-1.5">
        {bins.map((b, i) => <div key={b} className="flex flex-1 flex-col items-center justify-end gap-1"><span className="text-[10px] text-slate-500">{counts[i] || ''}</span><div className={cx('w-full rounded-t', b + 10 > cutoff ? 'bg-emerald-400' : 'bg-slate-300')} style={{ height: `${(counts[i] / max) * 72}px`, minHeight: counts[i] ? 4 : 0 }} /></div>)}
      </div>
      <div className="mt-1 flex gap-1.5">{bins.map(b => <span key={b} className="flex-1 text-center text-[10px] text-slate-400">{b}–{b + 9}</span>)}</div>
      <p className="mt-1 text-[11px] text-slate-400">Green bars sit at or above the {cutoff}% cutoff</p>
    </div>
  )
}
