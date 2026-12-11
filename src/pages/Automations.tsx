import { Zap, Clock3, Play, ScrollText, ListChecks, Send, Timer, Bell, MailX, Lock, RefreshCcw, FileSignature } from 'lucide-react'
import { useStore } from '../store'
import * as E from '../logic/engine'
import type { RuleId } from '../logic/types'
import { fmtDT, relative } from '../logic/time'
import { Button, Card, CardHead, PageHead, Pill, Toggle, IconChip } from '../components/ui'

const ICON: Record<RuleId, React.ComponentType<{ className?: string }>> = { r1_shortlist: ListChecks, r2_advance: Send, r3_reminders: Bell, r4_autoreject: MailX, r5_autoclose: Lock, r6_backfill: RefreshCcw, r7_bulkoffer: FileSignature }
const PARAM_LABEL: Record<string, string> = { minAvg: 'Offer-ready average ≥', waitlistAvg: 'Waitlist average ≥', panelHours: 'Panel reminder after (h)', offerHours: 'Offer reminder before expiry (h)', delayHours: 'Send note after (h)' }
const STEP: Record<RuleId, string> = { r1_shortlist: 'Step 11', r2_advance: 'Step 15', r3_reminders: 'Steps 14 & 17', r4_autoreject: 'Step 12', r5_autoclose: 'Step 18', r6_backfill: 'Step 18', r7_bulkoffer: 'Step 16' }

export function Automations() {
  const { s, update } = useStore()
  const after = E.runAutomations(s)
  const pending = after.log.length - s.log.length
  const set = (id: RuleId, fn: (r: typeof s.rules[number]) => void) => update(x => { const d = E.clone(x); fn(d.rules.find(r => r.id === id)!); return d })

  return (
    <>
      <PageHead eyebrow="Automate" title="Automation rules" sub="Seven rules from the updated funnel. They run each time something changes and every hour on the clock. Each run is written to the log below." right={<><Button variant="secondary" icon={Clock3} onClick={() => update(x => E.advanceClock(x, 24), 'Demo clock moved 1 day and rules ran')}>+1 day</Button><Button icon={Play} onClick={() => update(E.runAutomations, pending ? `Rules ran: ${pending} actions` : 'Rules ran. Nothing to do')}>Run now{pending ? ` (${pending})` : ''}</Button></>} />

      <div className="grid gap-4 lg:grid-cols-2">
        {s.rules.map((r, i) => {
          const I = ICON[r.id]
          const runs = s.log.filter(l => l.rule.startsWith(`Rule ${i + 1}`)).length
          return (
            <Card key={r.id} className={r.enabled ? '' : 'opacity-70'}>
              <div className="flex items-start gap-3">
                <IconChip icon={I} tone={r.enabled ? 'blue' : 'slate'} />
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-2"><p className="text-[14px] font-bold text-slate-900">Rule {i + 1} · {r.name}</p><Pill tone="slate">{STEP[r.id]}</Pill></div>
                  <p className="mt-1 text-[12.5px] leading-relaxed text-slate-600">{r.description}</p>
                </div>
                <Toggle on={r.enabled} onChange={v => update(x => { const d = E.clone(x); d.rules.find(y => y.id === r.id)!.enabled = v; return d }, `Rule ${i + 1} ${v ? 'on' : 'off'}`)} />
              </div>
              {Object.keys(r.params).length > 0 && (
                <div className="mt-3 flex flex-wrap gap-3 border-t border-slate-100 pt-3">
                  {Object.entries(r.params).map(([k, v]) => (
                    <label key={k} className="flex items-center gap-2 text-xs text-slate-600">{PARAM_LABEL[k] ?? k}<input type="number" step={k.includes('Avg') ? 0.1 : 1} min={0} value={v} onChange={e => set(r.id, x => { x.params[k] = +e.target.value })} className="h-8 w-20 rounded-lg border border-slate-200 px-2 text-sm" /></label>
                  ))}
                </div>
              )}
              {r.id === 'r1_shortlist' && <p className="mt-3 text-[11px] text-slate-500">Uses each role's test cutoff and AES bar. Today: {s.roles.filter(x => x.status === 'open').map(x => `${x.title} ${x.testCutoff}% / AES ${x.bar.minAes}`).join(' · ')}</p>}
              <p className="mt-2 flex items-center gap-1 text-[11px] text-slate-400"><Zap className="h-3 w-3" />{runs} actions logged</p>
            </Card>
          )
        })}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHead title="Automation log" sub={`Demo clock: ${fmtDT(s.now)}`} icon={ScrollText} />
          <div className="max-h-[460px] divide-y divide-slate-100 overflow-y-auto">{s.log.slice(0, 80).map(l => (
            <div key={l.id} className="flex gap-3 py-2.5 text-[12.5px]"><span className="w-20 shrink-0 text-[11px] text-slate-400">{relative(l.at, s.now)}</span><Pill tone={l.rule.startsWith('Rule') ? 'blue' : 'slate'}>{l.rule}</Pill><span className="text-slate-700">{l.text}</span></div>
          ))}</div>
        </Card>
        <Card>
          <CardHead title="Waiting to run" sub="What the next run would do" icon={Timer} tone="amber" />
          {pending ? <ul className="space-y-2 text-[12.5px] text-slate-700">{after.log.slice(0, pending).map(l => <li key={l.id} className="rounded-lg bg-amber-50/60 px-3 py-2"><b className="block text-[11px] text-amber-700">{l.rule}</b>{l.text}</li>)}</ul> : <p className="text-sm text-slate-500">Nothing is waiting. Move the demo clock to see reminders and auto-rejects fire.</p>}
        </Card>
      </div>
    </>
  )
}
