import { useEffect, type ReactNode } from 'react'
import { X } from 'lucide-react'
import type { Tone } from '../logic/engine'

export const cx = (...a: (string | false | null | undefined)[]) => a.filter(Boolean).join(' ')

const PILL: Record<Tone, string> = {
  slate: 'bg-slate-100 text-slate-600 ring-slate-200',
  sky: 'bg-sky-50 text-sky-700 ring-sky-200',
  indigo: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  violet: 'bg-violet-50 text-violet-700 ring-violet-200',
  blue: 'bg-blue-50 text-blue-700 ring-blue-200',
  amber: 'bg-amber-50 text-amber-700 ring-amber-200',
  orange: 'bg-orange-50 text-orange-700 ring-orange-200',
  teal: 'bg-teal-50 text-teal-700 ring-teal-200',
  green: 'bg-green-50 text-green-700 ring-green-200',
  emerald: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  red: 'bg-red-50 text-red-700 ring-red-200',
}
export function Pill({ tone = 'slate', children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return <span className={cx('inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset', PILL[tone], className)}>{children}</span>
}

const CHIP: Record<string, string> = {
  blue: 'bg-blue-50 text-blue-600', emerald: 'bg-emerald-50 text-emerald-600', amber: 'bg-amber-50 text-amber-600', violet: 'bg-violet-50 text-violet-600',
  rose: 'bg-rose-50 text-rose-600', sky: 'bg-sky-50 text-sky-600', teal: 'bg-teal-50 text-teal-600', slate: 'bg-slate-100 text-slate-600', indigo: 'bg-indigo-50 text-indigo-600', orange: 'bg-orange-50 text-orange-600',
}
export function IconChip({ icon: I, tone = 'blue', size = 'md' }: { icon: React.ComponentType<{ className?: string }>; tone?: string; size?: 'sm' | 'md' }) {
  return <span className={cx('inline-grid shrink-0 place-items-center rounded-lg', size === 'sm' ? 'h-7 w-7' : 'h-9 w-9', CHIP[tone] ?? CHIP.blue)}><I className={size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4'} /></span>
}

export function Card({ children, className, pad = true }: { children: ReactNode; className?: string; pad?: boolean }) {
  return <div className={cx('rounded-2xl border border-slate-200 bg-white', pad && 'p-5', className)}>{children}</div>
}
export function CardHead({ title, sub, right, icon, tone }: { title: ReactNode; sub?: ReactNode; right?: ReactNode; icon?: React.ComponentType<{ className?: string }>; tone?: string }) {
  return (
    <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
      <div className="flex min-w-0 items-start gap-3">
        {icon && <IconChip icon={icon} tone={tone} />}
        <div className="min-w-0">
          <h3 className="text-[15px] font-semibold text-slate-900">{title}</h3>
          {sub && <p className="mt-0.5 text-xs text-slate-500">{sub}</p>}
        </div>
      </div>
      {right}
    </div>
  )
}

type BtnVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'success' | 'dark'
const BTN: Record<BtnVariant, string> = {
  primary: 'bg-blue-600 text-white hover:bg-blue-700 shadow-sm',
  secondary: 'bg-white text-slate-700 ring-1 ring-inset ring-slate-200 hover:bg-slate-50',
  ghost: 'text-slate-600 hover:bg-slate-100',
  danger: 'bg-white text-red-600 ring-1 ring-inset ring-red-200 hover:bg-red-50',
  success: 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm',
  dark: 'bg-slate-900 text-white hover:bg-slate-800 shadow-sm',
}
export function Button({ variant = 'primary', size = 'md', icon: I, children, className, ...p }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; size?: 'sm' | 'md'; icon?: React.ComponentType<{ className?: string }> }) {
  return (
    <button {...p} className={cx('inline-flex items-center justify-center gap-1.5 rounded-lg font-semibold transition disabled:cursor-not-allowed disabled:opacity-50', size === 'sm' ? 'h-8 px-2.5 text-xs' : 'h-9 px-3.5 text-[13px]', BTN[variant], className)}>
      {I && <I className={size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4'} />}{children}
    </button>
  )
}

export function Kpi({ label, value, sub, icon, tone = 'blue', onClick }: { label: string; value: ReactNode; sub?: ReactNode; icon: React.ComponentType<{ className?: string }>; tone?: string; onClick?: () => void }) {
  return (
    <Card className={cx('flex items-start justify-between gap-3', onClick && 'cursor-pointer transition hover:border-blue-300 hover:shadow')}>
      <div onClick={onClick} className="min-w-0 flex-1">
        <p className="text-xs font-medium text-slate-500">{label}</p>
        <p className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900">{value}</p>
        {sub && <p className="mt-1 text-xs text-slate-500">{sub}</p>}
      </div>
      <span className={cx('grid h-9 w-9 shrink-0 place-items-center rounded-full', CHIP[tone] ?? CHIP.blue)}>{(() => { const I = icon; return <I className="h-4 w-4" /> })()}</span>
    </Card>
  )
}

const AV = ['bg-blue-100 text-blue-700', 'bg-emerald-100 text-emerald-700', 'bg-violet-100 text-violet-700', 'bg-amber-100 text-amber-700', 'bg-rose-100 text-rose-700', 'bg-sky-100 text-sky-700', 'bg-teal-100 text-teal-700', 'bg-indigo-100 text-indigo-700']
export function Avatar({ name, size = 'md', masked }: { name: string; size?: 'sm' | 'md' | 'lg'; masked?: boolean }) {
  const ini = masked ? '••' : name.split(/\s+/).map(x => x[0]).slice(0, 2).join('').toUpperCase()
  const h = [...name].reduce((a, ch) => a + ch.charCodeAt(0), 0)
  return <span className={cx('inline-grid shrink-0 place-items-center rounded-full font-semibold', masked ? 'bg-slate-200 text-slate-500' : AV[h % AV.length], size === 'sm' ? 'h-7 w-7 text-[10px]' : size === 'lg' ? 'h-12 w-12 text-base' : 'h-9 w-9 text-xs')}>{ini}</span>
}

export function Drawer({ open, onClose, title, sub, children, width = 'max-w-2xl', footer }: { open: boolean; onClose: () => void; title: ReactNode; sub?: ReactNode; children: ReactNode; width?: string; footer?: ReactNode }) {
  useEsc(open, onClose)
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-slate-900/30 backdrop-blur-[1px]" onClick={onClose} />
      <aside role="dialog" aria-modal className={cx('relative flex h-full w-full flex-col bg-white shadow-2xl', width)}>
        <header className="flex items-start justify-between gap-3 border-b border-slate-200 px-6 py-4">
          <div className="min-w-0">{typeof title === 'string' ? <h2 className="text-lg font-semibold text-slate-900">{title}</h2> : title}{sub && <div className="mt-0.5 text-xs text-slate-500">{sub}</div>}</div>
          <button aria-label="Close" onClick={onClose} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"><X className="h-5 w-5" /></button>
        </header>
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
        {footer && <footer className="border-t border-slate-200 bg-slate-50 px-6 py-3">{footer}</footer>}
      </aside>
    </div>
  )
}

export function Modal({ open, onClose, title, sub, children, footer, width = 'max-w-lg' }: { open: boolean; onClose: () => void; title: string; sub?: ReactNode; children: ReactNode; footer?: ReactNode; width?: string }) {
  useEsc(open, onClose)
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-4">
      <div className="absolute inset-0 bg-slate-900/40" onClick={onClose} />
      <div role="dialog" aria-modal className={cx('relative max-h-[90vh] w-full overflow-hidden rounded-2xl bg-white shadow-2xl', width)}>
        <header className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div><h2 className="text-base font-semibold text-slate-900">{title}</h2>{sub && <p className="mt-0.5 text-xs text-slate-500">{sub}</p>}</div>
          <button aria-label="Close" onClick={onClose} className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"><X className="h-5 w-5" /></button>
        </header>
        <div className="max-h-[65vh] overflow-y-auto px-5 py-4">{children}</div>
        {footer && <footer className="flex flex-wrap justify-end gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3">{footer}</footer>}
      </div>
    </div>
  )
}

function useEsc(open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) return
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [open, onClose])
}

