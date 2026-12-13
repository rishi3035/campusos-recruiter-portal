// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest'
import { createRoot } from 'react-dom/client'
import { act } from 'react'
import { StoreProvider } from '../store'
import { App } from '../App'
import { seedState } from '../logic/seed'

export const H1: Record<string, string> = {
  dashboard: 'Dashboard Overview',
  drives: 'Campus Drives & Approvals',
  'college-c-mnnit': 'MNNIT Allahabad',
  'drive-drv-mnnit-sde1': '',
  pool: 'AIVI Talent Pool',
  batches: 'Past Batches & Hires',
  roles: 'Roles & College Discovery',
  'role-role-sde1': '',
  ats: 'ATS & Webhooks',
  users: 'Users & Password',
  org: 'Organization Profile',
}

;(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true
;(Element.prototype as any).scrollTo = () => {}
;(window as any).scrollTo = () => {}
beforeEach(() => { try { localStorage.clear(); localStorage.setItem('campusos-tour-seen', '1') } catch { /* */ } })

async function render(hash: string) {
  window.location.hash = hash
  const el = document.createElement('div'); document.body.appendChild(el)
  const errs: unknown[] = []
  const orig = console.error; console.error = (...a: unknown[]) => { errs.push(a) }
  const root = createRoot(el)
  await act(async () => { root.render(<StoreProvider><App /></StoreProvider>) })
  console.error = orig
  return { el, errs, done: async () => { await act(async () => { root.unmount() }); el.remove() } }
}

describe('every 3.0 page renders its title', () => {
  for (const [r, h] of Object.entries(H1)) {
    it(r, async () => {
      const { el, errs, done } = await render(r)
      const t = el.querySelector('h1')?.textContent ?? ''
      expect(t.length).toBeGreaterThan(2)
      if (h) expect(t).toContain(h)
      expect(errs).toEqual([])
      for (const tab of [...el.querySelectorAll('button[role=tab]')] as HTMLButtonElement[]) await act(async () => { tab.click() })
      await done()
    })
  }
})

describe('sidebar and access', () => {
  it('shows the four staging groups with AIVI Talent Pool under Campus hiring', async () => {
    const { el, done } = await render('dashboard')
    const text = el.querySelector('aside')?.textContent ?? ''
    for (const w of ['Overview', 'Campus hiring', 'AIVI Talent Pool', 'Integrations', 'Workspace', 'Users & Password']) expect(text).toContain(w)
    await done()
  })
  it('a panelist who types an HR address lands on My interviews', async () => {
    const s = { ...seedState(), me: 'm-ananya' }
    localStorage.setItem('campusos-recruiter-3.0', JSON.stringify(s))
    const { el, done } = await render('drives')
    expect(el.querySelector('h1')?.textContent).toContain('My interviews')
    expect(el.querySelector('aside')?.textContent).not.toContain('Campus Drives')
    await done()
  })
  it('an old 2.0 save (version 3) starts from the 3.0 seed', async () => {
    localStorage.setItem('campusos-recruiter-3.0', JSON.stringify({ ...seedState(), version: 3, me: 'm-ananya' }))
    const { el, done } = await render('dashboard')
    expect(el.querySelector('h1')?.textContent).toContain('Dashboard Overview')
    await done()
  })
  it('the job picker lists open jobs plus All jobs', async () => {
    const { el, done } = await render('dashboard')
    const opts = [...el.querySelectorAll('select[aria-label="Job picker"] option')].map(o => o.textContent)
    expect(opts).toContain('All jobs')
    expect(opts.some(o => o?.includes('SDE-1'))).toBe(true)
    await done()
  })
})
