import { useState } from 'react'
import { Building2, Palette, ShieldCheck, FileSignature, EyeOff, Save, RotateCcw } from 'lucide-react'
import { useStore } from '../store'
import { fmtDateY } from '../logic/time'
import { Button, Card, CardHead, Field, PageHead, Pill, Toggle, cx, inputCls, inr } from '../components/ui'

const BANNERS: Record<string, string> = { 'Executive Navy': 'from-slate-900 to-blue-900', 'Ocean Blue': 'from-blue-600 to-cyan-500', 'Emerald': 'from-emerald-700 to-teal-500', 'Sunset': 'from-orange-500 to-rose-500' }

export function Org() {
  const { s, update, reset } = useStore()
  const [co, setCo] = useState(s.company)
  const t = s.settings.offerTemplate
  const role = s.roles.find(r => r.status === 'open')

  return (
    <>
      <PageHead eyebrow="Workspace" title="Organisation settings" sub="Company profile, the branding students see, offer defaults and privacy controls." right={<Button icon={Save} onClick={() => update(x => ({ ...x, company: co }), 'Company profile saved')}>Save profile</Button>} />
      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHead title="Company profile" icon={Building2} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Company name"><input className={inputCls} value={co.name} onChange={e => setCo({ ...co, name: e.target.value })} /></Field>
            <Field label="Industry"><input className={inputCls} value={co.industry} onChange={e => setCo({ ...co, industry: e.target.value })} /></Field>
            <Field label="Headquarters"><input className={inputCls} value={co.hq} onChange={e => setCo({ ...co, hq: e.target.value })} /></Field>
            <Field label="State"><input className={inputCls} value={co.state} onChange={e => setCo({ ...co, state: e.target.value })} /></Field>
            <Field label="Website"><input className={inputCls} value={co.website} onChange={e => setCo({ ...co, website: e.target.value })} /></Field>
            <Field label="HRMS"><select className={inputCls} value={co.hrms} onChange={e => setCo({ ...co, hrms: e.target.value })}>{['Workday', 'SAP SuccessFactors', 'Darwinbox', 'Keka'].map(h => <option key={h}>{h}</option>)}</select></Field>
          </div>
          <p className="mt-4 mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-600"><Palette className="h-3.5 w-3.5" />Banner</p>
          <div className="flex flex-wrap gap-2">{Object.entries(BANNERS).map(([k, g]) => <button key={k} onClick={() => setCo({ ...co, banner: k })} className={cx('flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs', co.banner === k ? 'border-blue-500 ring-2 ring-blue-100' : 'border-slate-200')}><span className={cx('h-4 w-6 rounded bg-gradient-to-r', g)} />{k}</button>)}</div>
        </Card>
        <Card>
          <CardHead title="Invite preview" sub="What a TPO and students see" icon={Palette} tone="violet" />
          <div className="overflow-hidden rounded-xl border border-slate-200">
            <div className={cx('bg-gradient-to-r px-4 py-5 text-white', BANNERS[co.banner] ?? BANNERS['Executive Navy'])}><p className="text-[11px] uppercase tracking-wider text-white/70">Campus drive invite</p><p className="text-lg font-bold">{co.name}</p><p className="text-xs text-white/80">{co.industry} · {co.hq}</p></div>
            <div className="space-y-1 p-4 text-[12.5px] text-slate-700"><p><b>{role?.title ?? 'Graduate Engineer'}</b></p><p>CTC ₹{role?.ctcMin}–{role?.ctcMax} LPA · Batch {role?.bar.batch}</p><p className="text-slate-500">Min CGPA {role?.bar.minCgpa} · AES {role?.bar.minAes}+ · {role?.bar.branches.join(', ')}</p></div>
          </div>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHead title="Offer defaults" sub="Used by Rule 7 for every new offer" icon={FileSignature} tone="emerald" />
          <div className="grid grid-cols-2 gap-3 text-[13px]">
            {[['Joining bonus', inr(t.joiningBonus)], ['Variable pay', `${t.variablePct}% of CTC`], ['Offer valid for', `${t.expiryDays} days`], ['Joining date', fmtDateY(t.joiningDate)]].map(([k, v]) => <div key={k} className="rounded-lg bg-slate-50 px-3 py-2"><p className="text-[11px] text-slate-500">{k}</p><b>{v}</b></div>)}
          </div>
          <p className="mt-2 text-[11px] text-slate-400">Edit these from Offers → Offer template.</p>
        </Card>
        <Card>
          <CardHead title="Privacy (DPDP Act 2023)" sub="Zero-PII until shortlist" icon={ShieldCheck} tone="blue" />
          <div className="space-y-3 text-[13px] text-slate-700">
            <div className="flex items-center justify-between"><span className="flex items-center gap-2"><EyeOff className="h-4 w-4 text-slate-400" />Blind screening (hide names until shortlist)</span><Toggle on={s.settings.blindMode} onChange={v => update(x => ({ ...x, settings: { ...x.settings, blindMode: v } }), v ? 'Blind screening on' : 'Blind screening off')} /></div>
            <div className="flex items-center justify-between"><span>CGPA, phone and email masked until shortlist</span><Pill tone="green">Always on</Pill></div>
            <div className="flex items-center justify-between"><span>Data region</span><b>Google Cloud Mumbai (asia-south1)</b></div>
            <div className="flex items-center justify-between"><span>Delete unselected student data after</span><b>180 days</b></div>
          </div>
        </Card>
      </div>
      <Card className="mt-6">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-sm font-bold text-slate-900">Reset demo data</p><p className="text-xs text-slate-500">Puts every student, drive and rule back to the starting state. Only affects this browser.</p></div><Button variant="danger" icon={RotateCcw} onClick={reset}>Reset demo</Button></div>
      </Card>
    </>
  )
}