export function PageHead({ eyebrow, title, sub, right }: { eyebrow?: string; title: string; sub?: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {eyebrow && <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-blue-600">{eyebrow}</p>}
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
        {sub && <p className="mt-1 max-w-3xl text-sm text-slate-500">{sub}</p>}
      </div>
      {right && <div className="flex flex-wrap items-center gap-2">{right}</div>}
    </div>
  )
}

export function Bar({ value, max = 100, tone = 'bg-blue-600', h = 'h-1.5' }: { value: number; max?: number; tone?: string; h?: string }) {
  return <div className={cx('w-full overflow-hidden rounded-full bg-slate-100', h)}><div className={cx('h-full rounded-full', tone)} style={{ width: `${Math.max(0, Math.min(100, (value / max) * 100))}%` }} /></div>
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return <label className="block"><span className="mb-1 block text-xs font-medium text-slate-600">{label}</span>{children}{hint && <span className="mt-1 block text-[11px] text-slate-400">{hint}</span>}</label>
}
export const inputCls = 'h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100'

export function Empty({ icon: I, title, sub }: { icon: React.ComponentType<{ className?: string }>; title: string; sub?: string }) {
  return <div className="grid place-items-center rounded-xl border border-dashed border-slate-200 px-6 py-10 text-center"><I className="mb-2 h-6 w-6 text-slate-300" /><p className="text-sm font-medium text-slate-700">{title}</p>{sub && <p className="mt-1 text-xs text-slate-500">{sub}</p>}</div>
}

export function Tabs<T extends string>({ value, onChange, tabs }: { value: T; onChange: (v: T) => void; tabs: { id: T; label: string; n?: number }[] }) {
  return (
    <div role="tablist" className="flex gap-1 overflow-x-auto border-b border-slate-200">
      {tabs.map(t => (
        <button key={t.id} role="tab" aria-selected={value === t.id} onClick={() => onChange(t.id)} className={cx('-mb-px whitespace-nowrap border-b-2 px-3 py-2 text-[13px] font-semibold transition', value === t.id ? 'border-blue-600 text-blue-700' : 'border-transparent text-slate-500 hover:text-slate-800')}>
          {t.label}{t.n !== undefined && <span className={cx('ml-1.5 rounded-full px-1.5 py-0.5 text-[10px]', value === t.id ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-500')}>{t.n}</span>}
        </button>
      ))}
    </div>
  )
}

export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <button role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} className={cx('relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition', on ? 'bg-blue-600' : 'bg-slate-300')}>
      <span className={cx('inline-block h-4 w-4 rounded-full bg-white shadow transition', on ? 'translate-x-4' : 'translate-x-0.5')} />
    </button>
  )
}

export function Stars({ value, onChange }: { value: number; onChange?: (v: number) => void }) {
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map(n => (
        <button key={n} type="button" disabled={!onChange} onClick={() => onChange?.(n)} className={cx('grid h-7 w-7 place-items-center rounded-md text-xs font-semibold ring-1 ring-inset', n <= value ? 'bg-blue-600 text-white ring-blue-600' : 'bg-white text-slate-500 ring-slate-200', onChange && 'hover:ring-blue-400')}>{n}</button>
      ))}
    </div>
  )
}

export const lpa = (n: number) => `₹${n.toFixed(n % 1 ? 1 : 0)} LPA`
export const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`

/** Marks an idea that is new in 3.0 and says where it came from (Superset, LinkedIn, HirePro...). */
export function SourceTag({ src, className }: { src: string; className?: string }) {
  return <span title={`New in 3.0. Idea from ${src}`} className={cx('inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-violet-50 px-2 py-0.5 text-[10px] font-semibold text-violet-700 ring-1 ring-inset ring-violet-200', className)}>New · {src}</span>
}

/** Staging-style dot chip next to a page title, e.g. "• 7 drives" or "• Verified Partner". */
export function DotChip({ children, tone = 'blue' }: { children: ReactNode; tone?: 'blue' | 'green' | 'amber' | 'violet' }) {
  const t = { blue: 'bg-blue-50 text-blue-700 before:bg-blue-500', green: 'bg-emerald-50 text-emerald-700 before:bg-emerald-500', amber: 'bg-amber-50 text-amber-700 before:bg-amber-500', violet: 'bg-violet-50 text-violet-700 before:bg-violet-500' }[tone]
  return <span className={cx("inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold before:h-1.5 before:w-1.5 before:rounded-full before:content-['']", t)}>{children}</span>
}
