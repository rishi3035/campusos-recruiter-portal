import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  LayoutDashboard, GitBranch, Target, Briefcase, Compass, School, Users, ClipboardCheck, Video, FileSignature, Rocket, BarChart3,
  Zap, Plug, UserCog, Building2, History, Search, Bell, Settings, ShieldCheck, Menu, X, Clock, FastForward, RotateCcw, CheckCircle2, Info, AlertTriangle,
} from 'lucide-react'
import { useStore, go } from '../store'
import { cx, Avatar } from './ui'
import { me, collegeOf, roleOf, STAGE_META } from '../logic/engine'
import { fmtDT, relative } from '../logic/time'
import * as E from '../logic/engine'

export const NAV: { group: string; items: { id: string; label: string; icon: React.ComponentType<{ className?: string }>; badge?: (s: ReturnType<typeof useStore>['s']) => number }[] }[] = [
  { group: 'Overview', items: [
    { id: 'dashboard', label: 'Command centre', icon: LayoutDashboard },
    { id: 'funnel', label: 'Funnel map', icon: GitBranch },
  ] },
  { group: 'Plan & attract', items: [
    { id: 'plan', label: 'Hiring plan', icon: Target, badge: s => s.requisitions.filter(r => r.status === 'approved').length },
    { id: 'roles', label: 'Roles & careers', icon: Briefcase },
    { id: 'discovery', label: 'College discovery', icon: Compass },
    { id: 'drives', label: 'Campus drives', icon: School, badge: s => s.drives.filter(d => d.status === 'pending_tpo').length },
  ] },
  { group: 'Select', items: [
    { id: 'workbench', label: 'Candidate workbench', icon: Users },
    { id: 'assessments', label: 'Assessments', icon: ClipboardCheck },
    { id: 'interviews', label: 'Interviews', icon: Video, badge: s => s.candidates.filter(c => c.stage === 'interviewing' && E.missingScorers(s, c).length).length },
    { id: 'offers', label: 'Offers', icon: FileSignature, badge: s => s.candidates.filter(c => c.stage === 'offer_ready').length },
  ] },
  { group: 'Hire & learn', items: [
    { id: 'prejoin', label: 'Pre-joining', icon: Rocket },
    { id: 'analytics', label: 'Analytics & quality', icon: BarChart3 },
    { id: 'history', label: 'Past batches', icon: History },
  ] },
  { group: 'Automate & connect', items: [
    { id: 'automations', label: 'Automation rules', icon: Zap },
    { id: 'integrations', label: 'Integrations', icon: Plug },
  ] },
  { group: 'Workspace', items: [
    { id: 'team', label: 'Team & access', icon: UserCog },
    { id: 'org', label: 'Organization profile', icon: Building2 },
  ] },
]

