import { describe, expect, it, vi } from 'vitest'
import { saveIfConsented } from './storage'

const item = { savedAt: '2026-12-10', categorie: 'caf', resume: 'x' }

describe('saveIfConsented', () => {
  it('ne fait rien sans consentement', () => {
    const setItem = vi.fn()
    expect(saveIfConsented(false, item, { setItem })).toBe(false)
    expect(setItem).not.toHaveBeenCalled()
    localStorage.clear()
    saveIfConsented(false, item)
    expect(localStorage.length).toBe(0)
  })
  it('enregistre avec consentement', () => {
    const setItem = vi.fn()
    expect(saveIfConsented(true, item, { setItem })).toBe(true)
    expect(setItem).toHaveBeenCalledTimes(1)
  })
})
