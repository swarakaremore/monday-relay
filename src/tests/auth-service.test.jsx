import { describe, it, expect, vi, beforeEach } from 'vitest'

// The Supabase client is replaced by a fake so these run without a network.
const auth = { signUp: vi.fn(), signInWithPassword: vi.fn(), signOut: vi.fn() }
vi.mock('../services/supabaseClient.js', () => ({ supabase: { auth }, supabaseConfigured: true }))
const { signUp, signIn, signOut } = await import('../services/authService.js')

describe('auth service messages', () => {
  beforeEach(() => vi.clearAllMocks())

  it('sign-in: wrong password becomes a plain sentence', async () => {
    auth.signInWithPassword.mockResolvedValue({ error: { message: 'Invalid login credentials', status: 400 } })
    const r = await signIn({ email: ' a@b.co ', password: 'x' })
    expect(r.ok).toBe(false); expect(r.error).toMatch(/don’t match/)
    expect(auth.signInWithPassword).toHaveBeenCalledWith({ email: 'a@b.co', password: 'x' }) // email is trimmed
  })
  it('sign-in: unconfirmed email is explained', async () => {
    auth.signInWithPassword.mockResolvedValue({ error: { message: 'Email not confirmed' } })
    expect((await signIn({ email: 'a@b.co', password: 'x' })).error).toMatch(/confirm your email/)
  })
  it('sign-up: sends the name as metadata and reports a confirmation requirement', async () => {
    auth.signUp.mockResolvedValue({ data: { user: { identities: [{}] }, session: null }, error: null })
    const r = await signUp({ name: ' Neha ', email: 'n@x.edu', password: 'pw123456' })
    expect(r).toEqual({ ok: true, needsConfirmation: true })
    expect(auth.signUp.mock.calls[0][0].options.data.full_name).toBe('Neha')
  })
  it('sign-up: an existing address (empty identities) is reported as already registered', async () => {
    auth.signUp.mockResolvedValue({ data: { user: { identities: [] }, session: null }, error: null })
    expect((await signUp({ name: 'N', email: 'n@x.edu', password: 'pw123456' })).error).toMatch(/already exists/)
  })
  it('network failure is explained', async () => {
    auth.signInWithPassword.mockResolvedValue({ error: { message: 'Failed to fetch' } })
    expect((await signIn({ email: 'a@b.co', password: 'x' })).error).toMatch(/Can’t reach the server/)
  })
  it('sign-out failure is reported', async () => {
    auth.signOut.mockResolvedValue({ error: { message: 'boom' } })
    expect((await signOut()).ok).toBe(false)
  })
})
