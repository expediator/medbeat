import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import MedBeatApp from '@/components/MedBeatApp'
import { FREE_TRIAL_DAYS } from '@/lib/stripe'
import type { PlanTier } from '@/lib/stripe'

export default async function AppPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/auth')

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  const rawPlan = profile?.plan || 'free'
  const subStatus = profile?.subscription_status
  const expiresAt = profile?.plan_expires_at

  const isActive = subStatus === 'active' || subStatus === 'trialing'
  const notExpired = expiresAt ? new Date(expiresAt) > new Date() : true

  const planTier: PlanTier =
    (rawPlan === 'elite'        && isActive && notExpired) ? 'elite' :
    (rawPlan === 'pro'          && isActive && notExpired) ? 'pro' :
    (rawPlan === 'intermediate' && isActive && notExpired) ? 'intermediate' :
    'free'

  // Trial: starts the moment a profile row exists (created on first sign-in via trigger)
  const trialStart = profile?.trial_started_at
    ? new Date(profile.trial_started_at)
    : new Date()
  const daysSinceSignup = Math.floor((Date.now() - trialStart.getTime()) / 86_400_000)
  const trialDaysLeft = Math.max(0, FREE_TRIAL_DAYS - daysSinceSignup)
  const isTrialExpired = planTier === 'free' && daysSinceSignup >= FREE_TRIAL_DAYS

  return (
    <MedBeatApp
      user={user}
      profile={profile}
      planTier={planTier}
      trialDaysLeft={trialDaysLeft}
      isTrialExpired={isTrialExpired}
    />
  )
}
