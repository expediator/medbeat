'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function PricingPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)

  async function handleUpgrade() {
    setLoading(true)
    const res = await fetch('/api/stripe/checkout', { method: 'POST' })
    const data = await res.json()
    if (data.error === 'Unauthorized') { router.push('/auth'); return }
    if (data.url) window.location.href = data.url
    else setLoading(false)
  }

  return (
    <div style={{
      minHeight: '100vh', background: '#F9FAFB',
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      padding: '48px 24px',
    }}>
      {/* Back */}
      <div style={{ width: '100%', maxWidth: '480px', marginBottom: '24px' }}>
        <button onClick={() => router.back()} style={{
          background: '#F5F3FF', border: 'none', borderRadius: '12px',
          padding: '8px 16px', fontSize: '14px', color: '#7C3AED', fontWeight: 600,
          cursor: 'pointer', fontFamily: 'inherit',
        }}>← Back</button>
      </div>

      <div style={{ width: '100%', maxWidth: '480px' }}>
        <div style={{ textAlign: 'center', marginBottom: '36px' }}>
          <div style={{ fontSize: '32px', fontWeight: 800, color: '#1F2937', letterSpacing: '-1px', marginBottom: '8px' }}>
            Simple pricing
          </div>
          <div style={{ fontSize: '15px', color: '#6B7280' }}>
            Free forever for the basics. Pro for serious tracking.
          </div>
        </div>

        {/* Free card */}
        <div style={{
          background: '#fff', borderRadius: '20px', padding: '28px',
          boxShadow: '0 4px 24px rgba(0,0,0,0.07)', marginBottom: '16px',
          border: '2px solid #E5E7EB',
        }}>
          <div style={{ fontSize: '12px', fontWeight: 700, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '8px' }}>Free</div>
          <div style={{ fontSize: '36px', fontWeight: 900, color: '#1F2937', marginBottom: '4px' }}>$0</div>
          <div style={{ fontSize: '13px', color: '#6B7280', marginBottom: '24px' }}>forever</div>
          {[
            '✅ Up to 3 medicines',
            '✅ Morning, afternoon, night reminders',
            '✅ Today\'s schedule + logging',
            '✅ Today\'s adherence %',
            '❌ Cloud sync (single device only)',
            '❌ Adherence history (7-day, 30-day)',
            '❌ Streak counter',
            '❌ Low-stock alerts',
            '❌ PDF export',
          ].map(f => (
            <div key={f} style={{ fontSize: '14px', color: f.startsWith('❌') ? '#9CA3AF' : '#1F2937', padding: '5px 0' }}>
              {f}
            </div>
          ))}
        </div>

        {/* Pro card */}
        <div style={{
          background: 'linear-gradient(135deg, #5B21B6, #7C3AED)',
          borderRadius: '20px', padding: '28px',
          boxShadow: '0 8px 40px rgba(124,58,237,0.35)',
          border: '2px solid transparent',
          position: 'relative', overflow: 'hidden',
        }}>
          <div style={{
            position: 'absolute', top: '16px', right: '16px',
            background: '#FCA5A5', color: '#7C1D1D',
            borderRadius: '50px', padding: '3px 10px',
            fontSize: '11px', fontWeight: 700,
          }}>EARLY BIRD</div>

          <div style={{ fontSize: '12px', fontWeight: 700, color: 'rgba(255,255,255,.6)', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '8px' }}>Pro</div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px', marginBottom: '4px' }}>
            <span style={{ fontSize: '36px', fontWeight: 900, color: '#fff' }}>$1</span>
            <span style={{ fontSize: '14px', color: 'rgba(255,255,255,.7)' }}>/ 2 months</span>
          </div>
          <div style={{ fontSize: '13px', color: 'rgba(255,255,255,.55)', marginBottom: '4px' }}>
            ~$0.50/month · locked in forever
          </div>
          <div style={{ fontSize: '12px', color: '#FCA5A5', marginBottom: '24px' }}>
            Price increases for new users after Update 1
          </div>

          {[
            '✅ Unlimited medicines',
            '✅ Cloud sync — access on any device',
            '✅ 7-day + 30-day adherence history',
            '✅ Streak counter',
            '✅ Low-stock alerts (< 5 days)',
            '✅ Notes per medicine',
            '✅ PDF export report',
            '✅ Everything in Free, forever',
          ].map(f => (
            <div key={f} style={{ fontSize: '14px', color: 'rgba(255,255,255,.9)', padding: '5px 0' }}>
              {f}
            </div>
          ))}

          <button
            onClick={handleUpgrade}
            disabled={loading}
            style={{
              width: '100%', background: '#fff', color: '#7C3AED',
              border: 'none', borderRadius: '50px', padding: '16px',
              fontSize: '16px', fontWeight: 800, cursor: loading ? 'not-allowed' : 'pointer',
              fontFamily: 'inherit', marginTop: '24px',
              boxShadow: '0 4px 16px rgba(0,0,0,0.2)',
            }}
          >
            {loading ? 'Redirecting to checkout...' : 'Upgrade to Pro →'}
          </button>

          <div style={{ textAlign: 'center', fontSize: '12px', color: 'rgba(255,255,255,.5)', marginTop: '12px' }}>
            Secure checkout via Stripe · Cancel anytime
          </div>
        </div>

        <div style={{ textAlign: 'center', fontSize: '13px', color: '#9CA3AF', marginTop: '24px' }}>
          Questions? Email akshanshyadav26220.dpskln@gmail.com
        </div>
      </div>
    </div>
  )
}
