import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  LayoutDashboard, GraduationCap, Archive, Building2, Plug, Users, SlidersHorizontal, Sparkles, Search, Bell, Settings, ShieldCheck,
  Menu, X, CheckCircle2, Info, AlertTriangle, HelpCircle, LogOut, Briefcase, Undo2, Video, Clock, FastForward, RotateCcw, Zap, ChevronDown,
} from 'lucide-react'
import { useStore, go } from '../store'
import { cx, Avatar, Modal } from './ui'
import { me, collegeOf, roleOf, STAGE_META } from '../logic/engine'
import { openRoles } from '../logic/match'
import { fmtDT, relative } from '../logic/time'
import * as E from '../logic/engine'
import type { State } from '../logic/types'

type NavItem = { id: string; label: string; icon: React.ComponentType<{ className?: string }>; badge?: (s: State) => number; isNew?: boolean }
export const NAV: { group: string; items: NavItem[] }[] = [
  { group: 'Overview', items: [{ id: 'dashboard', label: 'Dashboard Overview', icon: LayoutDashboard }] },
  { group: 'Campus hiring', items: [
    { id: 'drives', label: 'Campus Drives & Approvals', icon: GraduationCap, badge: s => s.drives.filter(d => d.status !== 'closed' && d.status !== 'declined').length },
    { id: 'pool', label: 'AIVI Talent Pool', icon: Sparkles, isNew: true },
    { id: 'batches', label: 'Past Batches & Hires', icon: Archive },
    { id: 'roles', label: 'Roles & College Discovery', icon: Building2, badge: s => s.roles.filter(r => r.status === 'open').length },
  ] },
  { group: 'Integrations', items: [{ id: 'ats', label: 'ATS & Webhooks', icon: Plug }] },
  { group: 'Workspace', items: [
    { id: 'users', label: 'Users & Password', icon: Users },
    { id: 'org', label: 'Organization Profile', icon: SlidersHorizontal },
  ] },
]
const PANEL_NAV: { group: string; items: NavItem[] }[] = [{ group: 'Interviews', items: [{ id: 'my', label: 'My interviews', icon: Video }] }]

export const ROLE_LABEL: Record<string, string> = { lead_hr: 'Lead HR', co_recruiter: 'Co-recruiter', hiring_manager: 'Hiring manager', panelist: 'Panelist' }

/** Which sidebar item lights up for a route */
export function activeNav(page: string) {
  if (page === 'college' || page === 'drive') return 'drives'
  if (page === 'role') return 'roles'
  return page
}

const TOUR = [
  { t: 'Pick your job first', d: 'The job picker at the top decides what every page shows. Pick SDE-1 and every college, count and student list is about SDE-1.' },
  { t: 'Colleges, then students', d: 'Campus Drives lists your colleges with how many students fit the job. Click a college to see its students, best match first.' },
  { t: 'Tick and act', d: 'Tick students and use the bar at the bottom: shortlist, book interviews or send a test. Students below your bar are skipped for you.' },
  { t: 'Find more in the Talent Pool', d: 'AIVI Talent Pool shows verified students from every AIVI partner college who fit your job but have not applied yet.' },
]
const GLOSSARY: [string, string][] = [
  ['AES', 'AIVI Employability Score, 0 to 100, from verified tests and projects.'],
  ['Match score', 'How well a student fits the picked job, 0 to 100, with the reason shown.'],
  ['TPO', 'Training and Placement Officer, the college contact who approves a drive.'],
  ['Bar', 'Your minimum for a job: CGPA, backlogs, branches, batch and AES.'],
  ['Zero-PII', 'Student name, phone and email stay hidden until you shortlist.'],
]

