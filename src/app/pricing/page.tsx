'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  PLAN_BASES, PLAN_FEATURES, computePrice, DISCOUNTS,
} from '@/lib/stripe-config'
import type { PlanName, BillingPeriod } from '@/lib/stripe-config'

const PERIODS: BillingPeriod[] = [1, 3, 6, 12]
const PERIOD_UI: Record<BillingPeriod, string> = { 1: '1 mo', 3: '3 mo', 6: '6 mo', 12: '1 yr' }

export default function PricingPage() {
  const router = useRouter()
  const [period, setPeriod] = useState<BillingPeriod>(1)
  const [loading, setLoading] = useState<PlanName | null>(null)

  async function handleUpgrade(plan: PlanName) {
    setLoading(plan)
    const res = await fetch('/api/stripe/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ plan, period }),
    })
    const data = await res.json()
    if (data.error === 'Unauthorized') { router.push('/auth'); return }
    if (data.url) window.location.href = data.url
    else setLoading(null)
  }

  const discountPct = Math.round(DISCOUNTS[period] * 100)

  return (
    <div style={{
      minHeight: '100vh', background: '#F9FAFB',
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      padding: '48px 20px 80px', fontFamily: 'Inter, sans-serif',
    }}>
      {/* Back */}
      <div style={{ width: '100%', maxWidth: '480px', marginBottom: '20px' }}>
        <button onClick={() => router.back()} style={{
          background: '#F5F3FF', border: 'none', borderRadius: '12px',
          padding: '8px 16px', fontSize: '14px', color: '#7C3AED', fontWeight: 600,
          cursor: 'pointer',
        }}>← Back</button>
      </div>

      <div style={{ width: '100%', maxWidth: '480px' }}>
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '28px' }}>
          <div style={{ fontSize: '30px', fontWeight: 800, color: '#1F2937', letterSpacing: '-1px', marginBottom: '6px' }}>
            Choose your plan
          </div>
          <div style={{ fontSize: '14px', color: '#6B7280' }}>
            Start free for 2 months — no credit card required
          </div>
        </div>

        {/* Billing period toggle */}
        <div style={{
          background: '#E5E7EB', borderRadius: '14px', padding: '4px',
          display: 'flex', marginBottom: '24px',
        }}>
          {PERIODS.map(p => {
            const disc = Math.round(DISCOUNTS[p] * 100)
            return (
              <button key={p} onClick={() => setPeriod(p)} style={{
                flex: 1, background: period === p ? '#fff' : 'transparent',
                border: 'none', borderRadius: '11px', padding: '8px 4px',
                cursor: 'pointer', transition: 'all .15s',
                boxShadow: period === p ? '0 1px 6px rgba(0,0,0,.1)' : 'none',
              }}>
                <div style={{ fontSize: '12px', fontWeight: 700, color: period === p ? '#1F2937' : '#6B7280' }}>
                  {PERIOD_UI[p]}
                </div>
                {disc > 0 && (
                  <div style={{ fontSize: '10px', fontWeight: 700, color: '#10B981' }}>
                    -{disc}%
                  </div>
                )}
              </button>
            )
          })}
        </div>

        {discountPct > 0 && (
          <div style={{
            background: '#DCFCE7', border: '1px solid #BBF7D0',
            borderRadius: '10px', padding: '10px 14px', marginBottom: '20px',
            fontSize: '13px', color: '#14532D', fontWeight: 600, textAlign: 'center',
          }}>
            🎉 You save {discountPct}% by paying upfront — the more months, the bigger the discount
          </div>
        )}

        {/* Free trial card */}
        <div style={{
          background: '#fff', borderRadius: '20px', padding: '24px',
          boxShadow: '0 4px 24px rgba(0,0,0,0.07)', marginBottom: '14px',
          border: '2px solid #E5E7EB',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '14px' }}>
            <div>
              <div style={{ fontSize: '11px', fontWeight: 700, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '4px' }}>
                Free Trial
              </div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px' }}>
                <span style={{ fontSize: '30px', fontWeight: 900, color: '#1F2937' }}>$0</span>
                <span style={{ fontSize: '13px', color: '#6B7280' }}>/ 2 months</span>
              </div>
            </div>
            <span style={{ fontSize: '28px' }}>⏳</span>
          </div>
          <div style={{ fontSize: '12px', color: '#EF4444', fontWeight: 600, marginBottom: '12px' }}>
            Then choose a paid plan or lose access
          </div>
          {PLAN_FEATURES.free.map(f => (
            <div key={f.text} style={{ fontSize: '13px', color: '#6B7280', padding: '3px 0', display: 'flex', gap: '7px' }}>
              <span>•</span> {f.text}
            </div>
          ))}
          <button
            onClick={() => router.push('/app')}
            style={{
              width: '100%', background: '#F5F3FF', color: '#7C3AED',
              border: '2px solid #DDD6FE', borderRadius: '12px', padding: '12px',
              fontSize: '14px', fontWeight: 700, cursor: 'pointer', marginTop: '16px',
            }}
          >
            Start free →
          </button>
        </div>

        {/* Paid plan cards */}
        {(Object.entries(PLAN_BASES) as [PlanName, typeof PLAN_BASES[PlanName]][]).map(([plan, info]) => {
          const { total, perMonth, savings } = computePrice(plan, period)
          const isElite = plan === 'elite'
          const isPro = plan === 'pro'

          return (
            <div key={plan} style={{
              background: isPro
                ? 'linear-gradient(145deg, #3B0764, #7C3AED)'
                : isElite
                  ? 'linear-gradient(145deg, #78350F, #D97706)'
                  : '#fff',
              borderRadius: '20px', padding: '24px',
              boxShadow: (isPro || isElite) ? `0 10px 40px ${info.color}50` : '0 4px 24px rgba(0,0,0,0.07)',
              marginBottom: '14px',
              border: (isPro || isElite) ? '2px solid transparent' : '2px solid #E5E7EB',
              position: 'relative', overflow: 'hidden',
            }}>
              {isPro && (
                <div style={{
                  position: 'absolute', top: '14px', right: '14px',
                  background: '#FCA5A5', color: '#7C1D1D',
                  borderRadius: '50px', padding: '3px 10px',
                  fontSize: '10px', fontWeight: 700,
                }}>MOST POPULAR</div>
              )}
              {isElite && (
                <div style={{
                  position: 'absolute', top: '14px', right: '14px',
                  background: '#FDE68A', color: '#78350F',
                  borderRadius: '50px', padding: '3px 10px',
                  fontSize: '10px', fontWeight: 700,
                }}>BEST VALUE</div>
              )}

              <div style={{ marginBottom: '14px' }}>
                <div style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '1px', textTransform: 'uppercase', marginBottom: '4px',
                  color: (isPro || isElite) ? 'rgba(255,255,255,.65)' : '#6B7280' }}>
                  {info.badge} {info.name}
                </div>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px' }}>
                  <span style={{ fontSize: '34px', fontWeight: 900, color: (isPro || isElite) ? '#fff' : info.color }}>
                    ${perMonth.toFixed(2)}
                  </span>
                  <span style={{ fontSize: '13px', color: (isPro || isElite) ? 'rgba(255,255,255,.6)' : '#6B7280' }}>/month</span>
                </div>
                {period > 1 && (
                  <div style={{ fontSize: '12px', marginTop: '2px', color: (isPro || isElite) ? 'rgba(255,255,255,.55)' : '#9CA3AF' }}>
                    Billed ${(total / 100).toFixed(2)} every {PERIOD_UI[period]}
                    {savings > 0 && <span style={{ color: '#10B981', fontWeight: 700 }}> · Save ${savings.toFixed(2)}</span>}
                  </div>
                )}
                <div style={{ fontSize: '12px', marginTop: '4px', color: (isPro || isElite) ? 'rgba(255,255,255,.5)' : '#9CA3AF' }}>
                  {info.tagline}
                </div>
              </div>

              {PLAN_FEATURES[plan].map(f => (
                <div key={f.text} style={{
                  fontSize: '13px', padding: '4px 0',
                  color: (isPro || isElite) ? 'rgba(255,255,255,.85)' : '#374151',
                  display: 'flex', gap: '7px', alignItems: 'flex-start',
                }}>
                  <span style={{ color: (isPro || isElite) ? '#86EFAC' : '#10B981', flexShrink: 0 }}>✓</span>
                  {f.text}
                </div>
              ))}

              {plan === 'intermediate' && (
                <div style={{
                  background: '#EFF6FF', borderRadius: '8px', padding: '8px 12px',
                  marginTop: '12px', fontSize: '12px', color: '#1D4ED8', fontWeight: 600,
                }}>
                  ✅ {info.selling_point}
                </div>
              )}

              <button
                onClick={() => handleUpgrade(plan)}
                disabled={loading === plan}
                style={{
                  width: '100%', marginTop: '14px',
                  background: (isPro || isElite) ? '#fff' : info.color,
                  color: (isPro || isElite) ? info.color : '#fff',
                  border: 'none', borderRadius: '12px', padding: '14px',
                  fontSize: '15px', fontWeight: 800, cursor: loading === plan ? 'not-allowed' : 'pointer',
                  opacity: loading && loading !== plan ? 0.6 : 1,
                  boxShadow: (isPro || isElite) ? '0 4px 16px rgba(0,0,0,.2)' : 'none',
                }}
              >
                {loading === plan ? 'Redirecting...' : `Start ${info.name} →`}
              </button>
            </div>
          )
        })}

        {/* Discount ladder explainer */}
        <div style={{
          background: '#fff', borderRadius: '16px', padding: '20px',
          boxShadow: '0 2px 12px rgba(0,0,0,.06)', marginBottom: '20px',
        }}>
          <div style={{ fontSize: '14px', fontWeight: 700, color: '#1F2937', marginBottom: '12px' }}>
            💸 Pay upfront, save more
          </div>
          {([
            ['1 month',   '0%  off', 'Pay as you go'],
            ['3 months', '10% off', 'Good start'],
            ['6 months', '20% off', 'Smart choice'],
            ['1 year',   '30% off', 'Best deal'],
          ] as const).map(([period, disc, label]) => (
            <div key={period} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', padding: '5px 0', borderBottom: '1px solid #F3F4F6' }}>
              <span style={{ color: '#374151' }}>{period}</span>
              <span style={{ color: '#10B981', fontWeight: 700 }}>{disc}</span>
              <span style={{ color: '#9CA3AF' }}>{label}</span>
            </div>
          ))}
        </div>

        <div style={{ textAlign: 'center', fontSize: '12px', color: '#9CA3AF' }}>
          Secure checkout via Stripe · Cancel anytime · No hidden fees<br />
          Questions? akshanshyadav26220.dpskln@gmail.com
        </div>
      </div>
    </div>
  )
}
