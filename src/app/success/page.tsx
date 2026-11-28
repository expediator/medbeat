import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { PLAN_BASES, PLAN_FEATURES } from '@/lib/stripe'
import type { PlanName } from '@/lib/stripe'
import Link from 'next/link'

export default async function SuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ plan?: string }>
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth')

  const params = await searchParams
  const plan = (['intermediate', 'pro', 'elite'].includes(params.plan || '')
    ? params.plan
    : 'intermediate') as PlanName

  const planInfo = PLAN_BASES[plan]
  const features = PLAN_FEATURES[plan]

  const gradients: Record<PlanName, string> = {
    intermediate: 'linear-gradient(150deg, #1E3A8A 0%, #2563EB 100%)',
    pro:          'linear-gradient(150deg, #3B0764 0%, #7C3AED 100%)',
    elite:        'linear-gradient(150deg, #78350F 0%, #D97706 100%)',
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: gradients[plan],
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: '24px',
    }}>
      <div style={{
        background: '#fff', borderRadius: '28px', padding: '40px 32px',
        width: '100%', maxWidth: '400px', textAlign: 'center',
        boxShadow: '0 20px 60px rgba(0,0,0,0.25)',
      }}>
        <div style={{ fontSize: '64px', marginBottom: '8px' }}>{planInfo.badge}</div>
        <div style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '1px', color: planInfo.color, textTransform: 'uppercase', marginBottom: '8px' }}>
          {planInfo.name} Activated
        </div>
        <div style={{ fontSize: '24px', fontWeight: 800, color: '#1F2937', marginBottom: '8px' }}>
          You&apos;re all set!
        </div>
        <div style={{ fontSize: '14px', color: '#6B7280', marginBottom: '20px' }}>
          {planInfo.tagline}
        </div>

        <div style={{
          background: '#F9FAFB', borderRadius: '14px', padding: '20px',
          margin: '0 0 24px', textAlign: 'left',
        }}>
          <div style={{ fontSize: '12px', fontWeight: 700, color: '#6B7280', marginBottom: '10px', textTransform: 'uppercase', letterSpacing: '.5px' }}>
            Your features
          </div>
          {features.map(f => (
            <div key={f.text} style={{ fontSize: '14px', color: '#1F2937', padding: '4px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ color: planInfo.color }}>✓</span> {f.text}
            </div>
          ))}
        </div>

        <Link href="/app" style={{
          display: 'block',
          background: `linear-gradient(135deg, ${planInfo.color}, #EC4899)`,
          color: '#fff', borderRadius: '50px', padding: '15px',
          fontSize: '16px', fontWeight: 700, textDecoration: 'none',
          boxShadow: '0 8px 24px rgba(0,0,0,0.2)',
          marginBottom: '12px',
        }}>
          Open MedBeat →
        </Link>

        <div style={{ fontSize: '11px', color: '#9CA3AF' }}>
          © 2026 Expediator Inc. · Secure payments by Stripe
        </div>
      </div>
    </div>
  )
}
