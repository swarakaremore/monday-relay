import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'
import { safeNext, withNext } from '../auth/navigation.js'
import AuthShell from './AuthShell.jsx'
import { AuthField, PasswordInput, SubmitButton } from '../components/AuthFields.jsx'

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function LoginPage() {
  const { isSignedIn, previewEnabled, authMode, signIn } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const next = safeNext(params.get('next'))
  // Once signed in, go to where the student was heading (default: Events).
  useEffect(() => { if (isSignedIn) navigate(next || '/events', { replace: true }) }, [isSignedIn, next, navigate])
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState(null) // { kind: 'info' | 'error', text }
  const [loading, setLoading] = useState(false)
  const timer = useRef(null)
  const mounted = useRef(true)
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; clearTimeout(timer.current) } }, [])

  const submit = async (e) => {
    e.preventDefault()
    const found = {}
    if (!emailPattern.test(email.trim())) found.email = 'Enter a valid email address.'
    if (!password) found.password = 'Enter your password.'
    setErrors(found); setMessage(null)
    if (Object.keys(found).length) return
    if (authMode === 'supabase') {
      // Real sign-in. On success the session changes and the effect above sends the person onwards.
      setLoading(true)
      const result = await signIn({ email, password })
      if (!mounted.current) return
      setLoading(false)
      if (!result.ok) setMessage({ kind: 'error', text: result.error })
      return
    }
    // Preview mode (no Supabase keys): nothing is checked or stored. Nothing is checked or stored here; the short wait only shows the loading state.
    setLoading(true)
    timer.current = setTimeout(() => {
      setLoading(false)
      setMessage({ kind: 'info', text: 'Sign-in isn’t connected yet. ' + (previewEnabled ? ' For now, use the Dev preview switcher (bottom left) to sign in as a sample student.' : ' It switches on when the backend is added.') })
    }, 600)
  }

  return (
    <AuthShell title="Welcome back." subtitle="Log in to continue to your workspace." footer={<>New to Relay? <Link to={withNext('/signup', next)}>Create an account</Link></>}>
      {message && <p className={`notice${message.kind === 'error' ? ' notice--error' : ''}`} role="alert">{message.text}</p>}
      <form className="aform" onSubmit={submit} noValidate>
        <AuthField label="College email" error={errors.email}>
          <input type="email" autoComplete="email" placeholder="you@jspmrscoe.edu.in" value={email} aria-invalid={errors.email ? true : undefined} onChange={(e) => setEmail(e.target.value)} />
        </AuthField>
        <AuthField label="Password" error={errors.password}>
          <PasswordInput autoComplete="current-password" value={password} invalid={!!errors.password} onChange={(e) => setPassword(e.target.value)} />
        </AuthField>
        <Link to="/forgot-password" className="auth__link">Forgot your password?</Link>
        <SubmitButton loading={loading}>Log in <span aria-hidden="true">→</span></SubmitButton>
      </form>
    </AuthShell>
  )
}
