import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { applyTheme, readStoredPreference, resolveTheme, saveRemotePreference, storePreference, systemPrefersDark } from './theme.js'

const ThemeContext = createContext(null)

export function ThemeProvider({ children }) {
  const [preference, setPreferenceState] = useState(readStoredPreference)
  const [systemDark, setSystemDark] = useState(systemPrefersDark)
  const resolved = resolveTheme(preference, systemDark)

  // Follow the operating system while the preference is "system" (and keep tracking it so switching is instant).
  useEffect(() => {
    if (!window.matchMedia) return undefined
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const on = (e) => setSystemDark(e.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  useEffect(() => { applyTheme(resolved) }, [resolved])
  // Another tab changed it.
  useEffect(() => {
    const on = (e) => { if (e.key === 'relay.theme') setPreferenceState(readStoredPreference()) }
    window.addEventListener('storage', on)
    return () => window.removeEventListener('storage', on)
  }, [])

  const setPreference = useCallback((next) => {
    setPreferenceState(next)
    storePreference(next)
    saveRemotePreference(next) // no-op until the backend is connected
  }, [])

  const value = useMemo(() => ({ preference, resolved, setPreference }), [preference, resolved, setPreference])
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme() {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider')
  return ctx
}
