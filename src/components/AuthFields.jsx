import { useId, useState } from 'react'

// Labelled input with an inline, accessible error. Used by the auth pages.
export function AuthField({ label, error, hint, children }) {
  return (
    <label className={`afield${error ? ' has-error' : ''}`}>
      <span className="afield__label">{label}</span>
      {children}
      {error ? <small className="afield__error" role="alert">{error}</small> : hint ? <small className="afield__hint">{hint}</small> : null}
    </label>
  )
}

// Password input with a show/hide toggle.
export function PasswordInput({ value, onChange, autoComplete, invalid, ...rest }) {
  const [shown, setShown] = useState(false)
  const id = useId()
  return (
    <span className="pwd">
      <input id={id} type={shown ? 'text' : 'password'} value={value} onChange={onChange} autoComplete={autoComplete} aria-invalid={invalid || undefined} {...rest} />
      <button type="button" className="pwd__toggle" onClick={() => setShown((s) => !s)} aria-label={shown ? 'Hide password' : 'Show password'} aria-pressed={shown}>
        {shown
          ? <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 5.1A9.8 9.8 0 0 1 12 5c5 0 8.5 4 9.5 7a11 11 0 0 1-2.6 3.9M6.6 6.6A11 11 0 0 0 2.5 12c1 3 4.5 7 9.5 7a9.7 9.7 0 0 0 4-.9" /></svg>
          : <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2.5 12C3.5 9 7 5 12 5s8.5 4 9.5 7c-1 3-4.5 7-9.5 7s-8.5-4-9.5-7Z" /><circle cx="12" cy="12" r="3" /></svg>}
      </button>
    </span>
  )
}

// Primary button with a loading state.
export function SubmitButton({ loading, children }) {
  return <button className="abtn" disabled={loading} aria-busy={loading || undefined}>{loading ? <><i className="spinner spinner--sm" aria-hidden="true" />Please wait…</> : children}</button>
}
