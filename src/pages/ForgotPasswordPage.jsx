import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import AuthShell from './AuthShell.jsx'
import { AuthField, SubmitButton } from '../components/AuthFields.jsx'

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState(null)
  const [message, setMessage] = useState(null)
  const [loading, setLoading] = useState(false)
  const timer = useRef(null)
  useEffect(() => () => clearTimeout(timer.current), [])

  const submit = (e) => {
    e.preventDefault()
    setMessage(null)
    if (!emailPattern.test(email.trim())) return setError('Enter a valid email address.')
    setError(null); setLoading(true)
    timer.current = setTimeout(() => { setLoading(false); setMessage({ text: 'Password reset isn’t available in this demo yet. Ask a Relay admin to reset it for you.' }) }, 600)
  }

  return (
    <AuthShell title="Reset your password" subtitle="Enter your email and we’ll send you a link to choose a new password." footer={<Link to="/login">Back to log in</Link>}>
      {message && <p className="notice" role="alert">{message.text}</p>}
      <form className="aform" onSubmit={submit} noValidate>
        <AuthField label="College email" error={error}><input type="email" autoComplete="email" placeholder="you@jspmrscoe.edu.in" value={email} aria-invalid={error ? true : undefined} onChange={(e) => setEmail(e.target.value)} /></AuthField>
        <SubmitButton loading={loading}>Send reset link</SubmitButton>
      </form>
    </AuthShell>
  )
}