export function Layout({ page, children }: { page: string; children: ReactNode }) {
  const { s, update, reset, toasts } = useStore()
  const [navOpen, setNavOpen] = useState(false)
  const [bell, setBell] = useState(false)
  const [search, setSearch] = useState(false)
  const [clock, setClock] = useState(false)
  const user = me(s)
  const unread = s.notifications.filter(n => !n.read).length
  const active = page === 'drive' ? 'drives' : page === 'role' ? 'roles' : page

  useEffect(() => {
    const h = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setSearch(true) } }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [])
  useEffect(() => { setNavOpen(false) }, [page])

  const side = (
    <nav className="flex h-full flex-col">
      <div className="flex items-center gap-2.5 px-5 py-5">
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-blue-600 text-sm font-bold text-white shadow-sm">A</span>
        <div className="leading-tight"><p className="text-sm font-bold text-slate-900">Corporate OS</p><p className="text-[11px] text-slate-500">AIVI Campus OS · 2.0</p></div>
      </div>
      <div className="mx-3 mb-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Hiring partner</p>
        <p className="mt-0.5 text-[13px] font-semibold text-slate-800">{s.company.name}</p>
        <p className="text-[11px] text-slate-500">{s.company.hrms} connected · Batch 2026</p>
      </div>
      <div className="flex-1 space-y-4 overflow-y-auto px-3 pb-4">
        {NAV.map(g => (
          <div key={g.group}>
            <p className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">{g.group}</p>
            {g.items.map(it => {
              const n = it.badge?.(s) ?? 0
              return (
                <a key={it.id} href={`#${it.id}`} className={cx('flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition', active === it.id ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900')}>
                  <it.icon className="h-4 w-4 shrink-0" /><span className="flex-1 truncate">{it.label}</span>
                  {n > 0 && <span className={cx('rounded-full px-1.5 text-[10px] font-bold', active === it.id ? 'bg-blue-600 text-white' : 'bg-blue-100 text-blue-700')}>{n}</span>}
                </a>
              )
            })}
          </div>
        ))}
      </div>
      <div className="flex items-center gap-2.5 border-t border-slate-200 px-4 py-3">
        <Avatar name={user.name} size="sm" />
        <div className="min-w-0 flex-1 leading-tight"><p className="truncate text-[13px] font-semibold text-slate-800">{user.name}</p><p className="truncate text-[11px] text-slate-500">{user.title} · Lead HR</p></div>
      </div>
    </nav>
  )

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50 text-slate-800">
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white lg:block">{side}</aside>
      {navOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/30" onClick={() => setNavOpen(false)} />
          <aside className="relative h-full w-72 bg-white shadow-xl">{side}<button aria-label="Close menu" onClick={() => setNavOpen(false)} className="absolute right-3 top-5 rounded-lg p-1 text-slate-500 hover:bg-slate-100"><X className="h-5 w-5" /></button></aside>
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 shrink-0 items-center gap-3 border-b border-slate-200 bg-white px-4 sm:px-6">
          <button aria-label="Open menu" onClick={() => setNavOpen(true)} className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden"><Menu className="h-5 w-5" /></button>
          <button onClick={() => setSearch(true)} className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 text-left text-sm text-slate-400 hover:border-slate-300 sm:max-w-md">
            <Search className="h-4 w-4 shrink-0" /><span className="truncate">Search students, colleges, roles</span><kbd className="ml-auto hidden rounded border border-slate-200 bg-white px-1.5 text-[10px] text-slate-500 sm:inline">⌘K</kbd>
          </button>
          <span className="hidden items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200 xl:inline-flex"><ShieldCheck className="h-3.5 w-3.5" />DPDP Act 2023 · Zero-PII Pre-Shortlist</span>
          <div className="relative ml-auto">
            <button onClick={() => setClock(v => !v)} className="flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50" title="Demo clock">
              <Clock className="h-4 w-4 text-blue-600" /><span className="hidden sm:inline">{fmtDT(s.now).replace(' IST', '')}</span>
            </button>
            {clock && (
              <Pop onClose={() => setClock(false)} className="w-80">
                <p className="text-sm font-semibold text-slate-900">Demo clock</p>
                <p className="mt-1 text-xs text-slate-500">Move time forward to watch rules fire: reminders, offer expiry, HRMS employee IDs, BGV and auto-reject notes.</p>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {[[1, '+1 hour'], [24, '+1 day'], [72, '+3 days']].map(([h, l]) => (
                    <button key={h} onClick={() => update(x => E.advanceClock(x, h as number), `Clock moved ${l}. Rules ran`)} className="flex items-center justify-center gap-1 rounded-lg bg-blue-50 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100"><FastForward className="h-3.5 w-3.5" />{l}</button>
                  ))}
                </div>
                <button onClick={() => update(E.runAutomations, 'Automation rules ran')} className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg bg-slate-900 py-2 text-xs font-semibold text-white hover:bg-slate-800"><Zap className="h-3.5 w-3.5" />Run rules now</button>
                <button onClick={() => { reset(); setClock(false) }} className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold text-slate-500 hover:bg-slate-100"><RotateCcw className="h-3.5 w-3.5" />Reset demo data</button>
              </Pop>
            )}
          </div>
          <div className="relative">
            <button aria-label="Notifications" onClick={() => setBell(v => !v)} className="relative rounded-lg p-2 text-slate-600 hover:bg-slate-100">
              <Bell className="h-5 w-5" />{unread > 0 && <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-red-500 px-1 text-[9px] font-bold text-white">{unread}</span>}
            </button>
            {bell && (
              <Pop onClose={() => setBell(false)} className="w-[22rem] p-0">
                <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3"><p className="text-sm font-semibold">Notifications</p><button className="text-xs font-semibold text-blue-600" onClick={() => update(x => ({ ...x, notifications: x.notifications.map(n => ({ ...n, read: true })) }))}>Mark all read</button></div>
                <div className="max-h-96 overflow-y-auto">
                  {s.notifications.slice(0, 20).map(n => (
                    <button key={n.id} onClick={() => { update(x => ({ ...x, notifications: x.notifications.map(m => m.id === n.id ? { ...m, read: true } : m) })); if (n.link) go(n.link); setBell(false) }} className={cx('flex w-full gap-3 border-b border-slate-50 px-4 py-3 text-left hover:bg-slate-50', !n.read && 'bg-blue-50/40')}>
                      <span className={cx('mt-1.5 h-2 w-2 shrink-0 rounded-full', n.read ? 'bg-slate-200' : 'bg-blue-600')} />
                      <span className="min-w-0"><span className="block text-[13px] text-slate-700">{n.text}</span><span className="text-[11px] text-slate-400">{relative(n.at, s.now)}</span></span>
                    </button>
                  ))}
                </div>
              </Pop>
            )}
          </div>
          <a href="#org" aria-label="Settings" className="hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100 sm:block"><Settings className="h-5 w-5" /></a>
        </header>
        <main id="main" className="flex-1 overflow-y-auto">
          <div className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8">{children}</div>
          <footer className="border-t border-slate-200 bg-white px-6 py-4 text-center text-[11px] text-slate-400">
            AIVI Campus OS · Corporate Hiring Partner Infrastructure · Google Cloud Mumbai (asia-south1)<br />Workday Standard ATS Export · © 2026 AIVI Intelligence Private Limited · Demo data only
          </footer>
        </main>
      </div>
      {search && <SearchPalette onClose={() => setSearch(false)} />}
      <div className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-[22rem] max-w-[calc(100vw-2rem)] flex-col gap-2">
        {toasts.map(t => (
          <div key={t.id} className="pointer-events-auto flex items-start gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-3 text-[13px] text-slate-700 shadow-lg">
            {t.tone === 'ok' ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /> : t.tone === 'warn' ? <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" /> : <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />}
            <span>{t.text}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

function Pop({ children, onClose, className }: { children: ReactNode; onClose: () => void; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) onClose() }
    const t = setTimeout(() => window.addEventListener('mousedown', h), 0)
    return () => { clearTimeout(t); window.removeEventListener('mousedown', h) }
  }, [onClose])
  return <div ref={ref} className={cx('absolute right-0 top-11 z-50 rounded-xl border border-slate-200 bg-white p-4 shadow-xl', className)}>{children}</div>
}

function SearchPalette({ onClose }: { onClose: () => void }) {
  const { s } = useStore()
  const [q, setQ] = useState('')
  const res = useMemo(() => {
    const t = q.trim().toLowerCase()
    if (!t) return []
    const out: { label: string; sub: string; href: string }[] = []
    for (const c of s.candidates) if (c.name.toLowerCase().includes(t) || c.roll.includes(t)) out.push({ label: c.name, sub: `${collegeOf(s, c.collegeId).short} · ${roleOf(s, c).title} · ${STAGE_META[c.stage].label}`, href: `workbench-${c.driveId}` })
    for (const c of s.colleges) if (c.name.toLowerCase().includes(t) || c.short.toLowerCase().includes(t)) out.push({ label: c.name, sub: `${c.city} · ${c.partner ? `${c.verifiedProfiles} verified profiles` : 'Outside AIVI network'}`, href: 'discovery' })
    for (const r of s.roles) if (r.title.toLowerCase().includes(t) || r.reqId.toLowerCase().includes(t)) out.push({ label: r.title, sub: `${r.reqId} · ${r.status}`, href: `role-${r.id}` })
    for (const g of NAV) for (const it of g.items) if (it.label.toLowerCase().includes(t)) out.push({ label: it.label, sub: 'Page', href: it.id })
    return out.slice(0, 12)
  }, [q, s])
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-[12vh]">
      <div className="absolute inset-0 bg-slate-900/40" onClick={onClose} />
      <div className="relative w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center gap-2 border-b border-slate-200 px-4"><Search className="h-4 w-4 text-slate-400" /><input autoFocus value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => { if (e.key === 'Escape') onClose(); if (e.key === 'Enter' && res[0]) { go(res[0].href); onClose() } }} placeholder="Search students, colleges, roles, pages" className="h-12 flex-1 bg-transparent text-sm outline-none" /></div>
        <div className="max-h-80 overflow-y-auto p-2">
          {!q && <p className="px-3 py-6 text-center text-xs text-slate-400">Try “Priya”, “MNNIT” or “REQ-2026”</p>}
          {q && !res.length && <p className="px-3 py-6 text-center text-xs text-slate-400">No match for “{q}”</p>}
          {res.map((r, i) => <button key={i} onClick={() => { go(r.href); onClose() }} className="flex w-full flex-col rounded-lg px-3 py-2 text-left hover:bg-slate-50"><span className="text-sm font-medium text-slate-800">{r.label}</span><span className="text-xs text-slate-500">{r.sub}</span></button>)}
        </div>
      </div>
    </div>
  )
}
