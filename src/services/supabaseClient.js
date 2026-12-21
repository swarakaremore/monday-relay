import { createClient } from '@supabase/supabase-js'

// The ONE place the Supabase client is created. Only the public "anon" key belongs in the browser.
// If VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY are missing, Relay falls back to its sample-account preview
// (development only) and the login pages say sign-in is not connected. Tests never use the real backend.
const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY

// Safety net: a service-role key in the browser would hand everyone full database access.
function isServiceRoleKey(k) {
  try { return JSON.parse(atob(k.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).role === 'service_role' } catch { return false }
}
if (key && isServiceRoleKey(key)) {
  throw new Error('VITE_SUPABASE_ANON_KEY is a service-role key. Use the public "anon" key instead, and never put the service-role key in front-end code.')
}

export const supabaseConfigured = Boolean(url && key) && import.meta.env.MODE !== 'test'

export const supabase = supabaseConfigured
  ? createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: 'relay.auth' } })
  : null
