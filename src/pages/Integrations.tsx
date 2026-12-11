import { useState } from 'react'
import { Plug, CheckCircle2, Copy, Webhook, KeyRound, Database, Calendar, FileSignature, MessageCircle, ShieldCheck, FileCheck2, Lock, Slack, Users, GraduationCap, Mail, Code2, BarChart3 } from 'lucide-react'
import { useStore } from '../store'
import * as E from '../logic/engine'
import { Button, Card, CardHead, PageHead, Pill, cx } from '../components/ui'

const ICON: Record<string, React.ComponentType<{ className?: string }>> = { 'i-req': Database, 'i-hrms': Users, 'i-cal': Calendar, 'i-esign': FileSignature, 'i-wa': MessageCircle, 'i-bgv': ShieldCheck, 'i-digi': FileCheck2, 'i-sso': Lock, 'i-slack': Slack, 'i-teams': Users, 'i-lms': GraduationCap, 'i-mail': Mail, 'i-hr': Code2, 'i-mettl': Code2, 'i-cs': Code2, 'i-bi': BarChart3 }
const PRI = { P0: 'Must-have bridge', P1: 'Enterprise checklist', P2: 'Nice to have' } as const

export function Integrations() {
  const { s, update, toast } = useStore()
  const [copied, setCopied] = useState('')
  const toggle = (id: string) => update(x => { const d = E.clone(x); const i = d.integrations.find(y => y.id === id)!; i.status = i.status === 'connected' ? 'available' : 'connected'; E.log(d, 'Integrations', `${i.name} ${i.status === 'connected' ? 'connected' : 'disconnected'}`); return d })
  const copy = (k: string, v: string) => { try { navigator.clipboard?.writeText(v) } catch { /* ignore */ } setCopied(k); toast('Copied') }
  const hook = 'https://api.campusos.demo/v1/hooks/assessments/rsi-7f3a'

  return (
    <>
      <PageHead eyebrow="Connect" title="Integrations" sub="Bridges that remove the two manual steps from the current funnel (score CSV import and re-typing hires into the HRMS), plus the enterprise checklist." />
      {(['P0', 'P1', 'P2'] as const).map(p => (
        <section key={p} className="mb-6">
          <div className="mb-3 flex items-center gap-2"><Pill tone={p === 'P0' ? 'red' : p === 'P1' ? 'amber' : 'slate'}>{p}</Pill><h2 className="text-sm font-bold text-slate-800">{PRI[p]}</h2></div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {s.integrations.filter(i => i.priority === p).map(i => { const I = ICON[i.id] ?? Plug; return (
              <Card key={i.id}>
                <div className="flex items-start gap-3"><span className={cx('grid h-10 w-10 place-items-center rounded-xl', i.status === 'connected' ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-500')}><I className="h-5 w-5" /></span><div className="flex-1"><p className="text-[14px] font-bold text-slate-900">{i.name}</p><p className="text-[11px] text-slate-500">{i.category}{i.vendor ? ` · ${i.vendor}` : ''}</p></div>{i.status === 'connected' && <Pill tone="green"><CheckCircle2 className="h-3 w-3" />Connected</Pill>}{i.status === 'coming_soon' && <Pill tone="slate">Coming soon</Pill>}</div>
                <p className="mt-2 text-[12.5px] text-slate-600">{i.detail}</p>
                {i.status !== 'coming_soon' && <div className="mt-3 border-t border-slate-100 pt-3"><Button size="sm" variant={i.status === 'connected' ? 'secondary' : 'primary'} onClick={() => toggle(i.id)}>{i.status === 'connected' ? 'Disconnect' : 'Connect'}</Button></div>}
              </Card>
            ) })}
          </div>
        </section>
      ))}
      <Card>
        <CardHead title="Assessment webhook" sub="Vendors post scores here, signed with HMAC SHA-256. Scores land on the student and Rule 1 runs at once. No CSV import." icon={Webhook} tone="violet" />
        <div className="space-y-2 text-[12.5px]">
          {[['url', 'Endpoint', hook], ['secret', 'Signing secret', 'whsec_demo_••••••••••3a9c']].map(([k, label, v]) => (
            <div key={k} className="flex items-center gap-3 rounded-lg bg-slate-50 px-3 py-2"><KeyRound className="h-4 w-4 text-slate-400" /><span className="w-28 text-slate-500">{label}</span><code className="flex-1 truncate text-slate-800">{v}</code>{k === 'url' && <Button size="sm" variant="ghost" icon={Copy} onClick={() => copy(k, v)}>{copied === k ? 'Copied' : 'Copy'}</Button>}</div>
          ))}
        </div>
        <p className="mt-2 text-[11px] text-slate-400">Demo values. Nothing is listening at this address.</p>
      </Card>
    </>
  )
}
