import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'

export default async function SuccessPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth')

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(150deg, #064E3B 0%, #10B981 100%)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: '24px',
    }}>
      <div style={{
        background: '#fff', borderRadius: '28px', padding: '40px 32px',
        width: '100%', maxWidth: '400px', textAlign: 'center',
        boxShadow: '0 20px 60px rgba(0,0,0,0.2)',
      }}>
        <div style={{ fontSize: '64px', marginBottom: '20px' }}>🎉</div>
        <div style={{ fontSize: '26px', fontWeight: 800, color: '#1F2937', marginBottom: '12px' }}>
          Welcome to Pro!
        </div>
        <div style={{ fontSize: '15px', color: '#6B7280', marginBottom: '8px' }}>
          Your subscription is active. You now have:
        </div>
        <div style={{
          background: '#F0FDF4', borderRadius: '14px', padding: '20px',
          margin: '20px 0', textAlign: 'left',
        }}>
          {['Unlimited medicines', 'Cloud sync across all devices', '7-day + 30-day history', 'Streak counter', 'Low-stock alerts', 'PDF export'].map(f => (
            <div key={f} style={{ fontSize: '14px', color: '#065F46', padding: '4px 0' }}>
              ✅ {f}
            </div>
          ))}
        </div>
        <div style={{ fontSize: '13px', color: '#10B981', fontWeight: 600, marginBottom: '24px' }}>
          Early-bird price of $1/2 months is locked in for life.
        </div>
        <Link href="/app" style={{
          display: 'block', background: 'linear-gradient(135deg, #7C3AED, #EC4899)',
          color: '#fff', borderRadius: '50px', padding: '15px',
          fontSize: '16px', fontWeight: 700, textDecoration: 'none',
          boxShadow: '0 8px 24px rgba(124,58,237,0.35)',
        }}>
          Open MedBeat →
        </Link>
        <div style={{ fontSize: '11px', color: '#9CA3AF', marginTop: '20px' }}>
          © 2026 Expediator Inc.
        </div>
      </div>
    </div>
  )
}
