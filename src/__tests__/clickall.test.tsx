// @vitest-environment jsdom
import { describe, it, expect } from 'vitest'
import { createRoot } from 'react-dom/client'
import { act } from 'react'
import { StoreProvider } from '../store'
import { App } from '../App'

;(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true
;(Element.prototype as any).scrollTo = () => {}
;(window as any).scrollTo = () => {}
;(window as any).speechSynthesis = { speak() {}, cancel() {} }
;(window as any).SpeechSynthesisUtterance = function () {}

const ROUTES = ['dashboard', 'funnel', 'plan', 'roles', 'role-role-sde1', 'discovery', 'drives', 'drive-drv-mnnit-sde1', 'drive-drv-bit-ai', 'workbench-drv-mnnit-sde1', 'assessments', 'interviews', 'offers', 'prejoin', 'analytics', 'history', 'automations', 'integrations', 'team', 'org']

describe('click every button once per page without crashing', () => {
  for (const r of ROUTES) {
    it(r, async () => {
      try { localStorage.clear() } catch { /* */ }
      window.location.hash = r
      const el = document.createElement('div'); document.body.appendChild(el)
      const errs: string[] = []
      const orig = console.error; console.error = (...a: unknown[]) => { errs.push(a.map(String).join(' ').slice(0, 300)) }
      const onErr = (e: ErrorEvent) => errs.push(String(e.error ?? e.message))
      window.addEventListener('error', onErr)
      const root = createRoot(el)
      await act(async () => { root.render(<StoreProvider><App /></StoreProvider>) })
      const n = document.querySelectorAll('button').length
      let clicked = 0
      for (let i = 0; i < Math.min(n, 120); i++) {
        if (window.location.hash.replace('#', '') !== r) { window.location.hash = r; await act(async () => { window.dispatchEvent(new HashChangeEvent('hashchange')) }) }
        const btn = [...document.querySelectorAll('button')][i] as HTMLButtonElement | undefined
        if (!btn || btn.disabled || /reset/i.test(btn.textContent ?? '')) continue
        await act(async () => { btn.click() })
        clicked++
        // close any modal/drawer with Escape
        await act(async () => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })) })
      }
      console.error = orig
      window.removeEventListener('error', onErr)
      await act(async () => { root.unmount() })
      el.remove()
      expect(errs).toEqual([])
      expect(clicked).toBeGreaterThan(0)
    })
  }
})
