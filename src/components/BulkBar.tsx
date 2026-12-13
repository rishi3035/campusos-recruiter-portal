import { X } from 'lucide-react'
import { Button, SourceTag, cx } from './ui'

export interface BulkAction {
  id: string
  label: string
  onClick: () => void
  icon?: React.ComponentType<{ className?: string }>
  /** When set, the button is grey and this sentence says why. */
  why?: string
  variant?: 'primary' | 'secondary' | 'danger'
}

/** Bar fixed at the bottom of the screen while students are ticked (2.7, idea from Superset). */
export function BulkBar({ n, actions, onClear, note }: { n: number; actions: BulkAction[]; onClear: () => void; note?: string }) {
  if (!n) return null
  return (
    <div data-bulkbar className="pointer-events-none fixed inset-x-0 bottom-4 z-40 flex justify-center px-4 lg:pl-[248px]">
      <div className="pointer-events-auto flex max-w-4xl flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-xl">
        <span className="mr-1 inline-flex items-center gap-2 text-[13px] font-semibold text-slate-900">
          <span className="grid h-6 min-w-6 place-items-center rounded-full bg-blue-600 px-1.5 text-[11px] text-white">{n}</span>{n} selected
        </span>
        <SourceTag src="Superset" className="hidden sm:inline-flex" />
        {actions.map(a => (
          <span key={a.id} title={a.why} className={cx(a.why && 'cursor-not-allowed')}>
            <Button size="sm" variant={a.variant ?? 'secondary'} icon={a.icon} disabled={!!a.why} onClick={a.onClick}>{a.label}</Button>
          </span>
        ))}
        <Button size="sm" variant="ghost" icon={X} onClick={onClear}>Clear</Button>
        {note && <p className="w-full text-[11px] text-slate-500">{note}</p>}
      </div>
    </div>
  )
}
