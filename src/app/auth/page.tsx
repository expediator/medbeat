'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'

export default function AuthPage() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!email.trim()) return
    setLoading(true)
    setError('')
    const supabase = createClient()
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    })
    if (error) { setError(error.message); setLoading(false); return }
    setSent(true)
    setLoading(false)
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(150deg, #3B0764 0%, #7C3AED 55%, #EC4899 100%)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: '24px',
    }}>
      <div style={{
        background: '#fff', borderRadius: '28px', padding: '36px 28px',
        width: '100%', maxWidth: '400px',
        boxShadow: '0 20px 60px rgba(0,0,0,0.25)',
      }}>
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: '28px' }}>
          <div style={{
            width: '64px', height: '64px',
            background: 'linear-gradient(135deg, #7C3AED, #EC4899)',
            borderRadius: '18px', margin: '0 auto 12px',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <svg viewBox="0 0 52 52" fill="none" width="36" height="36">
              <path d="M4 26 L14 26 L18 14 L25 40 L30 18 L34 30 L38 26 L48 26"
                stroke="white" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <div style={{ fontSize: '28px', fontWeight: 800, color: '#1F2937', letterSpacing: '-1px' }}>
            Med<span style={{ color: '#7C3AED' }}>Beat</span>
          </div>
          <div style={{ fontSize: '14px', color: '#6B7280', marginTop: '4px' }}>
            Never miss a dose. Ever.
          </div>
        </div>

        {sent ? (
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '48px', marginBottom: '16px' }}>📬</div>
            <div style={{ fontSize: '18px', fontWeight: 700, marginBottom: '8px', color: '#1F2937' }}>
              Check your email
            </div>
            <div style={{ fontSize: '14px', color: '#6B7280', marginBottom: '24px' }}>
              We sent a magic link to <strong>{email}</strong>.<br/>
              Click it to sign in — no password needed.
            </div>
            <button
              onClick={() => setSent(false)}
              style={{
                background: '#F5F3FF', color: '#7C3AED', border: 'none',
                borderRadius: '50px', padding: '12px 28px',
                fontSize: '14px', fontWeight: 600, cursor: 'pointer',
              }}
            >
              Use a different email
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom: '16px' }}>
              <label style={{
                display: 'block', fontSize: '12px', fontWeight: 700,
                color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.6px',
                marginBottom: '8px',
              }}>
                Email address
              </label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                style={{
                  width: '100%', padding: '13px 15px',
                  border: '2px solid #E5E7EB', borderRadius: '10px',
                  fontSize: '15px', fontFamily: 'inherit', color: '#1F2937',
                  outline: 'none',
                }}
                onFocus={e => e.target.style.borderColor = '#7C3AED'}
                onBlur={e => e.target.style.borderColor = '#E5E7EB'}
              />
            </div>

            {error && (
              <div style={{ color: '#EF4444', fontSize: '13px', marginBottom: '12px' }}>
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              style={{
                width: '100%',
                background: loading ? '#C4B5FD' : 'linear-gradient(135deg, #7C3AED, #EC4899)',
                color: '#fff', border: 'none', borderRadius: '50px',
                padding: '15px', fontSize: '16px', fontWeight: 700,
                cursor: loading ? 'not-allowed' : 'pointer', fontFamily: 'inherit',
                boxShadow: '0 8px 24px rgba(124,58,237,0.35)',
              }}
            >
              {loading ? 'Sending...' : 'Send magic link →'}
            </button>

            <div style={{
              textAlign: 'center', fontSize: '12px', color: '#9CA3AF', marginTop: '16px',
            }}>
              No password. No spam. One click to sign in.
            </div>
          </form>
        )}

        <div style={{
          textAlign: 'center', fontSize: '11px', color: '#D1D5DB', marginTop: '28px',
        }}>
          © 2026 Expediator Inc.
        </div>
      </div>
    </div>
  )
}