function JobPicker() {
  const { s, update } = useStore()
  const roles = openRoles(s)
  return (
    <label className="flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white pl-3 pr-1 text-sm shadow-sm">
      <Briefcase className="h-4 w-4 shrink-0 text-blue-600" />
      <span className="hidden text-xs font-medium text-slate-500 md:inline">Hiring for</span>
      <select aria-label="Job picker" value={s.activeRoleId} onChange={e => update(x => E.setActiveRole(x, e.target.value))}
        className="h-8 max-w-[15rem] truncate rounded-lg bg-transparent pr-1 text-[13px] font-semibold text-slate-900 outline-none">
        {roles.map(r => <option key={r.id} value={r.id}>{r.title}</option>)}
        <option value="all">All jobs</option>
      </select>
    </label>
  )
}

export function Layout({ page, children }: { page: string; children: ReactNode }) {
  const { s, update, reset, toasts, undo } = useStore()
  const [navOpen, setNavOpen] = useState(false)
  const [bell, setBell] = useState(false)
  const [search, setSearch] = useState(false)
  const [help, setHelp] = useState(false)
  const [userMenu, setUserMenu] = useState(false)
  const [clock, setClock] = useState(false)
  const [tour, setTour] = useState<number | null>(() => { try { return localStorage.getItem('campusos-tour-seen') ? null : 0 } catch { return null } })
  const user = me(s)
  const panelist = user.role === 'panelist'
  const unread = s.notifications.filter(n => !n.read).length
  const active = panelist ? 'my' : activeNav(page)
  const nav = panelist ? PANEL_NAV : NAV
  const closeTour = () => { setTour(null); try { localStorage.setItem('campusos-tour-seen', '1') } catch { /* ignore */ } }

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setSearch(true) }
      if (e.key === 'Escape') { setTour(t => { if (t !== null) { try { localStorage.setItem('campusos-tour-seen', '1') } catch { /* */ } } return null }) }
    }
    window.addEventListener('keydown', h); document.addEventListener('keydown', h)
    return () => { window.removeEventListener('keydown', h); document.removeEventListener('keydown', h) }
  }, [])
  useEffect(() => { setNavOpen(false) }, [page])

  const side = (
    <nav className="flex h-full flex-col">
      <div className="flex flex-col items-center gap-2 px-4 pb-3 pt-5">
        <div className="flex items-center gap-1.5"><span className="grid h-7 w-7 place-items-center rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 text-[11px] font-bold text-white">C</span><span className="text-[13px] font-bold tracking-tight text-slate-900">Campus<span className="text-blue-600">OS</span></span></div>
        <span className="rounded-full bg-violet-100 px-2.5 py-0.5 text-[11px] font-semibold text-violet-700">Corporate OS</span>
      </div>
      <div className="mx-3 mb-4 flex items-center gap-3 rounded-2xl bg-blue-50 p-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white text-blue-600"><Building2 className="h-4 w-4" /></span>
        <div className="min-w-0 leading-tight"><p className="truncate text-[13px] font-semibold text-blue-700">{s.company.name}</p><p className="truncate text-[11px] text-slate-500">{panelist ? 'Interview panelist' : `${ROLE_LABEL[user.role]} workspace`}</p></div>
      </div>
      <div className="flex-1 space-y-4 overflow-y-auto px-3 pb-4">
        {nav.map(g => (
          <div key={g.group}>
            <p className="px-2.5 pb-1.5 text-[11px] font-semibold text-blue-600">{g.group}</p>
            {g.items.map(it => {
              const n = it.badge?.(s) ?? 0
              return (
                <a key={it.id} href={`#${it.id}`} className={cx('mb-0.5 flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13px] font-medium transition', active === it.id ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900')}>
                  <it.icon className="h-4 w-4 shrink-0" /><span className="flex-1 truncate">{it.label}</span>
                  {it.isNew && <span className="rounded-full bg-violet-100 px-1.5 text-[10px] font-bold text-violet-700">New</span>}
                  {n > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-blue-100 px-1 text-[10px] font-bold text-blue-700">{n}</span>}
                </a>
              )
            })}
          </div>
        ))}
      </div>
      <div className="relative border-t border-slate-200 p-3">
        <div className="flex items-center gap-2.5 rounded-2xl border border-slate-200 p-2.5">
          <button onClick={() => setUserMenu(v => !v)} className="flex min-w-0 flex-1 items-center gap-2.5 text-left" aria-label="Switch user">
            <Avatar name={user.name} size="sm" />
            <span className="min-w-0 flex-1 leading-tight"><span className="block truncate text-[13px] font-semibold text-slate-800">{user.name}</span><span className="block truncate text-[11px] text-slate-500">{ROLE_LABEL[user.role]}</span></span>
            <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
          </button>
          <button aria-label="Sign out" onClick={() => update(x => ({ ...x }), 'Signed out of the demo (data kept)')} className="grid h-8 w-8 place-items-center rounded-full border border-slate-200 text-slate-500 hover:bg-slate-50"><LogOut className="h-3.5 w-3.5" /></button>
        </div>
        {userMenu && (
          <Pop onClose={() => setUserMenu(false)} pos="bottom-20 left-3" className="w-60 p-2">
            <p className="px-2 pb-1 text-[11px] font-semibold text-slate-400">View the demo as</p>
            {s.members.filter(m => m.status === 'active').map(m => (
              <button key={m.id} onClick={() => { update(x => ({ ...x, me: m.id })); setUserMenu(false); go(m.role === 'panelist' ? 'my' : 'dashboard') }} className={cx('flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[13px] hover:bg-slate-50', m.id === s.me && 'bg-blue-50 text-blue-700')}>
                <Avatar name={m.name} size="sm" /><span className="min-w-0 flex-1 truncate">{m.name}</span><span className="text-[10px] text-slate-400">{ROLE_LABEL[m.role]}</span>
              </button>
            ))}
          </Pop>
        )}
      </div>
    </nav>
  )

  return (
    <div className="flex h-screen overflow-hidden bg-[#F6F8FC] font-sans text-slate-800">
      <aside className="hidden w-[248px] shrink-0 border-r border-slate-200 bg-white lg:block">{side}</aside>
      {navOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/30" onClick={() => setNavOpen(false)} />
          <aside className="relative h-full w-72 bg-white shadow-xl">{side}<button aria-label="Close menu" onClick={() => setNavOpen(false)} className="absolute right-3 top-5 rounded-lg p-1 text-slate-500 hover:bg-slate-100"><X className="h-5 w-5" /></button></aside>
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <main id="main" className="flex-1 overflow-y-auto">
          <header className="flex flex-wrap items-center gap-3 px-4 pt-5 sm:px-8">
            <button aria-label="Open menu" onClick={() => setNavOpen(true)} className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden"><Menu className="h-5 w-5" /></button>
            {!panelist && <JobPicker />}
            <button onClick={() => setSearch(true)} className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-left text-sm text-slate-400 shadow-sm hover:border-slate-300 sm:max-w-sm">
              <Search className="h-4 w-4 shrink-0" /><span className="truncate">Search candidates, drives or roles</span><kbd className="ml-auto hidden rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-500 sm:inline">⌘K</kbd>
            </button>
            <div className="ml-auto flex items-center gap-2">
              <span className="hidden items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-[11px] font-semibold text-emerald-700 xl:inline-flex"><ShieldCheck className="h-3.5 w-3.5" />DPDP Act 2023 · Zero-PII Pre-Shortlist</span>
              <div className="relative">
                <button onClick={() => setClock(v => !v)} className="flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-600 shadow-sm hover:bg-slate-50" title="Demo clock">
                  <Clock className="h-4 w-4 text-blue-600" /><span className="hidden 2xl:inline">{fmtDT(s.now).replace(' IST', '')}</span>
                </button>
                {clock && (
                  <Pop onClose={() => setClock(false)} className="w-80">
                    <p className="text-sm font-semibold text-slate-900">Demo clock</p>
                    <p className="mt-1 text-xs text-slate-500">Move time forward to watch the automatic rules run.</p>
                    <div className="mt-3 grid grid-cols-3 gap-2">
                      {[[1, '+1 hour'], [24, '+1 day'], [72, '+3 days']].map(([h, l]) => (
                        <button key={h} onClick={() => update(x => E.advanceClock(x, h as number), `Clock moved ${l}. Rules ran`)} className="flex items-center justify-center gap-1 rounded-lg bg-blue-50 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100"><FastForward className="h-3.5 w-3.5" />{l}</button>
                      ))}
                    </div>
                    <button onClick={() => update(E.runAutomations, 'Automatic rules ran')} className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg bg-slate-900 py-2 text-xs font-semibold text-white hover:bg-slate-800"><Zap className="h-3.5 w-3.5" />Run rules now</button>
                    <button onClick={() => { reset(); setClock(false) }} className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold text-slate-500 hover:bg-slate-100"><RotateCcw className="h-3.5 w-3.5" />Reset demo data</button>
                  </Pop>
                )}
              </div>
              <div className="relative flex h-10 items-center rounded-xl border border-slate-200 bg-white shadow-sm">
                <button aria-label="Notifications" onClick={() => setBell(v => !v)} className="relative grid h-10 w-10 place-items-center text-slate-600 hover:text-slate-900">
                  <Bell className="h-4 w-4" />{unread > 0 && <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-red-500" />}
                </button>
                <button aria-label="Help" onClick={() => setHelp(true)} className="grid h-10 w-9 place-items-center text-slate-600 hover:text-slate-900"><HelpCircle className="h-4 w-4" /></button>
                {!panelist && <a href="#org" aria-label="Settings" className="grid h-10 w-10 place-items-center text-slate-600 hover:text-slate-900"><Settings className="h-4 w-4" /></a>}
                {bell && (
                  <Pop onClose={() => setBell(false)} className="w-[22rem] p-0">
                    <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3"><p className="text-sm font-semibold">Notifications</p><button className="text-xs font-semibold text-blue-600" onClick={() => update(x => ({ ...x, notifications: x.notifications.map(n => ({ ...n, read: true })) }))}>Mark all read</button></div>
                    <div className="max-h-96 overflow-y-auto">
                      {s.notifications.slice(0, 20).map(n => (
                        <button key={n.id} onClick={() => { update(x => ({ ...x, notifications: x.notifications.map(m => m.id === n.id ? { ...m, read: true } : m) })); go(linkFor(n.link)); setBell(false) }} className={cx('flex w-full gap-3 border-b border-slate-50 px-4 py-3 text-left hover:bg-slate-50', !n.read && 'bg-blue-50/40')}>
                          <span className={cx('mt-1.5 h-2 w-2 shrink-0 rounded-full', n.read ? 'bg-slate-200' : 'bg-blue-600')} />
                          <span className="min-w-0"><span className="block text-[13px] text-slate-700">{n.text}</span><span className="text-[11px] text-slate-400">{relative(n.at, s.now)}</span></span>
                        </button>
                      ))}
                    </div>
                  </Pop>
                )}
              </div>
            </div>
          </header>
          <div className="mx-auto max-w-[1400px] px-4 py-6 sm:px-8">{children}</div>
          <footer className="mx-4 flex flex-wrap justify-between gap-2 border-t border-slate-200 py-5 text-[11px] text-slate-400 sm:mx-8">
            <span>AIVI Campus OS · Corporate Hiring Partner Infrastructure · Google Cloud Mumbai (asia-south1)</span>
            <span>Workday Standard ATS Export · © 2026 AIVI Intelligence Private Limited · Demo data only</span>
          </footer>
        </main>
      </div>
      {search && <SearchPalette onClose={() => setSearch(false)} />}
      <Modal open={help} onClose={() => setHelp(false)} title="How this portal works" sub="Four steps, then a few words you will see often">
        <ol className="space-y-2">{TOUR.map((t, i) => <li key={i} className="flex gap-3 text-sm"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-blue-50 text-xs font-bold text-blue-700">{i + 1}</span><span><b className="text-slate-900">{t.t}.</b> <span className="text-slate-600">{t.d}</span></span></li>)}</ol>
        <dl className="mt-4 space-y-1.5 border-t border-slate-100 pt-3">{GLOSSARY.map(([k, v]) => <div key={k} className="text-[13px]"><dt className="inline font-semibold text-slate-800">{k}: </dt><dd className="inline text-slate-600">{v}</dd></div>)}</dl>
        <button onClick={() => { setHelp(false); setTour(0) }} className="mt-4 rounded-lg bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100">Replay the tour</button>
      </Modal>
      {tour !== null && !panelist && (
        <div className="fixed bottom-6 left-1/2 z-50 w-[26rem] max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-2xl border border-blue-200 bg-white p-4 shadow-2xl" role="dialog" aria-label="Tour">
          <p className="text-[11px] font-semibold text-blue-600">Tip {tour + 1} of {TOUR.length}</p>
          <p className="mt-1 text-sm font-semibold text-slate-900">{TOUR[tour].t}</p>
          <p className="mt-1 text-[13px] text-slate-600">{TOUR[tour].d}</p>
          <div className="mt-3 flex justify-between">
            <button onClick={closeTour} className="text-xs font-semibold text-slate-500 hover:text-slate-700">Skip tour</button>
            <button onClick={() => tour + 1 < TOUR.length ? setTour(tour + 1) : closeTour()} className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700">{tour + 1 < TOUR.length ? 'Next' : 'Got it'}</button>
          </div>
        </div>
      )}
      <div className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-[22rem] max-w-[calc(100vw-2rem)] flex-col gap-2">
        {toasts.map(t => (
          <div key={t.id} className="pointer-events-auto flex items-start gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-3 text-[13px] text-slate-700 shadow-lg">
            {t.tone === 'ok' ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /> : t.tone === 'warn' ? <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" /> : <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />}
            <span className="flex-1">{t.text}</span>
            {t.undo && <button onClick={undo} className="flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"><Undo2 className="h-3.5 w-3.5" />Undo</button>}
          </div>
        ))}
      </div>
    </div>
  )
}

/** Old 2.0 notification links point at pages that moved; send them to the 3.0 home of that work. */
export function linkFor(link?: string) {
  if (!link) return 'dashboard'
  if (link.startsWith('workbench-')) return 'drive-' + link.slice('workbench-'.length)
  const map: Record<string, string> = { offers: 'batches', prejoin: 'batches', interviews: 'drives', workbench: 'drives', discovery: 'roles', plan: 'roles', automations: 'ats', integrations: 'ats', team: 'users', history: 'batches', analytics: 'batches', assessments: 'ats', funnel: 'dashboard' }
  return map[link] ?? link
}

function Pop({ children, onClose, className, pos = 'right-0 top-11' }: { children: ReactNode; onClose: () => void; className?: string; pos?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) onClose() }
    const t = setTimeout(() => window.addEventListener('mousedown', h), 0)
    return () => { clearTimeout(t); window.removeEventListener('mousedown', h) }
  }, [onClose])
  return <div ref={ref} className={cx('absolute z-50 rounded-xl', pos, ' border border-slate-200 bg-white p-4 shadow-xl', className)}>{children}</div>
}

function SearchPalette({ onClose }: { onClose: () => void }) {
  const { s } = useStore()
  const [q, setQ] = useState('')
  const res = useMemo(() => {
    const t = q.trim().toLowerCase()
    if (!t) return []
    const out: { label: string; sub: string; href: string }[] = []
    for (const c of s.candidates) if (c.name.toLowerCase().includes(t) || c.roll.includes(t)) out.push({ label: c.name, sub: `${collegeOf(s, c.collegeId).short} · ${roleOf(s, c).title} · ${STAGE_META[c.stage].label}`, href: `college-${c.collegeId}` })
    for (const c of s.colleges) if (c.name.toLowerCase().includes(t) || c.short.toLowerCase().includes(t)) out.push({ label: c.name, sub: `${c.city} · ${c.partner ? `${c.verifiedProfiles} verified profiles` : 'Outside AIVI network'}`, href: `college-${c.id}` })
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
