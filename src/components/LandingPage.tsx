'use client'

import { useRouter } from 'next/navigation'

export default function LandingPage() {
  const router = useRouter()

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(150deg, #3B0764 0%, #7C3AED 55%, #EC4899 100%)',
      display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      padding: '48px 28px', textAlign: 'center', gap: 0,
    }}>
      {/* Logo */}
      <div style={{ marginBottom: '40px' }}>
        <div style={{
          width: '88px', height: '88px',
          background: 'rgba(255,255,255,0.14)',
          border: '1px solid rgba(255,255,255,0.25)',
          borderRadius: '26px', display: 'flex', alignItems: 'center',
          justifyContent: 'center', margin: '0 auto 18px',
          backdropFilter: 'blur(8px)',
        }}>
          <svg viewBox="0 0 52 52" fill="none" width="52" height="52">
            <path d="M4 26 L14 26 L18 14 L25 40 L30 18 L34 30 L38 26 L48 26"
              stroke="white" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </div>
        <div style={{ fontSize: '40px', fontWeight: 800, color: '#fff', letterSpacing: '-1.5px' }}>
          Med<span style={{ color: '#FCA5A5' }}>Beat</span>
        </div>
      </div>

      <div style={{ fontSize: '20px', fontWeight: 500, color: 'rgba(255,255,255,0.9)', marginBottom: '6px' }}>
        Never miss a dose. Ever.
      </div>
      <div style={{ fontSize: '14px', color: 'rgba(255,255,255,0.55)', marginBottom: '48px' }}>
        Smart medicine reminders that stick.
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', width: '100%', maxWidth: '300px', margin: '0 auto 44px' }}>
        {['⏰ Reminders that won\'t let you forget', '💊 Track all your medicines in one place', '📊 Streaks, logs & adherence stats', '📅 Automatic supply end-date calculator'].map(f => (
          <div key={f} style={{
            background: 'rgba(255,255,255,0.11)',
            border: '1px solid rgba(255,255,255,0.18)',
            borderRadius: '50px', padding: '11px 20px',
            color: '#fff', fontSize: '14px',
            display: 'flex', alignItems: 'center', gap: '10px',
            backdropFilter: 'blur(6px)',
          }}>{f}</div>
        ))}
      </div>

      <button
        onClick={() => router.push('/auth')}
        style={{
          background: '#fff', color: '#7C3AED', border: 'none', borderRadius: '50px',
          padding: '17px 56px', fontSize: '16px', fontWeight: 700,
          cursor: 'pointer', boxShadow: '0 8px 32px rgba(0,0,0,0.22)',
          width: '100%', maxWidth: '300px', fontFamily: 'inherit',
        }}
      >
        Get Started →
      </button>

      <div style={{ marginTop: '20px', fontSize: '13px', color: 'rgba(255,255,255,0.6)' }}>
        Free to start · No credit card required
      </div>

      <div style={{ marginTop: '24px', fontSize: '11px', color: 'rgba(255,255,255,0.3)' }}>
        © 2026 Expediator Inc. All rights reserved.
      </div>
    </div>
  )
}
