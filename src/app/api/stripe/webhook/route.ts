import { stripe } from '@/lib/stripe'
import { createServiceClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import Stripe from 'stripe'

export const runtime = 'nodejs'

export async function POST(request: Request) {
  const body = await request.text()
  const sig = request.headers.get('stripe-signature')!

  let event: Stripe.Event
  try {
    event = stripe.webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET!)
  } catch {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 })
  }

  const supabase = await createServiceClient()

  async function updateUser(userId: string, updates: Record<string, unknown>) {
    await supabase.from('profiles').update(updates).eq('id', userId)
  }

  switch (event.type) {
    case 'customer.subscription.created':
    case 'customer.subscription.updated': {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const sub = event.data.object as any
      const userId = sub.metadata?.supabase_user_id
      if (!userId) break
      const isActive = sub.status === 'active' || sub.status === 'trialing'
      const plan = sub.metadata?.plan || 'intermediate'
      await updateUser(userId, {
        plan: isActive ? plan : 'free',
        stripe_subscription_id: sub.id,
        subscription_status: sub.status,
        plan_expires_at: new Date(sub.current_period_end * 1000).toISOString(),
      })
      break
    }
    case 'customer.subscription.deleted': {
      const sub = event.data.object as Stripe.Subscription
      const userId = sub.metadata?.supabase_user_id
      if (!userId) break
      await updateUser(userId, {
        plan: 'free',
        subscription_status: 'canceled',
        plan_expires_at: null,
      })
      break
    }
    case 'invoice.payment_failed': {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const invoice = event.data.object as any
      const subId = typeof invoice.subscription === 'string'
        ? invoice.subscription
        : invoice.subscription?.id
      if (subId) {
        const sub = await stripe.subscriptions.retrieve(subId)
        const userId = sub.metadata?.supabase_user_id
        if (userId) await updateUser(userId, { subscription_status: 'past_due' })
      }
      break
    }
  }

  return NextResponse.json({ received: true })
}
