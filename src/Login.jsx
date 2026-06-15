import { useState } from 'react'
import { supabase } from './supabaseClient'

export default function Login() {
  const [mode, setMode] = useState('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [company, setCompany] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState(null)
  const [error, setError] = useState(null)

  const handleLogin = async (e) => {
    e.preventDefault(); setLoading(true); setError(null)
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) setError(error.message)
    setLoading(false)
  }

  const handleSignup = async (e) => {
    e.preventDefault(); setLoading(true); setError(null)
    const { error } = await supabase.auth.signUp({
      email, password,
      options: { data: { full_name: fullName, company_name: company } }
    })
    if (error) setError(error.message)
    else setMessage('Check your email for the confirmation link!')
    setLoading(false)
  }

  const handleForgot = async (e) => {
    e.preventDefault(); setLoading(true); setError(null)
    const { error } = await supabase.auth.resetPasswordForEmail(email)
    if (error) setError(error.message)
    else setMessage('Password reset link sent to your email!')
    setLoading(false)
  }

  return (
    <div style={{ display: 'flex', minHeight: '100vh', fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}>
      {/* Left dark panel */}
      <div style={{ flex: 1, background: '#1a1e2e', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '32px 40px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
          <span style={{ fontSize: 16, fontWeight: 700, color: '#fff' }}>LeadTracker</span>
        </div>
        <div style={{ fontSize: 14, color: 'rgba(255,255,255,0.45)', lineHeight: 1.7, maxWidth: 360 }}>
          {'"Track your leads, book appointments, and see your true ROI from Facebook Ads."'}
        </div>
      </div>

      {/* Right form panel */}
      <div style={{ flex: 1, background: '#fff', display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'relative' }}>
        <div style={{ position: 'absolute', top: 24, right: 32 }}>
          {mode === 'login' ? (
            <button onClick={() => { setMode('signup'); setError(null); setMessage(null) }} style={{ background: 'none', border: 'none', color: '#111', fontSize: 14, fontWeight: 500, cursor: 'pointer', fontFamily: 'inherit' }}>Sign Up</button>
          ) : (
            <button onClick={() => { setMode('login'); setError(null); setMessage(null) }} style={{ background: 'none', border: 'none', color: '#111', fontSize: 14, fontWeight: 500, cursor: 'pointer', fontFamily: 'inherit' }}>Sign In</button>
          )}
        </div>

        <div style={{ width: '100%', maxWidth: 340, margin: 'auto', padding: '0 20px' }}>
          <h1 style={{ fontSize: 24, fontWeight: 700, textAlign: 'center', marginBottom: 6 }}>
            {mode === 'login' ? 'Sign in' : mode === 'signup' ? 'Sign up' : 'Reset password'}
          </h1>
          <p style={{ fontSize: 14, color: '#888', textAlign: 'center', marginBottom: 28 }}>
            {mode === 'login' ? 'Enter your email to continue' : mode === 'signup' ? 'Create your account to get started' : 'Enter your email to receive a reset link'}
          </p>

          {error && <div style={{ background: '#fef2f2', color: '#dc2626', padding: '10px 14px', borderRadius: 8, fontSize: 13, marginBottom: 16, border: '1px solid #fecaca' }}>{error}</div>}
          {message && <div style={{ background: '#ecfdf5', color: '#059669', padding: '10px 14px', borderRadius: 8, fontSize: 13, marginBottom: 16, border: '1px solid #a7f3d0' }}>{message}</div>}

          <form onSubmit={mode === 'login' ? handleLogin : mode === 'signup' ? handleSignup : handleForgot}>
            {mode === 'signup' && (
              <>
                <div style={{ marginBottom: 18 }}>
                  <label style={S.label}>Full Name</label>
                  <input style={S.input} value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="John Smith" required />
                </div>
                <div style={{ marginBottom: 18 }}>
                  <label style={S.label}>Company Name</label>
                  <input style={S.input} value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Smith PPF & Detailing" required />
                </div>
              </>
            )}
            <div style={{ marginBottom: 18 }}>
              <label style={S.label}>Email</label>
              <input style={S.input} type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" required />
            </div>
            {mode !== 'forgot' && (
              <div style={{ marginBottom: 18 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <label style={S.label}>Password</label>
                  {mode === 'login' && <button type="button" onClick={() => { setMode('forgot'); setError(null); setMessage(null) }} style={{ background: 'none', border: 'none', color: '#888', fontSize: 12, cursor: 'pointer', fontFamily: 'inherit', padding: 0 }}>Forgot password?</button>}
                </div>
                <input style={{ ...S.input, marginTop: 6 }} type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder={'\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022'} required minLength={6} />
              </div>
            )}
            <button type="submit" disabled={loading} style={{ ...S.btn, opacity: loading ? 0.7 : 1 }}>
              {loading ? 'Loading...' : mode === 'login' ? 'Sign In' : mode === 'signup' ? 'Create Account' : 'Send Reset Link'}
            </button>
          </form>

          <p style={{ fontSize: 12, color: '#aaa', textAlign: 'center', marginTop: 24, lineHeight: 1.6 }}>
            {'By signing in, you agree to our '}
            <span style={{ color: '#555', textDecoration: 'underline' }}>Terms of Service</span>
            {' and '}
            <span style={{ color: '#555', textDecoration: 'underline' }}>Privacy Policy</span>.
          </p>
        </div>
      </div>
    </div>
  )
}

const S = {
  label: { display: 'block', fontSize: 13, fontWeight: 600, color: '#111', marginBottom: 6 },
  input: { width: '100%', padding: '11px 14px', border: '1px solid #ddd', borderRadius: 8, fontSize: 14, outline: 'none', fontFamily: 'inherit', boxSizing: 'border-box', color: '#111' },
  btn: { width: '100%', padding: '12px', background: '#1a1e2e', color: '#fff', border: 'none', borderRadius: 8, fontSize: 14, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', marginTop: 4 },
}
