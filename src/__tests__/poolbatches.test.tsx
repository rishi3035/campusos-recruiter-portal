// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest'
import { createRoot } from 'react-dom/client'
import { act } from 'react'
import { StoreProvider } from '../store'
import { App } from '../App'
import type { State } from '../logic/types'

;(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true
;(Element.prototype as any).scrollTo = () => {}
;(window as any).scrollTo = () => {}
beforeEach(() => { try { localStorage.clear(); localStorage.setItem('campusos-tour-seen', '1') } catch { /* */ } })

const KEY = 'campusos-recruiter-3.0'
const saved = (): State => JSON.parse(localStorage.getItem(KEY)!)

async function render(hash: string) {
  window.location.hash = hash
  const el = document.createElement('div'); document.body.appendChild(el)
  const errs: unknown[] = []
  const orig = console.error; console.error = (...a: unknown[]) => { errs.push(a) }
  const root = createRoot(el)
  await act(async () => { root.render(<StoreProvider><App /></StoreProvider>) })
  return { el, errs, done: async () => { console.error = orig; await act(async () => { root.unmount() }); el.remove() } }
}
const click = async (b: Element | null | undefined) => { expect(b).toBeTruthy(); await act(async () => { (b as HTMLElement).click() }) }
const btn = (root: ParentNode, label: string) => [...root.querySelectorAll('button')].find(b => b.textContent?.trim() === label)
async function setVal(input: HTMLInputElement, v: string) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!
  await act(async () => { setter.call(input, v); input.dispatchEvent(new Event('input', { bubbles: true })) })
}

describe('AIVI Talent Pool', () => {
  it('lists SDE-1 matches, best score first', async () => {
    const { el, errs, done } = await render('pool')
    expect(el.querySelector('h1')?.textContent).toContain('AIVI Talent Pool')
    const rows = [...el.querySelectorAll('[data-testid="pool-row"]')]
    expect(rows.length).toBeGreaterThan(0)
    const scores = rows.map(r => Number(r.getAttribute('data-score')))
    for (let i = 1; i < scores.length; i++) expect(scores[i]).toBeLessThanOrEqual(scores[i - 1])
    expect(errs).toEqual([])
    await done()
  })

  it('never shows a pool student email or phone, even in the drawer', async () => {
    const { el, done } = await render('pool')
    const main = el.querySelector('#main')!
    expect(main.innerHTML).not.toContain('@')
    expect(main.textContent).not.toContain('+91')
    await click(el.querySelector('[data-testid="pool-row"] [data-open]'))
    expect(el.querySelector('[role=dialog]')).toBeTruthy()
    expect(main.innerHTML).not.toContain('@')
    expect(main.textContent).not.toContain('+91')
    await done()
  })

  it('Invite these colleges on a c-bit student creates a Waiting for TPO drive for SDE-1', async () => {
    const before = (await import('../logic/seed')).seedState().drives.filter(d => d.collegeId === 'c-bit' && d.roleId === 'role-sde1')
    expect(before.length).toBe(0)
    const { el, errs, done } = await render('pool')
    const row = el.querySelector('[data-testid="pool-row"][data-college="c-bit"]')
    expect(row).toBeTruthy()
    await click(row!.querySelector('input[type=checkbox]'))
    await click(btn(el, 'Invite these colleges'))
    const d = saved().drives.filter(x => x.collegeId === 'c-bit' && x.roleId === 'role-sde1')
    expect(d.length).toBe(1)
    expect(d[0].status).toBe('pending_tpo')
    expect(row!.textContent).toContain('Invited')
    expect(errs).toEqual([])
    await done()
  })

  it('All jobs shows a pick-a-job card', async () => {
    const { el, done } = await render('pool')
    const sel = el.querySelector('select[aria-label="Job picker"]') as HTMLSelectElement
    await act(async () => { sel.value = 'all'; sel.dispatchEvent(new Event('change', { bubbles: true })) })
    expect(el.textContent).toContain('Pick a job to see matches')
    await done()
  })

  it('Save as shortlist keeps a named list', async () => {
    const { el, done } = await render('pool')
    await click(el.querySelector('[data-testid="pool-row"] input[type=checkbox]'))
    await click(btn(el, 'Save as shortlist'))
    const name = el.querySelector('input[aria-label="Shortlist name"]') as HTMLInputElement
    await setVal(name, 'Top Java folks')
    await click(btn(el.querySelector('[role=dialog]')!, 'Save list'))
    expect(saved().shortlists.map(x => x.name)).toContain('Top Java folks')
    expect(el.textContent).toContain('Top Java folks')
    await done()
  })
})

describe('Past Batches & Hires', () => {
  it('blocks a package outside the role band and changes nothing', async () => {
    const { el, errs, done } = await render('batches')
    expect(el.querySelector('h1')?.textContent).toContain('Past Batches & Hires')
    await click(el.querySelector('button[aria-label="Edit offer for Ishita Banerjee"]'))
    const pkg = el.querySelector('input[aria-label="Package (LPA)"]') as HTMLInputElement
    await setVal(pkg, '30')
    await click(btn(el.querySelector('[role=dialog]')!, 'Save offer'))
    expect(el.textContent).toContain('Package must be between')
    const st = localStorage.getItem(KEY) ? saved().candidates.find(c => c.id === 'cd-ishita')!.stage : 'offer_ready'
    expect(st).toBe('offer_ready')
    expect(errs).toEqual([])
    await done()
  })

  it('Send for e-sign moves Ishita to Offer sent', async () => {
    const { el, errs, done } = await render('batches')
    await click(el.querySelector('input[aria-label="Select Ishita Banerjee"]'))
    await click([...el.querySelectorAll('button')].find(b => b.textContent?.trim().startsWith('Send for e-sign')))
    expect(saved().candidates.find(c => c.id === 'cd-ishita')!.stage).toBe('offer_sent')
    expect(errs).toEqual([])
    await done()
  })

  it('a package inside the band is used when the offer is sent', async () => {
    const { el, done } = await render('batches')
    await click(el.querySelector('button[aria-label="Edit offer for Ishita Banerjee"]'))
    await setVal(el.querySelector('input[aria-label="Package (LPA)"]') as HTMLInputElement, '13')
    await click(btn(el.querySelector('[role=dialog]')!, 'Save offer'))
    await click(el.querySelector('input[aria-label="Select Ishita Banerjee"]'))
    await click([...el.querySelectorAll('button')].find(b => b.textContent?.trim().startsWith('Send for e-sign')))
    const c = saved().candidates.find(x => x.id === 'cd-ishita')!
    expect(c.stage).toBe('offer_sent')
    expect(c.offer!.ctcLpa).toBe(13)
    await done()
  })

  it('batch tabs filter the drive cards', async () => {
    const { el, done } = await render('batches')
    const tab = [...el.querySelectorAll('button[role=tab]')].find(t => t.textContent?.includes('Batch 2025'))
    await click(tab)
    const cards = [...el.querySelectorAll('[data-testid="drive-card"]')]
    expect(cards.length).toBeGreaterThan(0)
    for (const c of cards) expect(c.textContent).toContain('2025')
    await done()
  })
})
