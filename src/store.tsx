import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { State } from './logic/types'
import { seedState } from './logic/seed'

const KEY = 'campusos-recruiter-3.0'
const VERSION = 4

function load(): State {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) { const s = JSON.parse(raw) as State; if (s.version === VERSION) return s }
  } catch { /* storage blocked: start from seed */ }
  return seedState()
}

interface Toast { id: number; text: string; tone: 'ok' | 'info' | 'warn'; undo?: boolean }
interface Ctx {
  s: State
  update: (fn: (s: State) => State, toast?: string) => void
  reset: () => void
  toast: (text: string, tone?: Toast['tone']) => void
  toasts: Toast[]
  undo: () => void
}
const StoreCtx = createContext<Ctx | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [s, setS] = useState<State>(load)
  const [toasts, setToasts] = useState<Toast[]>([])
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* ignore */ } }, [s])
  const prevRef = useRef<State | null>(null)
  const toast = useCallback((text: string, tone: Toast['tone'] = 'ok', undo = false) => {
    const id = Date.now() + Math.random()
    setToasts(t => [...t, { id, text, tone, undo }])
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), undo ? 10000 : 3800)
  }, [])
  const update = useCallback((fn: (s: State) => State, msg?: string) => {
    setS(prev => { const next = fn(prev); if (msg && next !== prev) prevRef.current = prev; return next })
    if (msg) toast(msg, 'ok', true)
  }, [toast])
  const undo = useCallback(() => {
    const p = prevRef.current
    if (!p) return
    prevRef.current = null
    setS(p); setToasts([]); toast('Undone', 'info')
  }, [toast])
  const reset = useCallback(() => { setS(seedState()); toast('Demo data reset', 'info') }, [toast])
  const v = useMemo(() => ({ s, update, reset, toast, toasts, undo }), [s, update, reset, toast, toasts, undo])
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
    const pages = ['college', 'drive', 'role']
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
