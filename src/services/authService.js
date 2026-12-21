import { supabase } from './supabaseClient.js'

// Everything that talks to Supabase Auth and the profiles table lives here. Pages never call Supabase directly.
// Each function returns { ok, ... } or { ok: false, error } with a message that is safe to show to the person.

// Turn Supabase's technical errors into plain language.
function friendly(error, fallback) {
  const msg = (error?.message || '').toLowerCase()
  const code = error?.code || ''
  if (msg.includes('invalid login credentials')) return 'That email and password don’t match. Check them and try again.'
  if (msg.includes('email not confirmed')) return 'Please confirm your email first. We sent you a link when you signed up.'
  if (msg.includes('already registered') || code === 'user_already_exists') return 'An account with this email already exists. Try logging in instead.'
  if (msg.includes('password') && (msg.includes('least') || msg.includes('weak') || code === 'weak_password')) return 'Choose a stronger password (at least 8 characters).'
  if (msg.includes('rate limit') || error?.status === 429) return 'Too many attempts. Please wait a minute and try again.'
  if (msg.includes('failed to fetch') || msg.includes('network')) return 'Can’t reach the server. Check your internet connection and try again.'
  if (msg.includes('signups not allowed') || msg.includes('signup is disabled')) return 'New sign-ups are switched off for this project.'
  return fallback
}

export async function signUp({ name, email, password }) {
  const { data, error } = await supabase.auth.signUp({ email: email.trim(), password, options: { data: { full_name: name.trim() } } })
  if (error) return { ok: false, error: friendly(error, 'We couldn’t create your account. Please try again.') }
  // With email confirmation switched on, an already-registered address returns a user with no identities and no error.
  if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) return { ok: false, error: 'An account with this email already exists. Try logging in instead.' }
  return { ok: true, needsConfirmation: !data.session }
}

export async function signIn({ email, password }) {
  const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
  return error ? { ok: false, error: friendly(error, 'We couldn’t log you in. Please try again.') } : { ok: true }
}

export async function signOut() {
  const { error } = await supabase.auth.signOut()
  return error ? { ok: false, error: 'We couldn’t log you out. Please try again.' } : { ok: true }
}

export const getSession = () => supabase.auth.getSession().then(({ data }) => data.session)
export const onAuthChange = (callback) => supabase.auth.onAuthStateChange((event, session) => callback(event, session)).data.subscription

// ---- Profiles (public.profiles). Row Level Security lets a person read and edit only their own row. ----
const PROFILE_COLUMNS = 'id, full_name, email, branch, year_of_study, avatar_url, is_platform_admin'

export async function fetchProfile(userId) {
  const { data, error } = await supabase.from('profiles').select(PROFILE_COLUMNS).eq('id', userId).maybeSingle()
  if (error) return { ok: false, error: 'We couldn’t load your profile.' }
  return { ok: true, profile: data }
}

// Only these columns can be changed from the browser (the database enforces the same list).
export async function updateProfile(userId, { fullName, branch, yearOfStudy }) {
  const patch = { full_name: fullName.trim(), branch: branch?.trim() || null, year_of_study: yearOfStudy?.trim() || null }
  const { data, error } = await supabase.from('profiles').update(patch).eq('id', userId).select(PROFILE_COLUMNS).maybeSingle()
  if (error) return { ok: false, error: 'We couldn’t save your profile. Please try again.' }
  if (!data) return { ok: false, error: 'Your profile row wasn’t found. Log out and back in, then try again.' }
  return { ok: true, profile: data }
}
