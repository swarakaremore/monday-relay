import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import AppProviders from '../AppProviders.jsx'
import SettingsPage from '../pages/SettingsPage.jsx'
import LoginPage from '../pages/LoginPage.jsx'
import { resolveTheme, readStoredPreference } from '../features/theme/theme.js'

const mount = (ui, scenario = 'student') => render(<MemoryRouter><AppProviders initialScenario={scenario}>{ui}</AppProviders></MemoryRouter>)

describe('theme preference', () => {
  beforeEach(() => { localStorage.clear(); delete document.documentElement.dataset.theme })

  it('resolves light, dark and system correctly', () => {
    expect(resolveTheme('light', true)).toBe('light')
    expect(resolveTheme('dark', false)).toBe('dark')
    expect(resolveTheme('system', true)).toBe('dark')
    expect(resolveTheme('system', false)).toBe('light')
  })

  it('defaults to system and ignores junk in storage', () => {
    expect(readStoredPreference()).toBe('system')
    localStorage.setItem('relay.theme', 'purple')
    expect(readStoredPreference()).toBe('system')
  })

  it('Settings offers exactly Light, Dark and System default, and saves the choice', () => {
    mount(<SettingsPage />)
    expect(screen.getAllByRole('radio').map((r) => r.value)).toEqual(['light', 'dark', 'system'])
    fireEvent.click(screen.getByRole('radio', { name: /Dark/ }))
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(localStorage.getItem('relay.theme')).toBe('dark')
    fireEvent.click(screen.getByRole('radio', { name: /Light/ }))
    expect(document.documentElement.dataset.theme).toBe('light')
  })

  it('a saved preference is applied on the next visit', () => {
    localStorage.setItem('relay.theme', 'dark')
    mount(<SettingsPage />)
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(screen.getByRole('radio', { name: /Dark/ }).checked).toBe(true)
  })

  it('the login page has no theme controls', () => {
    mount(<LoginPage />, 'signed-out')
    expect(screen.queryByRole('radio')).toBeNull()
    expect(screen.queryByLabelText(/theme|dark mode/i)).toBeNull()
  })
})
