import Stripe from 'stripe'

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2026-11-18.endive' as const,
})

export type PlanName = 'intermediate' | 'pro' | 'elite'
export type BillingPeriod = 1 | 3 | 6 | 12
export type PlanTier = 'free' | PlanName

export const PLAN_BASES: Record<PlanName, {
  name: string; badge: string; color: string
  cents: number; tagline: string; selling_point: string
}> = {
  intermediate: {
    name: 'Intermediate', badge: '🌱', color: '#2563EB',
    cents: 299,
    tagline: 'Complete daily tracking — everything most people need',
    selling_point: 'The full medicine tracking experience, no compromises',
  },
  pro: {
    name: 'Pro', badge: '⚡', color: '#7C3AED',
    cents: 499,
    tagline: 'For families, caregivers & data-driven people',
    selling_point: 'Share with family, track streaks, generate doctor reports',
  },
  elite: {
    name: 'Elite', badge: '👑', color: '#D97706',
    cents: 999,
    tagline: 'AI-powered · Safety-focused · Power users',
    selling_point: 'Interaction checks, AI timing, prescription scan, SMS alerts',
  },
}

export const DISCOUNTS: Record<BillingPeriod, number> = {
  1: 0, 3: 0.10, 6: 0.20, 12: 0.30,
}

export const PERIOD_LABEL: Record<BillingPeriod, string> = {
  1: '1 month', 3: '3 months', 6: '6 months', 12: '1 year',
}

export function computePrice(plan: PlanName, period: BillingPeriod) {
  const base = PLAN_BASES[plan].cents
  const full = base * period
  const total = Math.round(full * (1 - DISCOUNTS[period]))
  const perMonth = +(total / period / 100).toFixed(2)
  const savings = Math.round((full - total) / 100 * 100) / 100  // dollars saved
  return { total, perMonth, savings, fullPrice: +(full / 100).toFixed(2) }
}

export const PLAN_FEATURES: Record<PlanTier, { text: string; locked?: boolean }[]> = {
  free: [
    { text: '3 medicines max' },
    { text: 'Screen overlay + persistent notifications' },
    { text: 'Today schedule + dose logging' },
    { text: 'Single device — stored locally' },
  ],
  intermediate: [
    { text: 'Unlimited medicines — no cap, ever' },
    { text: 'Cloud sync across all your devices' },
    { text: '30-day full adherence history' },
    { text: 'Low-stock alerts + medicine notes' },
    { text: 'Multi-device access — phone, tablet, any browser' },
    { text: 'No ads, no limits' },
  ],
  pro: [
    { text: 'Everything in Intermediate' },
    { text: 'Streaks + visual adherence charts' },
    { text: 'One-tap PDF doctor report' },
    { text: 'Family sharing — add up to 2 people' },
    { text: '24h priority support' },
  ],
  elite: [
    { text: 'Everything in Pro' },
    { text: 'AI adaptive reminders — learns your schedule' },
    { text: 'Medicine interaction checker (NIH database)' },
    { text: 'Prescription scan — photo to auto-fill' },
    { text: 'Family sharing — up to 5 people' },
    { text: 'WhatsApp + SMS backup reminders' },
    { text: 'Early access to every new feature' },
  ],
}

export const FREE_MED_LIMIT = 3
export const FREE_TRIAL_DAYS = 60
