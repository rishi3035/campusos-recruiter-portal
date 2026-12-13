// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest'
import { createRoot } from 'react-dom/client'
import { act } from 'react'
import { StoreProvider } from '../store'
import { App } from '../App'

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
  return { el, errs, done: async () => { console.error = orig; await act(async () => { root.unmount() }); el.remove() } }
}

/** Set a React-controlled input's value and fire the input event. */
async function type(input: HTMLInputElement | HTMLTextAreaElement, value: string) {
  const proto = input instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
  Object.getOwnPropertyDescriptor(proto, 'value')!.set!.call(input, value)
  await act(async () => { input.dispatchEvent(new Event('input', { bubbles: true })) })
}
const btn = (label: string | RegExp) => {
  const b = [...document.querySelectorAll('button')].find(x => typeof label === 'string' ? x.textContent?.trim() === label : label.test(x.textContent ?? ''))
  if (!b) throw new Error(`No button ${label}`)
  return b as HTMLButtonElement
}
const click = async (b: HTMLElement) => { await act(async () => { b.click() }) }
const q = <T extends Element>(sel: string) => document.querySelector(sel) as T

describe('Roles & College Discovery', () => {
  it('Post New Role: 3 steps add an open role that the job picker switches to', async () => {
    const { el, errs, done } = await render('roles')
    expect(el.querySelector('h1')?.textContent).toContain('Roles & College Discovery')
    await click(btn('Post New Role'))
    await type(q<HTMLInputElement>('input[aria-label="Job title"]'), 'Graduate Data Analyst')
    await click(btn('Next'))
    // step 2 defaults are filled in
    expect(q<HTMLInputElement>('input[aria-label="Minimum CGPA"]').value).toBe('7')
    expect(q<HTMLInputElement>('input[aria-label="Minimum AES"]').value).toBe('70')
    await click(btn('Next'))
    await click(btn('Invite all'))
    await click(btn(/^Publish and invite/))
    const sel = q<HTMLSelectElement>('select[aria-label="Job picker"]')
    const opts = [...sel.options].map(o => o.textContent)
    expect(opts).toContain('Graduate Data Analyst')
    expect(sel.selectedOptions[0].textContent).toBe('Graduate Data Analyst')
    expect(el.textContent).toContain('Graduate Data Analyst')
    expect(errs).toEqual([])
    await done()
  })

  it('Step 1 will not go on without a job title', async () => {
    const { done } = await render('roles')
    await click(btn('Post New Role'))
    await type(q<HTMLInputElement>('input[aria-label="Job title"]'), '')
    await click(btn('Next'))
    expect(document.querySelector('[role=alert]')?.textContent).toMatch(/job title/i)
    expect(q('input[aria-label="Job title"]')).toBeTruthy()
    await done()
  })

  it('external outreach rejects a TPO email that is not -demo.ac.in', async () => {
    const { el, done } = await render('roles')
    await type(q<HTMLInputElement>('input[aria-label="College name"]'), 'Example Engineering College')
    await type(q<HTMLInputElement>('input[aria-label="TPO email"]'), 'tpo@gmail.com')
    await click(btn('Send invite'))
    const alert = el.querySelector('[role=alert]')?.textContent ?? ''
    expect(alert).toContain('-demo.ac.in')
    expect(document.body.textContent).not.toContain('Invite sent to TPO')
    await type(q<HTMLInputElement>('input[aria-label="TPO email"]'), 'tpo@example-demo.ac.in')
    await click(btn('Send invite'))
    expect(document.body.textContent).toContain('Invite sent to TPO')
    await done()
  })

  it('role details shows the title, the bar in words and goes to Campus Drives', async () => {
    const { el, errs, done } = await render('role-role-sde1')
    expect(el.querySelector('h1')?.textContent).toContain('SDE-1')
    expect(el.textContent).toMatch(/CGPA 7\.5 or more/)
    await click(btn('See students'))
    expect(window.location.hash).toBe('#drives')
    expect(errs).toEqual([])
    await done()
  })
})

describe('Organization Profile', () => {
  it('saving a new company name updates the sidebar company card', async () => {
    const { el, errs, done } = await render('org')
    expect(el.querySelector('h1')?.textContent).toContain('Organization Profile')
    await type(q<HTMLInputElement>('input[aria-label="Company name"]'), 'Nimbus Demo Labs')
    // the live invite preview follows the box at once
    expect(el.querySelector('[data-testid="invite-preview"]')?.textContent).toContain('Nimbus Demo Labs')
    await click(btn(/^Save/))
    expect(el.querySelector('aside')?.textContent).toContain('Nimbus Demo Labs')
    expect(errs).toEqual([])
    await done()
  })
})
