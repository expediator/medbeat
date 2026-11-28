import Stripe from 'stripe'

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2026-11-18.endive' as const,
})

export const PLANS = {
  free: {
    name: 'Free',
    price: 0,
    maxMedicines: 3,
    cloudSync: false,
    history: false,
    streaks: false,
    lowStockAlerts: false,
    pdfExport: false,
  },
  pro: {
    name: 'Pro',
    price: 100,          // $1.00 in cents
    interval: 'month' as const,
    intervalCount: 2,    // billed every 2 months
    maxMedicines: Infinity,
    cloudSync: true,
    history: true,
    streaks: true,
    lowStockAlerts: true,
    pdfExport: true,
  },
}
