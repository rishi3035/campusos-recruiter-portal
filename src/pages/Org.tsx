// 8. Organization Profile (8.1–8.4): company details, brand assets, brand page, live invite preview.
import { useEffect, useMemo, useState } from 'react'
import { Building2, Eye, Image as ImageIcon, MapPin, Palette, Plus, RotateCcw, Save, Smartphone, Sparkles, X } from 'lucide-react'
import { useStore } from '../store'
import * as E from '../logic/engine'
import { activeRole, openRoles } from '../logic/match'
import type { State } from '../logic/types'
import { Button, Card, CardHead, DotChip, Field, Modal, SourceTag, cx, inputCls, lpa } from '../components/ui'

export const BANNERS: Record<string, string> = {
  'Executive Navy': 'from-slate-900 to-blue-900',
  'Ocean Blue': 'from-blue-600 to-cyan-500',
  'Emerald': 'from-emerald-700 to-teal-500',
  'Sunset': 'from-orange-500 to-rose-500',
  'Royal Violet': 'from-violet-700 to-indigo-500',
}
const PERK_IDEAS = ['Mentor from week one', 'Hybrid work', 'Learning budget', 'Health cover for family', 'Relocation support', 'Joining bonus', 'Global projects']
const HRMS = ['Workday', 'SAP SuccessFactors', 'Darwinbox', 'Keka']

/** Brand page fields ride along inside s.company (extra keys are kept in the saved demo state). */
interface BrandExtra { hrLead: string; tagline: string; whyJoin: string; perks: string[] }
type Company = State['company']
type Draft = Company & BrandExtra

function toDraft(c: Company): Draft {
  const x = c as Company & Partial<BrandExtra>
  return {
    ...c,
    hrLead: x.hrLead ?? 'Abhishek Kumar',
    tagline: x.tagline ?? 'Engineer the cloud for teams around the world',
    whyJoin: x.whyJoin ?? 'You ship real code from week three, pair with senior architects and rotate across two product teams in your first year.',
    perks: x.perks ?? ['Mentor from week one', 'Hybrid work', 'Learning budget', 'Health cover for family'],
  }
}
const initials = (n: string) => n.split(/\s+/).filter(Boolean).map(w => w[0]).slice(0, 2).join('').toUpperCase() || '?'

