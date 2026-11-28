import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import MedBeatApp from '@/components/MedBeatApp'

export default async function AppPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/auth')

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  const isPro = profile?.plan === 'pro' &&
    profile?.subscription_status === 'active' &&
    (profile?.plan_expires_at ? new Date(profile.plan_expires_at) > new Date() : true)

  return <MedBeatApp user={user} profile={profile} isPro={isPro} />
}
