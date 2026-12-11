import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { State } from './logic/types'
import { seedState } from './logic/seed'

const KEY = 'campusos-recruiter-2.0'
const VERSION = 3

function load(): State {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) { const s = JSON.parse(raw) as State; if (s.version === VERSION) return s }
  } catch { /* storage blocked: start from seed */ }
  return seedState()
}

interface Toast { id: number; text: string; tone: 'ok' | 'info' | 'warn' }
interface Ctx {
  s: State
  update: (fn: (s: State) => State, toast?: string) => void
  reset: () => void
  toast: (text: string, tone?: Toast['tone']) => void
  toasts: Toast[]
}
const StoreCtx = createContext<Ctx | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [s, setS] = useState<State>(load)
  const [toasts, setToasts] = useState<Toast[]>([])
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* ignore */ } }, [s])
  const toast = useCallback((text: string, tone: Toast['tone'] = 'ok') => {
    const id = Date.now() + Math.random()
    setToasts(t => [...t, { id, text, tone }])
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3800)
  }, [])
  const update = useCallback((fn: (s: State) => State, msg?: string) => {
    setS(prev => fn(prev))
    if (msg) toast(msg)
  }, [toast])
  const reset = useCallback(() => { setS(seedState()); toast('Demo data reset', 'info') }, [toast])
  const v = useMemo(() => ({ s, update, reset, toast, toasts }), [s, update, reset, toast, toasts])
  return <StoreCtx.Provider value={v}>{children}</StoreCtx.Provider>
}

export function useStore() {
  const c = useContext(StoreCtx)
  if (!c) throw new Error('StoreProvider missing')
  return c
}

// ---------- hash router ----------
export function useRoute(): [string, string | undefined] {
  const parse = () => {
    const h = decodeURIComponent(window.location.hash.replace(/^#/, '')) || 'dashboard'
    const pages = ['workbench', 'drive', 'role']
    for (const p of pages) if (h.startsWith(p + '-')) return [p, h.slice(p.length + 1)] as [string, string]
    return [h, undefined] as [string, string | undefined]
  }
  const [r, setR] = useState(parse)
  useEffect(() => {
    const on = () => { setR(parse()); document.getElementById('main')?.scrollTo({ top: 0 }) }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return r
}
export const go = (h: string) => { window.location.hash = h }