export function Org() {
  const { s, update } = useStore()
  const [co, setCo] = useState<Draft>(() => toDraft(s.company))
  const [logo, setLogo] = useState<string | null>(null)
  const [preview, setPreview] = useState(false)
  const [perk, setPerk] = useState('')
  useEffect(() => { setCo(toDraft(s.company)) }, [s.company])
  useEffect(() => () => { if (logo) try { URL.revokeObjectURL(logo) } catch { /* ignore */ } }, [logo])

  const saved = useMemo(() => toDraft(s.company), [s.company])
  const dirty = JSON.stringify(saved) !== JSON.stringify(co)
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setCo(x => ({ ...x, [k]: v }))
  const nameOk = co.name.trim().length > 0
  const save = () => update(x => E.saveBrand(x, { ...x.company, ...co } as Company), 'Organization and branding saved. TPOs and students now see this version.')

  const pickLogo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    if (!f) return
    try { if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') setLogo(URL.createObjectURL(f)) } catch { /* preview not supported */ }
  }
  const addPerk = (p: string) => { const t = p.trim(); if (t && !co.perks.includes(t)) set('perks', [...co.perks, t]); setPerk('') }

  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2"><h1 className="text-2xl font-bold tracking-tight text-slate-900">Organization Profile</h1><DotChip tone="green">Verified Partner</DotChip></div>
          <p className="mt-1 text-sm text-slate-500">How TPOs and students see you. Edit on the left, check the phone preview on the right, then save.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" icon={RotateCcw} disabled={!dirty} title={dirty ? undefined : 'Nothing changed yet'} onClick={() => setCo(saved)}>Discard changes</Button>
          <Button icon={Save} disabled={!nameOk} title={nameOk ? undefined : 'Type a company name first'} onClick={save}>Save Organization & Branding</Button>
        </div>
      </div>
      {dirty && <p className="-mt-3 mb-4 text-xs font-medium text-amber-700">You have unsaved changes. Students still see the last saved version.</p>}

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          {/* 8.1 */}
          <Card>
            <CardHead title="Company details" sub="Shown on every campus invite" icon={Building2} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Company name"><input aria-label="Company name" className={inputCls} value={co.name} onChange={e => set('name', e.target.value)} /></Field>
              <Field label="HR lead"><input aria-label="HR lead" className={inputCls} value={co.hrLead} onChange={e => set('hrLead', e.target.value)} /></Field>
              <Field label="Industry"><input aria-label="Industry" className={inputCls} value={co.industry} onChange={e => set('industry', e.target.value)} /></Field>
              <Field label="Careers site"><input aria-label="Careers site" className={inputCls} value={co.website} onChange={e => set('website', e.target.value)} /></Field>
              <Field label="Head office city"><input aria-label="Head office city" className={inputCls} value={co.hq} onChange={e => set('hq', e.target.value)} /></Field>
              <Field label="State"><input aria-label="State" className={inputCls} value={co.state} onChange={e => set('state', e.target.value)} /></Field>
              <Field label="HR system"><select aria-label="HR system" className={inputCls} value={co.hrms} onChange={e => set('hrms', e.target.value)}>{HRMS.map(h => <option key={h}>{h}</option>)}</select></Field>
            </div>
            {!nameOk && <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">Type a company name. Students need it to know who is inviting them.</p>}
          </Card>

          {/* 8.2 */}
          <Card>
            <CardHead title="Brand assets" sub="Logo and cover banner" icon={Palette} tone="violet" />
            <div className="flex flex-wrap items-center gap-4">
              <Logo name={co.name} src={logo} size="lg" />
              <div className="space-y-1">
                <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-white px-3.5 text-[13px] font-semibold text-slate-700 ring-1 ring-inset ring-slate-200 hover:bg-slate-50">
                  <ImageIcon className="h-4 w-4" />Choose logo<input aria-label="Choose logo" type="file" accept="image/*" className="sr-only" onChange={pickLogo} />
                </label>
                <p className="text-[11px] text-slate-500">{logo ? 'Preview only. In this demo the picture stays in your browser.' : 'No logo yet, so students see your initials.'}</p>
                {logo && <button className="text-[11px] font-semibold text-slate-500 hover:text-slate-800" onClick={() => setLogo(null)}>Remove logo</button>}
              </div>
            </div>
            <p className="mb-2 mt-5 text-xs font-semibold text-slate-600">Cover banner</p>
            <div className="flex flex-wrap gap-2">
              {Object.entries(BANNERS).map(([k, g]) => (
                <button key={k} aria-pressed={co.banner === k} onClick={() => set('banner', k)} className={cx('flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium', co.banner === k ? 'border-blue-500 text-blue-700 ring-2 ring-blue-100' : 'border-slate-200 text-slate-600 hover:bg-slate-50')}>
                  <span className={cx('h-4 w-7 rounded bg-gradient-to-r', g)} />{k}
                </button>
              ))}
            </div>
          </Card>

          {/* 8.3 */}
          <Card>
            <CardHead title={<span className="flex flex-wrap items-center gap-2">Brand page <SourceTag src="LinkedIn / Naukri / Unstop" /></span>} sub="Students see this on every invite" icon={Sparkles} tone="amber"
              right={<Button size="sm" variant="secondary" icon={Eye} onClick={() => setPreview(true)}>Preview as student</Button>} />
            <div className="space-y-4">
              <Field label="Tagline" hint="One line, under 80 characters."><input aria-label="Tagline" maxLength={80} className={inputCls} value={co.tagline} onChange={e => set('tagline', e.target.value)} /></Field>
              <Field label="Why join us"><textarea aria-label="Why join us" rows={3} className={cx(inputCls, 'h-auto py-2')} value={co.whyJoin} onChange={e => set('whyJoin', e.target.value)} /></Field>
              <div>
                <p className="mb-1 text-xs font-medium text-slate-600">Perks</p>
                <div className="flex flex-wrap gap-1.5">
                  {co.perks.map(p => <span key={p} className="inline-flex items-center gap-1 rounded-full bg-blue-50 py-1 pl-3 pr-1.5 text-xs font-semibold text-blue-700">{p}<button aria-label={`Remove ${p}`} onClick={() => set('perks', co.perks.filter(x => x !== p))} className="rounded-full p-0.5 hover:bg-blue-100"><X className="h-3 w-3" /></button></span>)}
                  {!co.perks.length && <span className="text-xs text-slate-500">No perks yet. Add one below.</span>}
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {PERK_IDEAS.filter(p => !co.perks.includes(p)).map(p => <button key={p} onClick={() => addPerk(p)} className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium text-slate-600 ring-1 ring-inset ring-slate-200 hover:bg-slate-50"><Plus className="h-3 w-3" />{p}</button>)}
                </div>
                <div className="mt-2 flex gap-2">
                  <input aria-label="New perk" className={inputCls} placeholder="Type your own perk" value={perk} onChange={e => setPerk(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') addPerk(perk) }} />
                  <Button variant="secondary" disabled={!perk.trim()} title={perk.trim() ? undefined : 'Type a perk first'} onClick={() => addPerk(perk)}>Add</Button>
                </div>
              </div>
            </div>
          </Card>
        </div>

        {/* 8.4 */}
        <div>
          <Card className="xl:sticky xl:top-4">
            <CardHead title="Live campus invite preview" sub="What a student sees on their phone" icon={Smartphone} tone="sky" />
            <Phone co={co} logo={logo} />
          </Card>
        </div>
      </div>

      <Modal open={preview} onClose={() => setPreview(false)} title="Student view" sub="Your brand page as students see it in the CampusOS app" footer={<Button variant="secondary" onClick={() => setPreview(false)}>Close</Button>}>
        <BrandPage co={co} logo={logo} />
      </Modal>
    </>
  )
}

function Logo({ name, src, size = 'md' }: { name: string; src: string | null; size?: 'md' | 'lg' }) {
  const cls = size === 'lg' ? 'h-16 w-16 text-lg' : 'h-11 w-11 text-sm'
  return src
    ? <img src={src} alt="Company logo" className={cx('shrink-0 rounded-xl border border-slate-200 bg-white object-contain', cls)} />
    : <span className={cx('grid shrink-0 place-items-center rounded-xl bg-white font-bold text-blue-700 ring-1 ring-slate-200', cls)}>{initials(name)}</span>
}

function useInviteRole() {
  const { s } = useStore()
  return activeRole(s) ?? openRoles(s)[0]
}

function Phone({ co, logo }: { co: Draft; logo: string | null }) {
  const role = useInviteRole()
  return (
    <div data-testid="invite-preview" className="mx-auto w-full max-w-[290px] rounded-[2rem] border-[6px] border-slate-900 bg-slate-900 shadow-lg">
      <div className="overflow-hidden rounded-[1.6rem] bg-white">
        <div className="flex items-center justify-between bg-white px-4 pb-1 pt-2 text-[10px] font-semibold text-slate-500"><span>9:41</span><span>CampusOS</span></div>
        <div className={cx('relative bg-gradient-to-r px-4 pb-8 pt-4 text-white', BANNERS[co.banner] ?? BANNERS['Executive Navy'])}>
          <p className="text-[10px] uppercase tracking-wider text-white/70">Campus drive invite</p>
          <p className="mt-0.5 line-clamp-2 text-[13px] font-semibold">{co.tagline || 'Your tagline shows here'}</p>
          <div className="absolute -bottom-6 left-4"><Logo name={co.name} src={logo} /></div>
        </div>
        <div className="space-y-2.5 px-4 pb-4 pt-8 text-[12px] text-slate-700">
          <div><p className="text-[15px] font-bold text-slate-900">{co.name || 'Company name'}</p><p className="flex items-center gap-1 text-[11px] text-slate-500"><MapPin className="h-3 w-3" />{co.industry} · {co.hq}{co.state ? `, ${co.state}` : ''}</p></div>
          {role && <div className="rounded-xl bg-slate-50 p-2.5"><p className="font-semibold text-slate-900">{role.title}</p><p className="text-[11px] text-slate-500">{lpa(role.ctcMin)}–{role.ctcMax} LPA · Batch {role.bar.batch} · {role.location}</p></div>}
          {co.perks.length > 0 && <div className="flex flex-wrap gap-1">{co.perks.slice(0, 4).map(p => <span key={p} className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-700">{p}</span>)}</div>}
          <p className="line-clamp-3 text-[11px] text-slate-600">{co.whyJoin}</p>
          <div className="rounded-lg bg-blue-600 py-2 text-center text-[12px] font-semibold text-white">Apply in one tap</div>
          <p className="text-center text-[10px] text-slate-400">HR contact: {co.hrLead || 'not set'}</p>
        </div>
      </div>
    </div>
  )
}

function BrandPage({ co, logo }: { co: Draft; logo: string | null }) {
  const role = useInviteRole()
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200">
      <div className={cx('bg-gradient-to-r px-5 py-6 text-white', BANNERS[co.banner] ?? BANNERS['Executive Navy'])}>
        <div className="flex items-center gap-3"><Logo name={co.name} src={logo} /><div><p className="text-lg font-bold">{co.name}</p><p className="text-xs text-white/80">{co.industry} · {co.hq}</p></div></div>
        <p className="mt-3 text-sm font-medium">{co.tagline}</p>
      </div>
      <div className="space-y-4 p-5 text-[13px] text-slate-700">
        <div><p className="mb-1 text-xs font-semibold text-slate-500">Why join us</p><p>{co.whyJoin || 'Not written yet.'}</p></div>
        <div><p className="mb-1 text-xs font-semibold text-slate-500">Perks</p><div className="flex flex-wrap gap-1.5">{co.perks.map(p => <span key={p} className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">{p}</span>)}{!co.perks.length && <span className="text-xs text-slate-500">None listed.</span>}</div></div>
        {role && <div className="rounded-lg bg-slate-50 p-3"><p className="text-xs text-slate-500">Open now</p><p className="font-semibold text-slate-900">{role.title}</p><p className="text-xs text-slate-500">{lpa(role.ctcMin)}–{role.ctcMax} LPA · Batch {role.bar.batch}</p></div>}
        <p className="text-[11px] text-slate-400">Careers site: {co.website}</p>
      </div>
    </div>
  )
}
