import Stripe from 'stripe'

// Re-export everything from client-safe config
export * from './stripe-config'

// Server-only: Stripe SDK instance (never import this in 'use client' files)
export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2026-11-18.endive' as const,
})
