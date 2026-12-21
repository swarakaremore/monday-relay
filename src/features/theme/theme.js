// Theme preference: 'light' | 'dark' | 'system'. The choice is saved in this browser (localStorage) so it
// survives reloads and sign-outs, and is applied as data-theme="light|dark" on <html> before the app paints
// (see the small inline script in index.html, which must stay in step with resolveTheme here).
//
// BACKEND SEAM: when Supabase is connected, `profiles.theme_preference` (see supabase/migrations/20261222000001_theme_preference.sql)
// is the source of truth for a signed-in user. Call `loadRemotePreference` after sign-in and `saveRemotePreference`
// when the choice changes; both are no-ops today and nothing in the UI needs to change when they are filled in.
export const THEME_KEY = 'relay.theme'
export const THEME_CHOICES = ['light', 'dark', 'system']

export function readStoredPreference() {
  try { const v = localStorage.getItem(THEME_KEY); return THEME_CHOICES.includes(v) ? v : 'system' } catch { return 'system' }
}
export function storePreference(pref) { try { localStorage.setItem(THEME_KEY, pref) } catch { /* private mode: still applies for this visit */ } }

export const systemPrefersDark = () => typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches
export const resolveTheme = (pref, systemDark = systemPrefersDark()) => (pref === 'dark' || (pref === 'system' && systemDark) ? 'dark' : 'light')

export function applyTheme(resolved) {
  const root = document.documentElement
  root.dataset.theme = resolved
  root.style.colorScheme = resolved
}

// Not connected yet (no backend). Kept so the contract is visible in one place.
export async function loadRemotePreference() { return null }
export async function saveRemotePreference() { return { ok: true, synced: false } }
