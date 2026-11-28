export const dynamic = 'force-dynamic'

import { createClient } from '@/lib/supabase/server'
import { stripe, computePrice, PLAN_BASES, PERIOD_LABEL } from '@/lib/stripe'
import type { PlanName, BillingPeriod } from '@/lib/stripe'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await request.json().catch(() => ({}))
  const plan: PlanName = (['intermediate', 'pro', 'elite'].includes(body.plan) ? body.plan : 'intermediate') as PlanName
  const period: BillingPeriod = ([1, 3, 6, 12].includes(body.period) ? body.period : 1) as BillingPeriod

  const { data: profile } = await supabase
    .from('profiles')
    .select('stripe_customer_id')
    .eq('id', user.id)
    .single()

  let customerId = profile?.stripe_customer_id

  if (!customerId) {
    const customer = await stripe.customers.create({
      email: user.email,
      metadata: { supabase_user_id: user.id },
    })
    customerId = customer.id
    await supabase.from('profiles').update({ stripe_customer_id: customerId }).eq('id', user.id)
  }

  const { total, perMonth } = computePrice(plan, period)
  const planInfo = PLAN_BASES[plan]
  const intervalLabel = PERIOD_LABEL[period]

  const session = await stripe.checkout.sessions.create({
    customer: customerId,
    line_items: [{
      price_data: {
        currency: 'usd',
        product_data: {
          name: `MedBeat ${planInfo.name}`,
          description: `${planInfo.tagline} · Billed every ${intervalLabel}`,
          images: [],
        },
        recurring: { interval: 'month', interval_count: period },
        unit_amount: total,
      },
      quantity: 1,
    }],
    mode: 'subscription',
    success_url: `${process.env.NEXT_PUBLIC_APP_URL}/success?session_id={CHECKOUT_SESSION_ID}&plan=${plan}`,
    cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/pricing`,
    metadata: { supabase_user_id: user.id, plan, period: String(period) },
    subscription_data: {
      metadata: { supabase_user_id: user.id, plan, period: String(period) },
    },
    custom_text: {
      submit: { message: `$${(perMonth).toFixed(2)}/month · Billed as $${(total / 100).toFixed(2)} every ${intervalLabel}` },
    },
  })

  return NextResponse.json({ url: session.url })
}
