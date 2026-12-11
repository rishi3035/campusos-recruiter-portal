// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest'
import { createRoot } from 'react-dom/client'
import { act } from 'react'
import { StoreProvider } from '../store'
import { App } from '../App'

const ROUTES = ['dashboard', 'funnel', 'plan', 'roles', 'role-role-sde1', 'discovery', 'drives', 'drive-drv-mnnit-sde1', 'drive-drv-bit-ai', 'workbench', 'workbench-drv-mnnit-sde1', 'assessments', 'interviews', 'offers', 'prejoin', 'analytics', 'history', 'automations', 'integrations', 'team', 'org']

;(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true
;(Element.prototype as any).scrollTo = () => {}
;(window as any).scrollTo = () => {}
beforeEach(() => { try { localStorage.clear() } catch { /* */ } })

describe('every page renders', () => {
  for (const r of ROUTES) {
    it(r, async () => {
      window.location.hash = r
      const el = document.createElement('div'); document.body.appendChild(el)
      const errs: unknown[] = []
      const orig = console.error; console.error = (...a: unknown[]) => { errs.push(a); }
      const root = createRoot(el)
      await act(async () => { root.render(<StoreProvider><App /></StoreProvider>) })
      console.error = orig
      expect(el.querySelector('h1')?.textContent?.length).toBeGreaterThan(2)
      expect(errs.filter(e => String(e).includes('Warning: Each child') === false)).toEqual([])
      // click every tab button to render tab panels
      const tabs = [...el.querySelectorAll("button[role=tab]")] as HTMLButtonElement[]
      for (const t of tabs) await act(async () => { t.click() })
      await act(async () => { root.unmount() })
      el.remove()
    })
  }
})
