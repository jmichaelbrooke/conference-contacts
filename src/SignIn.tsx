import { useState, type FormEvent } from 'react'
import { FirebaseError } from 'firebase/app'
import { sendPasswordResetEmail, signInWithEmailAndPassword, type Auth } from 'firebase/auth'

function explain(error: unknown) {
  const code = error instanceof FirebaseError ? error.code : ''
  if (code === 'auth/network-request-failed') return 'No connection. You need to be online to sign in.'
  if (code === 'auth/too-many-requests') return 'Too many tries. Wait a few minutes, then try again.'
  if (code === 'auth/invalid-email') return 'Enter a full email address.'
  if (/credential|password|user-not-found/.test(code)) return 'That email and password don’t match.'
  return 'Sign-in didn’t work. Try again in a moment.'
}

export function SignIn({ auth }: { auth: Auth }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setMessage('')
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password)
    } catch (error) {
      setMessage(explain(error))
      setBusy(false)
    }
  }

  async function reset() {
    if (!email.trim()) return setMessage('Enter your email first, then choose “Forgot password”.')
    try {
      await sendPasswordResetEmail(auth, email.trim())
      setMessage('If that email has an account, a reset link is on its way.')
    } catch (error) {
      setMessage(explain(error))
    }
  }

  return (
    <main className="gate">
      <h1>Conference Contacts</h1>
      <form onSubmit={submit}>
        <label>
          Email
          <input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label>
          Password
          <input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        <p className="message" role="status">{message}</p>
        <button className="primary" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        <button type="button" className="text" onClick={reset}>Forgot password</button>
      </form>
    </main>
  )
}
