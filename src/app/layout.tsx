import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'MedBeat — Never miss a dose',
  description: 'Smart medicine reminders that stick. Track all your medicines, build adherence streaks, get low-stock alerts.',
  themeColor: '#7C3AED',
  openGraph: {
    title: 'MedBeat — Never miss a dose',
    description: 'Smart medicine reminders. Free to start, Pro for unlimited.',
    type: 'website',
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={inter.className}>{children}</body>
    </html>
  )
}
