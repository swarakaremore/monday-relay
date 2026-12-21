import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'
import { safeNext, withNext } from '../auth/navigation.js'
import AuthShell from './AuthShell.jsx'
import { AuthField, PasswordInput, SubmitButton } from '../components/AuthFields.jsx'

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function SignupPage() {
  const { isSignedIn, previewEnabled, authMode, signUp } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const next = safeNext(params.get('next'))
  // Once signed in, go to where the student was heading (default: Events).
  useEffect(() => { if (isSignedIn) navigate(next || '/events', { replace: true }) }, [isSignedIn, next, navigate])
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState(null)
  const [loading, setLoading] = useState(false)
  const timer = useRef(null)
  const mounted = useRef(true)
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; clearTimeout(timer.current) } }, [])

  const submit = async (e) => {
    e.preventDefault()
    const found = {}
    if (!name.trim()) found.name = 'Enter your full name.'
    if (!emailPattern.test(email.trim())) found.email = 'Enter a valid email address.'
    if (password.length < 8) found.password = 'Your password needs at least 8 characters.'
    if (password !== confirm) found.confirm = 'The two passwords don’t match.'
    setErrors(found); setMessage(null)
    if (Object.keys(found).length) return
    if (authMode === 'supabase') {
      setLoading(true)
      const result = await signUp({ name, email, password })
      if (!mounted.current) return
      setLoading(false)
      if (!result.ok) return setMessage({ kind: 'error', text: result.error })
      // If the project requires email confirmation there is no session yet; otherwise the effect above signs them straight in.
      if (result.needsConfirmation) {
        setPassword(''); setConfirm('')
        setMessage({ kind: 'success', text: `Account created. We sent a confirmation link to ${email.trim()}. Open it, then log in.` })
      }
      return
    }
    // Preview mode (no Supabase keys): nothing is sent or stored. Nothing is sent or stored here; the short wait only shows the loading state.
    setLoading(true)
    timer.current = setTimeout(() => {
      setLoading(false)
      setMessage({ kind: 'info', text: 'Account creation isn’t connected yet. ' + (previewEnabled ? ' For now, use the Dev preview switcher (bottom left) to sign in as a sample student.' : ' It switches on when the backend is added.') })
    }, 600)
  }

  return (
    <AuthShell title="Create your account" subtitle="One account for every club you join." footer={<>Already have an account? <Link to={withNext('/login', next)}>Log in</Link></>}>
      {message && <p className={`notice${message.kind === 'error' ? ' notice--error' : message.kind === 'success' ? ' notice--ok' : ''}`} role="alert">{message.text}</p>}
      <form className="aform" onSubmit={submit} noValidate>
        <AuthField label="Full name" error={errors.name}><input autoComplete="name" value={name} aria-invalid={errors.name ? true : undefined} onChange={(e) => setName(e.target.value)} /></AuthField>
        <AuthField label="College email" error={errors.email}><input type="email" autoComplete="email" placeholder="you@jspmrscoe.edu.in" value={email} aria-invalid={errors.email ? true : undefined} onChange={(e) => setEmail(e.target.value)} /></AuthField>
        <div className="aform__pair">
          <AuthField label="Password" error={errors.password} hint="At least 8 characters"><PasswordInput autoComplete="new-password" value={password} invalid={!!errors.password} onChange={(e) => setPassword(e.target.value)} /></AuthField>
          <AuthField label="Confirm password" error={errors.confirm}><PasswordInput autoComplete="new-password" value={confirm} invalid={!!errors.confirm} onChange={(e) => setConfirm(e.target.value)} /></AuthField>
        </div>
        <SubmitButton loading={loading}>Create account</SubmitButton>
      </form>
    </AuthShell>
  )
}
