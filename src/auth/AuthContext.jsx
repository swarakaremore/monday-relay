import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { getDataset } from '../data/clubDatasets.js'
import { supabaseConfigured } from '../services/supabaseClient.js'
import * as authService from '../services/authService.js'

// WHO IS SIGNED IN.
// The real backend (Supabase) is not connected yet, so there is no real sign-in. To let the three
// roles be built and tested, DEVELOPMENT builds include a labelled "Dev preview" switcher that picks
// a sample account. It exists ONLY when import.meta.env.DEV is true: a production build always
// starts signed out and nobody can sign in until the backend exists.
//
// TWO MODES, chosen by the environment:
//  - Supabase configured (VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY): REAL sign-up, login, logout, sessions and
//    profiles. The Dev preview switcher is switched off. Clubs, events, tasks, attendance and analytics still use
//    sample data, so a real account has no club memberships yet (it is a Student).
//  - Not configured: the sample-account preview below (development only).
// The rest of the app only uses useAuth() and does not care which mode is active.
const people = {
  swara: { id: 'u-swara', name: 'Swara Kulkarni', initials: 'SK', email: 'swara.kulkarni@example.edu', college: 'JSPM RSCOE, Tathawade', branch: 'Computer Engineering', year: 'Third year' },
  tara: { id: 'u-tara', name: 'Tara Menon', initials: 'TM', email: 'tara.menon@example.edu', college: 'JSPM RSCOE, Tathawade', branch: 'Mechanical Engineering', year: 'Second year' },
  arjun: { id: 'u-arjun', name: 'Arjun Mehta', initials: 'AM', email: 'arjun.mehta@example.edu', college: 'JSPM RSCOE, Tathawade', branch: 'Computer Engineering', year: 'Fourth year' },
  admin: { id: 'u-admin', name: 'Platform Admin', initials: 'PA', email: 'admin@example.edu', college: 'JSPM RSCOE, Tathawade', isPlatformAdmin: true },
}

export const scenarios = {
  'signed-out': { label: 'Signed out (public visitor)', user: null, memberships: [] },
  student: { label: 'Student, no clubs', user: people.tara, memberships: [] },
  member: { label: 'Student, member of E-Cell', user: people.swara, memberships: [{ clubId: 'e-cell', role: 'member' }] },
  multi: { label: 'Member of E-Cell + Lead of Design Club', user: people.swara, memberships: [{ clubId: 'e-cell', role: 'member' }, { clubId: 'design-club', role: 'lead' }] },
  lead: { label: 'Lead of E-Cell', user: people.arjun, memberships: [{ clubId: 'e-cell', role: 'lead' }] },
  admin: { label: 'Platform admin', user: people.admin, memberships: [] },
}

const STORAGE_KEY = 'relay.devScenario'
const authMode = supabaseConfigured ? 'supabase' : 'preview'
const previewEnabled = import.meta.env.DEV && !supabaseConfigured
const readStored = () => { try { return sessionStorage.getItem(STORAGE_KEY) } catch { return null } }

function withClubDetails(user, membership) {
  const entry = getDataset(membership.clubId)?.members.find((m) => m.userId === user.id)
  return { ...membership, department: entry?.department, joined: entry?.joined }
}

const AuthContext = createContext(null)

function PreviewAuthProvider({ children, initialScenario }) {
  const [scenario, setScenarioState] = useState(() => {
    const wanted = previewEnabled ? initialScenario || readStored() : null
    return scenarios[wanted] ? wanted : 'signed-out'
  })
  const setScenario = (key) => {
    if (!previewEnabled || !scenarios[key]) return
    setScenarioState(key)
    try { sessionStorage.setItem(STORAGE_KEY, key) } catch { /* storage unavailable: ignore */ }
  }
  const value = useMemo(() => {
    const { user, memberships: raw } = scenarios[scenario]
    const memberships = user ? raw.map((m) => withClubDetails(user, m)) : []
    const roleIn = (clubId) => memberships.find((m) => m.clubId === clubId)?.role ?? null
    return {
      user, memberships, scenario, setScenario, previewEnabled,
      isSignedIn: Boolean(user), isPlatformAdmin: Boolean(user?.isPlatformAdmin),
      roleIn, isMemberOf: (id) => roleIn(id) !== null, isLeadOf: (id) => roleIn(id) === 'lead',
      signOut: async () => { setScenario('signed-out'); return { ok: true } },
      authMode: 'preview', authLoading: false, profileError: null,
    }
  }, [scenario])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// ---- Real accounts (Supabase) ----
const initialsOf = (name, email) => (name || email || '?').split(/[\s@.]+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || '?'

function toUser(authUser, profile) {
  const name = profile?.full_name || authUser.user_metadata?.full_name || (authUser.email || '').split('@')[0]
  return {
    id: authUser.id, name, initials: initialsOf(name, authUser.email), email: authUser.email,
    college: 'JSPM RSCOE, Tathawade', branch: profile?.branch || null, year: profile?.year_of_study || null,
    isPlatformAdmin: Boolean(profile?.is_platform_admin), isReal: true,
  }
}

function SupabaseAuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [profileError, setProfileError] = useState(null)
  const [authLoading, setAuthLoading] = useState(true) // true until the saved session (if any) has been checked

  // Restore the saved session on load, then follow sign-in / sign-out / token refresh events.
  useEffect(() => {
    let live = true
    authService.getSession().then((s) => { if (live) { setSession(s); if (!s) setAuthLoading(false) } }).catch(() => live && setAuthLoading(false))
    const sub = authService.onAuthChange((_event, s) => { if (live) { setSession(s); if (!s) { setProfile(null); setAuthLoading(false) } } })
    return () => { live = false; sub.unsubscribe() }
  }, [])

  // Load the profile whenever the signed-in person changes. A missing profile never blocks sign-in.
  const userId = session?.user?.id
  useEffect(() => {
    if (!userId) return undefined
    let live = true
    authService.fetchProfile(userId).then((r) => {
      if (!live) return
      setProfile(r.ok ? r.profile : null)
      setProfileError(r.ok ? (r.profile ? null : 'Your profile row is missing. Run the auth SQL (see docs/AUTH_SETUP.md).') : r.error)
      setAuthLoading(false)
    })
    return () => { live = false }
  }, [userId])

  const saveProfile = useCallback(async (fields) => {
    const r = await authService.updateProfile(userId, fields)
    if (r.ok) { setProfile(r.profile); setProfileError(null) }
    return r
  }, [userId])

  const value = useMemo(() => {
    const user = session?.user ? toUser(session.user, profile) : null
    // Club roles are not stored yet (clubs run on sample data), so a real account is a plain Student.
    const memberships = []
    return {
      user, memberships, scenario: null, setScenario: () => {}, previewEnabled: false,
      isSignedIn: Boolean(user), isPlatformAdmin: Boolean(user?.isPlatformAdmin),
      roleIn: () => null, isMemberOf: () => false, isLeadOf: () => false,
      signIn: authService.signIn, signUp: authService.signUp, signOut: authService.signOut, saveProfile,
      authMode: 'supabase', authLoading, profileError,
    }
  }, [session, profile, profileError, authLoading, saveProfile])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function AuthProvider(props) {
  return authMode === 'supabase' ? <SupabaseAuthProvider {...props} /> : <PreviewAuthProvider {...props} />
}
export const useAuth = () => useContext(AuthContext)
