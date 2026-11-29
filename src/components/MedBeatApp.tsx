'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'
import { User } from '@supabase/supabase-js'
import { useRouter } from 'next/navigation'

// ─── Notification preference modal ──────────────────────
type NotifPref = 'overlay' | 'notification'

function NotifPreferenceModal({ onChoose }: { onChoose: (p: NotifPref) => void }) {
  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,.65)',
      backdropFilter: 'blur(8px)', display: 'flex', alignItems: 'flex-end',
      justifyContent: 'center', zIndex: 10000, padding: '20px',
    }}>
      <div style={{
        background: '#fff', borderRadius: '28px', padding: '32px 24px 28px',
        width: '100%', maxWidth: '440px',
        boxShadow: '0 -8px 60px rgba(0,0,0,.25)',
        animation: 'slideUp .3s ease',
      }}>
        <style>{`@keyframes slideUp{from{transform:translateY(80px);opacity:0}to{transform:translateY(0);opacity:1}}`}</style>

        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <div style={{ fontSize: '44px', marginBottom: '8px' }}>🔔</div>
          <div style={{ fontSize: '20px', fontWeight: 800, color: '#1F2937' }}>
            How should we remind you?
          </div>
          <div style={{ fontSize: '13px', color: '#6B7280', marginTop: '6px' }}>
            Choose how MedBeat notifies you when it&apos;s medicine time
          </div>
        </div>

        {/* Option A: Screen Overlay */}
        <button onClick={() => onChoose('overlay')} style={{
          display: 'flex', alignItems: 'flex-start', gap: '14px',
          width: '100%', background: '#F5F3FF', border: '2px solid #DDD6FE',
          borderRadius: '18px', padding: '18px 16px', marginBottom: '12px',
          cursor: 'pointer', textAlign: 'left', fontFamily: 'inherit',
        }}>
          <span style={{ fontSize: '30px', flexShrink: 0, marginTop: '2px' }}>🖥️</span>
          <div>
            <div style={{ fontSize: '15px', fontWeight: 800, color: '#5B21B6', marginBottom: '4px' }}>
              Screen Overlay
            </div>
            <div style={{ fontSize: '12px', color: '#6B7280', lineHeight: '1.5' }}>
              Live countdown banner stays <strong>on screen</strong> while app is open.
              Works instantly — no extra permissions needed.
            </div>
            <div style={{
              display: 'inline-flex', alignItems: 'center', gap: '4px',
              background: '#FEF3C7', borderRadius: '6px', padding: '3px 8px',
              marginTop: '8px', fontSize: '11px', fontWeight: 600, color: '#92400E',
            }}>
              🔋 Slightly more battery use
            </div>
          </div>
        </button>

        {/* Option B: Persistent Notification */}
        <button onClick={async () => {
          const perm = await Notification.requestPermission()
          if (perm === 'granted') {
            onChoose('notification')
          } else {
            // Browser denied — fall back gracefully to overlay
            alert('Notification permission denied. Switching to screen overlay mode instead.')
            onChoose('overlay')
          }
        }} style={{
          display: 'flex', alignItems: 'flex-start', gap: '14px',
          width: '100%', background: '#F0FDF4', border: '2px solid #BBF7D0',
          borderRadius: '18px', padding: '18px 16px', marginBottom: '20px',
          cursor: 'pointer', textAlign: 'left', fontFamily: 'inherit',
        }}>
          <span style={{ fontSize: '30px', flexShrink: 0, marginTop: '2px' }}>🔔</span>
          <div>
            <div style={{ fontSize: '15px', fontWeight: 800, color: '#065F46', marginBottom: '4px' }}>
              Persistent Notification
            </div>
            <div style={{ fontSize: '12px', color: '#6B7280', lineHeight: '1.5' }}>
              System notification appears at medicine time and <strong>stays until you dismiss it</strong>.
              Works even when app is in background or screen is off.
            </div>
            <div style={{
              display: 'inline-flex', alignItems: 'center', gap: '4px',
              background: '#DCFCE7', borderRadius: '6px', padding: '3px 8px',
              marginTop: '8px', fontSize: '11px', fontWeight: 600, color: '#14532D',
            }}>
              ⚡ Battery efficient
            </div>
          </div>
        </button>

        <div style={{ fontSize: '11px', color: '#9CA3AF', textAlign: 'center' }}>
          You can change this in settings anytime
        </div>
      </div>
    </div>
  )
}

// ─── Next-medicine countdown banner ─────────────────────
function NextMedBanner({ medicines, logs }: { medicines: Medicine[]; logs: DoseLog[] }) {
  const [now, setNow] = useState(new Date())

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(t)
  }, [])

  const DAY_MAP_L = ['sun','mon','tue','wed','thu','fri','sat']
  const todayKey = DAY_MAP_L[now.getDay()]
  const today = now.toISOString().split('T')[0]
  const nowMins = now.getHours() * 60 + now.getMinutes()

  // Find next pending dose today
  let next: { med: Medicine; time: string; minsAway: number } | null = null
  for (const med of medicines.filter(m => m.active)) {
    if (!med.days.includes(todayKey)) continue
    for (const time of med.times) {
      const [hh, mm] = time.split(':').map(Number)
      const slotMins = hh * 60 + mm
      const diff = slotMins - nowMins
      if (diff > 0) {
        const logged = logs.find(l => l.medicineId === med.id && l.date === today && l.time === time)
        if (!logged && (!next || diff < next.minsAway)) {
          next = { med, time, minsAway: diff }
        }
      }
    }
  }

  if (!next) return null

  const h = Math.floor(next.minsAway / 60)
  const m = next.minsAway % 60
  const countdownStr = h > 0 ? `${h}h ${m}m` : `${m}m`
  const isUrgent = next.minsAway <= 15

  return (
    <div style={{
      position: 'fixed', top: 0, left: '50%', transform: 'translateX(-50%)',
      width: '100%', maxWidth: '480px', zIndex: 200,
      background: isUrgent
        ? 'linear-gradient(90deg, #DC2626, #EF4444)'
        : 'linear-gradient(90deg, #5B21B6, #7C3AED)',
      padding: '10px 18px',
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      boxShadow: '0 2px 12px rgba(0,0,0,0.25)',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <span style={{ fontSize: '18px' }}>{isUrgent ? '⏰' : '💊'}</span>
        <div>
          <div style={{ fontSize: '12px', color: 'rgba(255,255,255,.7)', fontWeight: 600 }}>
            {isUrgent ? 'COMING UP SOON' : 'NEXT DOSE'}
          </div>
          <div style={{ fontSize: '14px', fontWeight: 700, color: '#fff' }}>
            {next.med.name}
          </div>
        </div>
      </div>
      <div style={{ textAlign: 'right' }}>
        <div style={{
          fontSize: '20px', fontWeight: 900, color: '#fff',
          fontVariantNumeric: 'tabular-nums',
        }}>
          {countdownStr}
        </div>
        <div style={{ fontSize: '11px', color: 'rgba(255,255,255,.65)' }}>
          {(() => {
            const [hh, mm] = next!.time.split(':').map(Number)
            return `${hh % 12 || 12}:${String(mm).padStart(2,'0')} ${hh < 12 ? 'AM' : 'PM'}`
          })()}
        </div>
      </div>
    </div>
  )
}

// ─── Types ──────────────────────────────────────────────
interface Medicine {
  id: string
  name: string
  nickname: string
  category: string
  count: number
  consumed: number
  days: string[]
  times: string[]
  description: string
  active: boolean
  createdAt: string
}

interface DoseLog {
  medicineId: string
  date: string
  time: string
  status: 'took' | 'skipped'
  loggedAt: string
}

interface Profile {
  id: string
  name?: string
  timezone?: string
  plan?: string
  subscription_status?: string
  plan_expires_at?: string
}

import type { PlanTier } from '@/lib/stripe-config'

interface Props {
  user: User
  profile: Profile | null
  planTier: PlanTier
  trialDaysLeft: number
  isTrialExpired: boolean
}

import { FREE_MED_LIMIT } from '@/lib/stripe-config'
const CAT_EMOJI: Record<string, string> = {
  supplement: '🌿', multivitamin: '💊', antibiotic: '🧬',
  painkiller: '🩹', chronic: '❤️', other: '📦',
}
const CAT_COLOR: Record<string, string> = {
  supplement: '#10B981', multivitamin: '#6366F1', antibiotic: '#EF4444',
  painkiller: '#F59E0B', chronic: '#EC4899', other: '#8B5CF6',
}
const DAY_MAP = ['sun','mon','tue','wed','thu','fri','sat']
const MONS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
const DAYS_FULL = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday']

function dateStr(d: Date) { return d.toISOString().split('T')[0] }
function fmtTime(t: string) {
  const [h, m] = t.split(':').map(Number)
  return `${h % 12 || 12}:${String(m).padStart(2,'0')} ${h < 12 ? 'AM' : 'PM'}`
}

// ─── Main App ───────────────────────────────────────────
const TIER_BADGE: Record<PlanTier, string> = {
  free: '', intermediate: 'INTERMEDIATE', pro: 'PRO', elite: 'ELITE 👑',
}
const TIER_COLOR: Record<PlanTier, string> = {
  free: '', intermediate: '#93C5FD', pro: '#FCA5A5', elite: '#FDE68A',
}

export default function MedBeatApp({ user, profile, planTier, trialDaysLeft, isTrialExpired }: Props) {
  const router = useRouter()
  const supabase = createClient()

  const canCloudSync = planTier !== 'free'
  const canHistory = canCloudSync
  const canStreaks = planTier === 'pro' || planTier === 'elite'
  const canElite = planTier === 'elite'

  const [page, setPage] = useState<'dashboard'|'add-medicine'>('dashboard')
  const [tab, setTab] = useState<'today'|'medicines'|'stats'>('today')
  const [medicines, setMedicines] = useState<Medicine[]>([])
  const [logs, setLogs] = useState<DoseLog[]>([])
  const [toast, setToast] = useState('')
  const [toastVisible, setToastVisible] = useState(false)
  const [notif, setNotif] = useState<{med: Medicine, time: string, date: string} | null>(null)
  const [showProModal, setShowProModal] = useState(false)
  const [notifPref, setNotifPref] = useState<NotifPref | null>(null)
  const [showNotifPrefModal, setShowNotifPrefModal] = useState(false)
  const swRef = useRef<ServiceWorkerRegistration | null>(null)

  // Add medicine form state
  const [mName, setMName] = useState('')
  const [mNick, setMNick] = useState('')
  const [mCat, setMCat] = useState('supplement')
  const [mCount, setMCount] = useState('')
  const [mDesc, setMDesc] = useState('')
  const [mDays, setMDays] = useState(['mon','tue','wed','thu','fri','sat','sun'])
  const [mSlots, setMSlots] = useState({ morning: true, afternoon: false, night: false })
  const [mTimes, setMTimes] = useState({ morning: '08:00', afternoon: '14:00', night: '21:00' })
  const [addErr, setAddErr] = useState('')
  const loopRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // ── Notification preference init ─────────────────────
  useEffect(() => {
    const saved = localStorage.getItem('medbeat_notif_pref') as NotifPref | null
    if (saved === 'overlay' || saved === 'notification') {
      setNotifPref(saved)
    } else {
      setShowNotifPrefModal(true)
    }
  }, [])

  function handleNotifPrefChosen(pref: NotifPref) {
    localStorage.setItem('medbeat_notif_pref', pref)
    setNotifPref(pref)
    setShowNotifPrefModal(false)
  }

  // ── Service Worker registration + dose scheduling ────
  useEffect(() => {
    if (notifPref !== 'notification') return
    if (!('serviceWorker' in navigator)) return

    async function registerAndSchedule() {
      try {
        const reg = await navigator.serviceWorker.register('/sw.js')
        swRef.current = reg
        await navigator.serviceWorker.ready

        // Listen for SW → app messages (e.g. "took" button on notification)
        navigator.serviceWorker.addEventListener('message', (e) => {
          if (e.data?.type === 'LOG_DOSE') {
            const { medicineId, time, date, status } = e.data
            logDose(medicineId, time, status)
            void date // consumed
          }
        })

        scheduleSW(reg)
      } catch {}
    }

    registerAndSchedule()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [notifPref])

  // Re-schedule when medicines/logs change (keeps SW in sync)
  useEffect(() => {
    if (notifPref === 'notification' && swRef.current) {
      scheduleSW(swRef.current)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [medicines, logs, notifPref])

  function scheduleSW(reg: ServiceWorkerRegistration) {
    const worker = reg.active || reg.installing || reg.waiting
    if (!worker) return
    worker.postMessage({
      type: 'SCHEDULE_DOSES',
      medicines,
      logs,
    })
  }

  // ── Load data ────────────────────────────────────────
  useEffect(() => {
    if (canCloudSync) {
      loadFromCloud()
    } else {
      loadFromLocal()
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canCloudSync])

  function loadFromLocal() {
    try {
      const s = localStorage.getItem('medbeat_v1')
      if (s) {
        const data = JSON.parse(s)
        setMedicines(data.medicines || [])
        setLogs(data.logs || [])
      }
    } catch {}
  }

  async function loadFromCloud() {
    const { data: meds } = await supabase.from('medicines').select('*').eq('user_id', user.id).eq('active', true)
    const { data: logData } = await supabase.from('dose_logs').select('*').eq('user_id', user.id)
    if (meds) setMedicines(meds.map(m => ({
      id: m.id, name: m.name, nickname: m.nickname || '', category: m.category,
      count: m.count, consumed: m.consumed, days: m.days, times: m.times,
      description: m.description || '', active: m.active, createdAt: m.created_at,
    })))
    if (logData) setLogs(logData.map(l => ({
      medicineId: l.medicine_id, date: l.date, time: l.time,
      status: l.status, loggedAt: l.logged_at,
    })))
  }

  function saveLocal(meds: Medicine[], logData: DoseLog[]) {
    if (!canCloudSync) localStorage.setItem('medbeat_v1', JSON.stringify({ medicines: meds, logs: logData }))
  }

  // ── Notifications loop ───────────────────────────────
  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission()
    }
    checkNotif()
    loopRef.current = setInterval(checkNotif, 30_000)
    return () => { if (loopRef.current) clearInterval(loopRef.current) }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [medicines, logs])

  const checkNotif = useCallback(() => {
    if (notif) return
    const now = new Date()
    const todayKey = DAY_MAP[now.getDay()]
    const today = dateStr(now)
    const nowMins = now.getHours() * 60 + now.getMinutes()

    for (const med of medicines.filter(m => m.active)) {
      if (!med.days.includes(todayKey)) continue
      for (const time of med.times) {
        const [hh, mm] = time.split(':').map(Number)
        const diff = nowMins - (hh * 60 + mm)
        if (diff >= 0 && diff <= 2) {
          const logged = logs.find(l => l.medicineId === med.id && l.date === today && l.time === time)
          if (!logged) {
            if ('Notification' in window && Notification.permission === 'granted') {
              const n = new Notification(`MedBeat — ${med.name}`, {
                body: med.description || `Time to take your ${med.name}`,
                tag: `${med.id}-${time}`,
              })
              n.onclick = () => { window.focus(); setNotif({ med, time, date: today }) }
            }
            setNotif({ med, time, date: today })
            return
          }
        }
      }
    }
  }, [medicines, logs, notif])

  // ── Toast ────────────────────────────────────────────
  function showToast(msg: string) {
    setToast(msg)
    setToastVisible(true)
    setTimeout(() => setToastVisible(false), 2600)
  }

  // ── Log dose ─────────────────────────────────────────
  async function logDose(medId: string, time: string, status: 'took'|'skipped') {
    const today = dateStr(new Date())
    const entry: DoseLog = { medicineId: medId, date: today, time, status, loggedAt: new Date().toISOString() }
    const newLogs = logs.filter(l => !(l.medicineId === medId && l.date === today && l.time === time))
    newLogs.push(entry)
    let newMeds = medicines
    if (status === 'took') {
      newMeds = medicines.map(m => m.id === medId && m.count > 0
        ? { ...m, consumed: m.consumed + 1 } : m)
      setMedicines(newMeds)
    }
    setLogs(newLogs)
    saveLocal(newMeds, newLogs)

    if (canCloudSync) {
      await supabase.from('dose_logs').upsert({
        user_id: user.id, medicine_id: medId, date: today, time, status,
      }, { onConflict: 'medicine_id,date,time' })
      if (status === 'took') {
        const med = medicines.find(m => m.id === medId)
        if (med && med.count > 0) await supabase.from('medicines').update({ consumed: med.consumed + 1 }).eq('id', medId)
      }
    }
    showToast(status === 'took' ? '✅ Logged! Keep it up.' : '⏭️ Dose skipped.')
  }

  async function answerNotif(status: 'took'|'skipped') {
    if (!notif) return
    await logDose(notif.med.id, notif.time, status)
    setNotif(null)
  }

  // ── Add medicine ──────────────────────────────────────
  async function submitMed() {
    if (!mName.trim()) { setAddErr('Please enter the medicine name.'); return }
    if (!mDays.length) { setAddErr('Select at least one day.'); return }
    const times = (['morning','afternoon','night'] as const).filter(s => mSlots[s]).map(s => mTimes[s])
    if (!times.length) { setAddErr('Enable at least one time slot.'); return }

    if (planTier === 'free' && medicines.filter(m => m.active).length >= FREE_MED_LIMIT) {
      setShowProModal(true)
      return
    }

    const med: Medicine = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2,6),
      name: mName.trim(), nickname: mNick.trim(), category: mCat,
      count: parseInt(mCount) || 0, consumed: 0,
      days: mDays, times, description: mDesc.trim(),
      active: true, createdAt: new Date().toISOString(),
    }

    const newMeds = [...medicines, med]
    setMedicines(newMeds)
    saveLocal(newMeds, logs)

    if (canCloudSync) {
      await supabase.from('medicines').insert({
        id: med.id, user_id: user.id, name: med.name, nickname: med.nickname,
        category: med.category, count: med.count, consumed: 0,
        days: med.days, times: med.times, description: med.description,
      })
    }

    resetForm()
    showToast(`${med.name} added! 💊`)
    setPage('dashboard')
  }

  function resetForm() {
    setMName(''); setMNick(''); setMCat('supplement'); setMCount(''); setMDesc('')
    setMDays(['mon','tue','wed','thu','fri','sat','sun'])
    setMSlots({ morning: true, afternoon: false, night: false })
    setMTimes({ morning: '08:00', afternoon: '14:00', night: '21:00' })
    setAddErr('')
  }

  async function handleSignOut() {
    await supabase.auth.signOut()
    router.push('/')
  }

  function goToPricing() {
    router.push('/pricing')
  }

  // ── Today items ───────────────────────────────────────
  function todayItems() {
    const now = new Date()
    const todayKey = DAY_MAP[now.getDay()]
    const today = dateStr(now)
    const items: Array<{ med: Medicine; time: string; slotDate: Date; status: string }> = []

    for (const med of medicines.filter(m => m.active)) {
      if (!med.days.includes(todayKey)) continue
      for (const time of med.times) {
        const [hh, mm] = time.split(':').map(Number)
        const slotDate = new Date(now)
        slotDate.setHours(hh, mm, 0, 0)
        const log = logs.find(l => l.medicineId === med.id && l.date === today && l.time === time)
        const status = log ? log.status : (slotDate < now ? 'missed' : 'pending')
        items.push({ med, time, slotDate, status })
      }
    }
    return items.sort((a, b) => a.slotDate.getTime() - b.slotDate.getTime())
  }

  function calcEnd() {
    const count = parseInt(mCount) || 0
    if (!count) return null
    const dosesPerDay = Object.values(mSlots).filter(Boolean).length || 1
    const activeDays = mDays.length || 7
    const dosesPerWeek = dosesPerDay * activeDays
    const totalDays = Math.ceil((count / dosesPerWeek) * 7)
    const end = new Date()
    end.setDate(end.getDate() + totalDays)
    return { date: `${end.getDate()} ${MONS[end.getMonth()]} ${end.getFullYear()}`, days: totalDays }
  }

  const now = new Date()
  const h = now.getHours()
  const greet = h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'
  const displayName = profile?.name || user.email?.split('@')[0] || 'there'
  const activeMeds = medicines.filter(m => m.active)
  const today = dateStr(now)
  const todayLogs = logs.filter(l => l.date === today)
  const tookToday = todayLogs.filter(l => l.status === 'took').length
  const totalToday = todayItems().length
  const adherence = totalToday > 0 ? Math.round((tookToday / totalToday) * 100) : 0

  // ═══════════════════════════════════════════════════════
  //  RENDER
  // ═══════════════════════════════════════════════════════
  return (
    <div style={{ maxWidth: '480px', margin: '0 auto', boxShadow: '0 0 0 1px #E5E7EB', minHeight: '100vh', position: 'relative' }}>

      {/* Notification preference first-launch modal */}
      {showNotifPrefModal && (
        <NotifPreferenceModal onChoose={handleNotifPrefChosen} />
      )}

      {/* Next medicine countdown banner — only in overlay mode */}
      {notifPref === 'overlay' && (
        <NextMedBanner medicines={medicines} logs={logs} />
      )}

      {/* Toast */}
      <div style={{
        position: 'fixed', top: '24px', left: '50%',
        transform: `translateX(-50%) translateY(${toastVisible ? '0' : '-80px'})`,
        background: '#1F2937', color: '#fff',
        borderRadius: '50px', padding: '11px 22px',
        fontSize: '14px', fontWeight: 600, zIndex: 9999,
        transition: 'transform .28s ease', whiteSpace: 'nowrap', pointerEvents: 'none',
      }}>{toast}</div>

      {/* Notification modal */}
      {notif && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,.55)',
          backdropFilter: 'blur(5px)', display: 'flex', alignItems: 'flex-end',
          justifyContent: 'center', zIndex: 9000, padding: '20px',
        }}>
          <div style={{
            background: '#fff', borderRadius: '28px', padding: '28px 24px',
            width: '100%', maxWidth: '420px', boxShadow: '0 -8px 60px rgba(0,0,0,.2)',
            animation: 'slideUp .28s ease',
          }}>
            <style>{`@keyframes slideUp{from{transform:translateY(80px);opacity:0}to{transform:translateY(0);opacity:1}}`}</style>
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '16px' }}>
              <div style={{
                fontSize: '36px', width: '60px', height: '60px',
                background: '#F5F3FF', borderRadius: '18px',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                {CAT_EMOJI[notif.med.category] || '💊'}
              </div>
              <div>
                <div style={{ fontSize: '12px', fontWeight: 700, color: '#F43F5E', textTransform: 'uppercase', letterSpacing: '.6px' }}>⏰ Medicine reminder</div>
                <div style={{ fontSize: '22px', fontWeight: 800, color: '#1F2937' }}>
                  {notif.med.name}{notif.med.nickname ? ` (${notif.med.nickname})` : ''}
                </div>
              </div>
            </div>
            <div style={{ fontSize: '14px', color: '#6B7280', marginBottom: '18px' }}>
              {notif.med.description || `⏰ Scheduled at ${fmtTime(notif.time)}`}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <button onClick={() => answerNotif('took')} style={{
                background: '#10B981', color: '#fff', border: 'none', borderRadius: '14px',
                padding: '15px', fontSize: '15px', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit',
              }}>✓ Took it</button>
              <button onClick={() => answerNotif('skipped')} style={{
                background: '#FEE2E2', color: '#991B1B', border: 'none', borderRadius: '14px',
                padding: '15px', fontSize: '15px', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit',
              }}>✗ Skip</button>
            </div>
          </div>
        </div>
      )}

      {/* Trial expired — full-screen plan picker */}
      {isTrialExpired && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,.85)',
          backdropFilter: 'blur(10px)', display: 'flex', flexDirection: 'column',
          alignItems: 'center', justifyContent: 'flex-end',
          zIndex: 10100, padding: '0',
        }}>
          <div style={{
            background: '#F9FAFB', borderRadius: '32px 32px 0 0',
            width: '100%', maxWidth: '480px',
            padding: '28px 20px 48px', maxHeight: '90vh', overflowY: 'auto',
          }}>
            <div style={{ textAlign: 'center', marginBottom: '20px' }}>
              <div style={{ fontSize: '44px', marginBottom: '8px' }}>⏰</div>
              <div style={{ fontSize: '20px', fontWeight: 800, color: '#1F2937', marginBottom: '6px' }}>
                Your 2-month free trial has ended
              </div>
              <div style={{ fontSize: '13px', color: '#6B7280' }}>
                Choose a plan to keep tracking your medicines
              </div>
            </div>

            {([
              { plan: 'intermediate' as const, cents: 299, badge: '🌱', label: 'Intermediate', color: '#2563EB',
                perks: ['Unlimited medicines', 'Cloud sync', '30-day history'] },
              { plan: 'pro' as const, cents: 499, badge: '⚡', label: 'Pro', color: '#7C3AED',
                perks: ['Everything + streaks', 'PDF report', 'Family (2)'], popular: true },
              { plan: 'elite' as const, cents: 999, badge: '👑', label: 'Elite', color: '#D97706',
                perks: ['AI reminders', 'Interaction checker', 'WhatsApp SMS'] },
            ]).map(t => (
              <div key={t.plan} style={{
                background: t.popular ? `linear-gradient(135deg, #3B0764, #7C3AED)` : '#fff',
                borderRadius: '16px', padding: '16px 18px', marginBottom: '10px',
                display: 'flex', alignItems: 'center', gap: '14px',
                boxShadow: t.popular ? '0 8px 32px rgba(124,58,237,.35)' : '0 2px 12px rgba(0,0,0,.07)',
                cursor: 'pointer', border: t.popular ? '2px solid transparent' : '2px solid #E5E7EB',
              }} onClick={() => router.push(`/pricing`)}>
                <span style={{ fontSize: '28px', flexShrink: 0 }}>{t.badge}</span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: '15px', fontWeight: 800, color: t.popular ? '#fff' : t.color, marginBottom: '3px' }}>
                    {t.label} · <span style={{ fontWeight: 900 }}>${(t.cents / 100).toFixed(2)}/mo</span>
                  </div>
                  <div style={{ fontSize: '12px', color: t.popular ? 'rgba(255,255,255,.7)' : '#6B7280' }}>
                    {t.perks.join(' · ')}
                  </div>
                </div>
                <span style={{ fontSize: '18px', color: t.popular ? 'rgba(255,255,255,.8)' : '#6B7280' }}>›</span>
              </div>
            ))}

            <button
              onClick={() => router.push('/pricing')}
              style={{
                width: '100%', background: '#1F2937', color: '#fff',
                border: 'none', borderRadius: '14px', padding: '15px',
                fontSize: '16px', fontWeight: 700, cursor: 'pointer', marginTop: '8px',
              }}
            >
              See all plans + upfront discounts →
            </button>
            <div style={{ textAlign: 'center', marginTop: '14px', fontSize: '12px', color: '#9CA3AF' }}>
              Your data is safe — it will be there when you upgrade
            </div>
          </div>
        </div>
      )}

      {/* Pro upgrade modal */}
      {showProModal && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,.6)',
          backdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center',
          justifyContent: 'center', zIndex: 9000, padding: '20px',
        }}>
          <div style={{
            background: '#fff', borderRadius: '24px', padding: '32px 28px',
            width: '100%', maxWidth: '380px', textAlign: 'center',
          }}>
            <div style={{ fontSize: '44px', marginBottom: '10px' }}>💊</div>
            <div style={{ fontSize: '20px', fontWeight: 800, color: '#1F2937', marginBottom: '6px' }}>
              Free limit: 3 medicines
            </div>
            <div style={{ fontSize: '13px', color: '#6B7280', marginBottom: '20px' }}>
              Upgrade for unlimited medicines, cloud sync, history and more.
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '8px', marginBottom: '18px' }}>
              {([
                { label: 'Intermediate', price: '$2.99', color: '#2563EB' },
                { label: 'Pro', price: '$4.99', color: '#7C3AED' },
                { label: 'Elite 👑', price: '$9.99', color: '#D97706' },
              ]).map(t => (
                <div key={t.label} style={{
                  background: '#F9FAFB', border: `2px solid ${t.color}30`,
                  borderRadius: '12px', padding: '12px 8px', textAlign: 'center',
                }}>
                  <div style={{ fontSize: '11px', fontWeight: 700, color: t.color, marginBottom: '4px' }}>{t.label}</div>
                  <div style={{ fontSize: '16px', fontWeight: 900, color: '#1F2937' }}>{t.price}</div>
                  <div style={{ fontSize: '10px', color: '#9CA3AF' }}>/month</div>
                </div>
              ))}
            </div>

            <button
              onClick={goToPricing}
              style={{
                width: '100%', background: 'linear-gradient(135deg, #7C3AED, #EC4899)',
                color: '#fff', border: 'none', borderRadius: '12px', padding: '14px',
                fontSize: '15px', fontWeight: 700, cursor: 'pointer',
                fontFamily: 'inherit', marginBottom: '10px',
              }}
            >
              See all plans + bulk discounts →
            </button>
            <button
              onClick={() => setShowProModal(false)}
              style={{
                background: 'none', border: 'none', color: '#6B7280',
                fontSize: '14px', cursor: 'pointer', fontFamily: 'inherit',
              }}
            >
              Maybe later
            </button>
          </div>
        </div>
      )}

      {/* ── DASHBOARD ── */}
      {page === 'dashboard' && (
        <div style={{ background: '#F9FAFB', minHeight: '100vh' }}>
          {/* Header */}
          <div style={{
            background: 'linear-gradient(135deg, #3B0764 0%, #7C3AED 100%)',
            padding: '92px 24px 72px', position: 'relative',
          }}>
            <div style={{
              content: '', position: 'absolute', bottom: '-1px', left: 0, right: 0,
              height: '44px', background: '#F9FAFB', borderRadius: '32px 32px 0 0',
            }} />
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px' }}>
              <div>
                <div style={{ fontSize: '24px', fontWeight: 800, color: '#fff', marginBottom: '4px' }}>
                  {greet}, {displayName.split(' ')[0]} 👋
                </div>
                <div style={{ fontSize: '13px', color: 'rgba(255,255,255,.65)' }}>
                  {DAYS_FULL[now.getDay()]}, {now.getDate()} {MONS[now.getMonth()]} {now.getFullYear()}
                </div>
              </div>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                {planTier !== 'free' && TIER_BADGE[planTier] && (
                  <div style={{
                    background: 'rgba(255,255,255,.18)', borderRadius: '50px',
                    padding: '4px 10px', fontSize: '11px', fontWeight: 700,
                    color: TIER_COLOR[planTier], border: '1px solid rgba(255,255,255,.25)',
                  }}>{TIER_BADGE[planTier]}</div>
                )}
                {planTier === 'free' && trialDaysLeft <= 14 && !isTrialExpired && (
                  <div style={{
                    background: '#FEF3C7', borderRadius: '50px',
                    padding: '4px 10px', fontSize: '10px', fontWeight: 700,
                    color: '#92400E',
                  }}>{trialDaysLeft}d left</div>
                )}
                <button
                  onClick={handleSignOut}
                  style={{
                    background: 'rgba(255,255,255,.15)', border: '1px solid rgba(255,255,255,.2)',
                    borderRadius: '50%', width: '40px', height: '40px',
                    color: '#fff', fontSize: '18px', cursor: 'pointer', display: 'flex',
                    alignItems: 'center', justifyContent: 'center',
                  }}
                  title="Sign out"
                >
                  👤
                </button>
              </div>
            </div>
          </div>

          {/* Body */}
          <div style={{ padding: '8px 18px 110px' }}>
            {activeMeds.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '56px 24px' }}>
                <span style={{ fontSize: '64px', display: 'block', marginBottom: '16px' }}>💊</span>
                <h3 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '8px' }}>No medicines yet</h3>
                <p style={{ fontSize: '14px', color: '#6B7280', marginBottom: '24px' }}>
                  Add your first medicine to start tracking doses and streaks.
                </p>
                <button
                  onClick={() => setPage('add-medicine')}
                  style={{
                    background: '#F5F3FF', color: '#7C3AED', border: 'none',
                    borderRadius: '50px', padding: '13px 32px',
                    fontSize: '15px', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit',
                  }}
                >
                  ＋ Add first medicine
                </button>
              </div>
            ) : (
              <>
                {/* Today's Schedule */}
                {(tab === 'today' || tab === 'stats') && (
                  <>
                    <div style={{ fontSize: '17px', fontWeight: 700, color: '#1F2937', margin: '20px 0 12px' }}>Today&apos;s Schedule</div>
                    <div style={{ background: '#fff', borderRadius: '16px', overflow: 'hidden', boxShadow: '0 4px 24px rgba(0,0,0,0.07)' }}>
                      {todayItems().length === 0 ? (
                        <div style={{ padding: '24px', textAlign: 'center', color: '#6B7280', fontSize: '14px' }}>
                          No medicines scheduled for today 🎉
                        </div>
                      ) : todayItems().map((item, i) => {
                        const { med, time, status } = item
                        const isPast = item.slotDate < now
                        return (
                          <div key={i} style={{
                            display: 'flex', alignItems: 'center', gap: '14px',
                            padding: '14px 16px',
                            borderBottom: i < todayItems().length - 1 ? '1px solid #E5E7EB' : 'none',
                          }}>
                            <div style={{ fontSize: '12px', fontWeight: 700, color: '#7C3AED', minWidth: '52px', textAlign: 'center' }}>
                              {fmtTime(time)}
                            </div>
                            <div style={{
                              width: '10px', height: '10px', borderRadius: '50%', flexShrink: 0,
                              background: status === 'took' ? '#10B981' : status === 'skipped' ? '#EF4444' : '#F59E0B',
                              ...(status === 'pending' ? { animation: 'pulse 1.4s infinite' } : {}),
                            }} />
                            <style>{`@keyframes pulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.6;transform:scale(1.4)}}`}</style>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ fontSize: '14px', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                {CAT_EMOJI[med.category]} {med.name}
                              </div>
                              {med.description && <div style={{ fontSize: '11px', color: '#6B7280', marginTop: '1px' }}>{med.description}</div>}
                            </div>
                            <div style={{ display: 'flex', gap: '6px', flexShrink: 0 }}>
                              {status === 'took' && <span style={{ fontSize: '20px' }}>✅</span>}
                              {status === 'skipped' && <span style={{ fontSize: '20px' }}>❌</span>}
                              {(status === 'missed' || status === 'pending') && (
                                <>
                                  {(status === 'missed' && isPast) && (
                                    <button onClick={() => logDose(med.id, time, 'took')}
                                      style={{ background: '#D1FAE5', color: '#065F46', border: 'none', borderRadius: '8px', padding: '6px 11px', fontSize: '12px', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>
                                      Took it
                                    </button>
                                  )}
                                  {status === 'pending' && (
                                    <>
                                      <button onClick={() => logDose(med.id, time, 'took')}
                                        style={{ background: '#D1FAE5', color: '#065F46', border: 'none', borderRadius: '8px', padding: '6px 11px', fontSize: '12px', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>
                                        Took
                                      </button>
                                      <button onClick={() => logDose(med.id, time, 'skipped')}
                                        style={{ background: '#FEE2E2', color: '#991B1B', border: 'none', borderRadius: '8px', padding: '6px 11px', fontSize: '12px', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>
                                        Skip
                                      </button>
                                    </>
                                  )}
                                </>
                              )}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </>
                )}

                {/* Medicine cards */}
                {(tab === 'today' || tab === 'medicines') && (
                  <>
                    <div style={{ fontSize: '17px', fontWeight: 700, color: '#1F2937', margin: '20px 0 12px' }}>
                      My Medicines
                      {planTier === 'free' && <span style={{ fontSize: '12px', fontWeight: 500, color: '#9CA3AF', marginLeft: '8px' }}>{activeMeds.length}/{FREE_MED_LIMIT} free</span>}
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px' }}>
                      {activeMeds.map(med => {
                        const color = CAT_COLOR[med.category] || '#8B5CF6'
                        const hasCount = med.count > 0
                        const remaining = hasCount ? med.count - (med.consumed || 0) : null
                        const pct = hasCount && remaining !== null ? Math.max(0, (remaining / med.count) * 100).toFixed(1) : 0
                        const isLow = hasCount && remaining !== null && med.times.length > 0 && Math.floor(remaining / med.times.length) < 5
                        return (
                          <div key={med.id} style={{
                            background: '#fff', borderRadius: '16px', padding: '16px',
                            boxShadow: '0 4px 24px rgba(0,0,0,0.07)', cursor: 'pointer',
                            position: 'relative', overflow: 'hidden',
                            border: isLow && canHistory ? '2px solid #FCD34D' : '2px solid transparent',
                          }}>
                            <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '4px', background: color }} />
                            {isLow && canHistory && <div style={{ position: 'absolute', top: '8px', right: '8px', fontSize: '14px' }}>⚠️</div>}
                            <div style={{ fontSize: '28px', marginBottom: '10px' }}>{CAT_EMOJI[med.category]}</div>
                            <div style={{ fontSize: '14px', fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{med.name}</div>
                            <div style={{ fontSize: '10px', color: '#6B7280', textTransform: 'uppercase', letterSpacing: '.5px', marginBottom: '10px' }}>{med.category}</div>
                            {hasCount && remaining !== null && (
                              <>
                                <div style={{ display: 'flex', justifyContent: 'space-around', textAlign: 'center', marginBottom: '8px' }}>
                                  <div><div style={{ fontSize: '18px', fontWeight: 800, color: '#7C3AED' }}>{remaining}</div><div style={{ fontSize: '10px', color: '#6B7280' }}>left</div></div>
                                  <div><div style={{ fontSize: '18px', fontWeight: 800, color: '#7C3AED' }}>{med.consumed}</div><div style={{ fontSize: '10px', color: '#6B7280' }}>taken</div></div>
                                </div>
                                <div style={{ background: '#F5F3FF', borderRadius: '50px', height: '5px', overflow: 'hidden' }}>
                                  <div style={{ width: `${pct}%`, height: '100%', background: color, borderRadius: '50px', transition: 'width .5s' }} />
                                </div>
                              </>
                            )}
                            <div style={{ fontSize: '11px', color: '#6B7280', marginTop: '8px' }}>
                              {med.times.map(fmtTime).join(' · ')}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </>
                )}

                {/* Stats */}
                {tab === 'stats' && (
                  <>
                    <div style={{ fontSize: '17px', fontWeight: 700, color: '#1F2937', margin: '20px 0 12px' }}>Today&apos;s Adherence</div>
                    <div style={{
                      background: '#fff', borderRadius: '16px', padding: '20px',
                      boxShadow: '0 4px 24px rgba(0,0,0,0.07)',
                      display: 'flex', justifyContent: 'space-around', textAlign: 'center',
                    }}>
                      <div><div style={{ fontSize: '32px', fontWeight: 800, color: '#10B981' }}>{tookToday}</div><div style={{ fontSize: '12px', color: '#6B7280' }}>Took</div></div>
                      <div><div style={{ fontSize: '32px', fontWeight: 800, color: '#EF4444' }}>{todayLogs.filter(l => l.status === 'skipped').length}</div><div style={{ fontSize: '12px', color: '#6B7280' }}>Skipped</div></div>
                      <div><div style={{ fontSize: '32px', fontWeight: 800, color: '#7C3AED' }}>{adherence}%</div><div style={{ fontSize: '12px', color: '#6B7280' }}>Adherence</div></div>
                    </div>

                    {!canHistory && (
                      <div style={{
                        background: 'linear-gradient(135deg, #F5F3FF, #FCE7F3)',
                        borderRadius: '16px', padding: '20px', marginTop: '16px', textAlign: 'center',
                      }}>
                        <div style={{ fontSize: '20px', marginBottom: '8px' }}>📊</div>
                        <div style={{ fontSize: '15px', fontWeight: 700, color: '#5B21B6', marginBottom: '6px' }}>
                          History unlocks at Intermediate+
                        </div>
                        <div style={{ fontSize: '13px', color: '#6B7280', marginBottom: '16px' }}>
                          30-day adherence, streaks (Pro+), and PDF reports (Pro+).
                        </div>
                        <button onClick={goToPricing} style={{
                          background: 'linear-gradient(135deg, #7C3AED, #EC4899)',
                          color: '#fff', border: 'none', borderRadius: '50px',
                          padding: '10px 24px', fontSize: '14px', fontWeight: 700,
                          cursor: 'pointer', fontFamily: 'inherit',
                        }}>
                          See plans from $2.99/mo →
                        </button>
                      </div>
                    )}
                    {canHistory && !canStreaks && (
                      <div style={{
                        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                        padding: '10px 14px', marginTop: '10px',
                        borderRadius: '10px', background: '#F9FAFB',
                        border: '1px solid #E5E7EB',
                      }}>
                        <span style={{ fontSize: '12px', color: '#9CA3AF' }}>
                          🔥 Streaks & PDF reports available in Pro
                        </span>
                        <button onClick={goToPricing} style={{
                          background: 'none', border: 'none', color: '#7C3AED',
                          fontSize: '12px', fontWeight: 700, cursor: 'pointer', padding: 0,
                        }}>View →</button>
                      </div>
                    )}
                    {canElite && (
                      <div style={{
                        background: 'linear-gradient(135deg, #FFFBEB, #FEF3C7)',
                        borderRadius: '16px', padding: '16px', marginTop: '12px',
                      }}>
                        <div style={{ fontSize: '14px', fontWeight: 700, color: '#78350F', marginBottom: '8px' }}>
                          👑 Elite Features
                        </div>
                        {[
                          '🤖 AI adaptive reminders — coming next update',
                          '⚠️ Interaction checker — coming next update',
                          '📸 Prescription scan — coming next update',
                        ].map(f => (
                          <div key={f} style={{ fontSize: '12px', color: '#92400E', padding: '3px 0' }}>{f}</div>
                        ))}
                      </div>
                    )}
                  </>
                )}

                {/* Upgrade banner for free users near/at limit */}
                {planTier === 'free' && tab === 'today' && activeMeds.length >= FREE_MED_LIMIT && (
                  <div style={{
                    background: 'linear-gradient(135deg, #5B21B6, #7C3AED)',
                    borderRadius: '16px', padding: '14px 18px', marginTop: '16px',
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px',
                  }}>
                    <div>
                      <div style={{ fontSize: '13px', fontWeight: 700, color: '#fff', marginBottom: '2px' }}>
                        Unlimited meds from $2.99/mo
                      </div>
                      <div style={{ fontSize: '11px', color: 'rgba(255,255,255,.7)' }}>
                        Cloud sync · History · 30% off annual
                      </div>
                    </div>
                    <button onClick={goToPricing} style={{
                      background: '#fff', color: '#7C3AED', border: 'none',
                      borderRadius: '50px', padding: '8px 14px',
                      fontSize: '12px', fontWeight: 700, cursor: 'pointer',
                      flexShrink: 0,
                    }}>
                      Upgrade
                    </button>
                  </div>
                )}
                {/* Trial countdown warning banner */}
                {planTier === 'free' && trialDaysLeft > 0 && trialDaysLeft <= 14 && tab === 'today' && (
                  <div style={{
                    background: '#FEF3C7', border: '1px solid #FCD34D',
                    borderRadius: '14px', padding: '12px 16px', marginTop: '12px',
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  }}>
                    <div style={{ fontSize: '13px', color: '#92400E', fontWeight: 600 }}>
                      ⏳ {trialDaysLeft} day{trialDaysLeft !== 1 ? 's' : ''} left in free trial
                    </div>
                    <button onClick={goToPricing} style={{
                      background: '#D97706', color: '#fff', border: 'none',
                      borderRadius: '8px', padding: '6px 12px', fontSize: '12px',
                      fontWeight: 700, cursor: 'pointer',
                    }}>Upgrade</button>
                  </div>
                )}
              </>
            )}
          </div>

          {/* FAB */}
          <button
            onClick={() => setPage('add-medicine')}
            style={{
              position: 'fixed', bottom: '82px', right: '20px',
              width: '56px', height: '56px',
              background: 'linear-gradient(135deg, #7C3AED, #EC4899)',
              borderRadius: '18px', border: 'none', color: '#fff',
              fontSize: '28px', cursor: 'pointer',
              boxShadow: '0 8px 24px rgba(124,58,237,.45)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              zIndex: 100,
            }}
          >＋</button>

          {/* Bottom nav */}
          <nav style={{
            position: 'fixed', bottom: 0, left: '50%', transform: 'translateX(-50%)',
            width: '100%', maxWidth: '480px',
            background: '#fff', borderTop: '1px solid #E5E7EB',
            display: 'flex', padding: '8px 0 16px', zIndex: 99,
          }}>
            {(['today','medicines','stats'] as const).map(t => (
              <div
                key={t}
                onClick={() => setTab(t)}
                style={{
                  flex: 1, display: 'flex', flexDirection: 'column',
                  alignItems: 'center', gap: '4px', cursor: 'pointer', padding: '6px',
                }}
              >
                <span style={{ fontSize: '22px' }}>
                  {t === 'today' ? '📋' : t === 'medicines' ? '💊' : '📊'}
                </span>
                <span style={{
                  fontSize: '10px', fontWeight: 600,
                  color: tab === t ? '#7C3AED' : '#6B7280',
                }}>
                  {t.charAt(0).toUpperCase() + t.slice(1)}
                </span>
              </div>
            ))}
          </nav>
        </div>
      )}

      {/* ── ADD MEDICINE ── */}
      {page === 'add-medicine' && (
        <div style={{ background: '#F9FAFB', minHeight: '100vh' }}>
          <div style={{
            background: '#fff', padding: '58px 18px 14px',
            borderBottom: '1px solid #E5E7EB',
            display: 'flex', alignItems: 'center', gap: '12px',
          }}>
            <button
              onClick={() => { setPage('dashboard'); resetForm() }}
              style={{
                background: '#F5F3FF', border: 'none', borderRadius: '12px',
                width: '40px', height: '40px', display: 'flex', alignItems: 'center',
                justifyContent: 'center', cursor: 'pointer', fontSize: '20px',
              }}
            >←</button>
            <span style={{ fontSize: '20px', fontWeight: 800, color: '#1F2937' }}>Add Medicine</span>
            {planTier === 'free' && (
              <span style={{ fontSize: '12px', color: '#9CA3AF', marginLeft: 'auto' }}>
                {activeMeds.length}/{FREE_MED_LIMIT} used
              </span>
            )}
          </div>

          <div style={{ padding: '16px 18px 140px', overflowY: 'auto' }}>

            {/* Basic info */}
            <FormCard title="💊 Basic Info">
              <FormGroup label="Medicine Name *">
                <input type="text" value={mName} onChange={e => setMName(e.target.value)}
                  placeholder="e.g. Vitamin D3" style={inputStyle} />
              </FormGroup>
              <FormGroup label="Nickname (optional)">
                <input type="text" value={mNick} onChange={e => setMNick(e.target.value)}
                  placeholder="e.g. the yellow pill" style={inputStyle} />
              </FormGroup>
              <FormGroup label="Category" noMargin>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '8px' }}>
                  {(['supplement','multivitamin','antibiotic','painkiller','chronic','other'] as const).map(cat => (
                    <label key={cat} style={{
                      display: 'flex', flexDirection: 'column', alignItems: 'center',
                      padding: '10px 6px', border: `2px solid ${mCat === cat ? '#7C3AED' : '#E5E7EB'}`,
                      background: mCat === cat ? '#F5F3FF' : '#fff',
                      borderRadius: '10px', cursor: 'pointer', gap: '4px',
                    }}>
                      <input type="radio" name="cat" value={cat} checked={mCat === cat}
                        onChange={() => setMCat(cat)} style={{ display: 'none' }} />
                      <span style={{ fontSize: '20px' }}>{CAT_EMOJI[cat]}</span>
                      <span style={{ fontSize: '10px', fontWeight: 600, color: '#1F2937', textAlign: 'center', textTransform: 'capitalize' }}>{cat}</span>
                    </label>
                  ))}
                </div>
              </FormGroup>
            </FormCard>

            {/* Schedule */}
            <FormCard title="📅 Schedule">
              <FormGroup label="Days">
                <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
                  {(['all','wkd','cust'] as const).map(mode => (
                    <button key={mode} type="button"
                      onClick={() => {
                        if (mode === 'all') setMDays(['mon','tue','wed','thu','fri','sat','sun'])
                        else if (mode === 'wkd') setMDays(['mon','tue','wed','thu','fri'])
                      }}
                      style={{
                        background: '#F5F3FF', color: '#7C3AED', border: '2px solid transparent',
                        borderRadius: '50px', padding: '7px 14px', fontSize: '12px', fontWeight: 600,
                        cursor: 'pointer', fontFamily: 'inherit',
                      }}>
                      {mode === 'all' ? 'Every day' : mode === 'wkd' ? 'Weekdays' : 'Custom'}
                    </button>
                  ))}
                </div>
                <div style={{ display: 'flex', gap: '6px' }}>
                  {(['mon','tue','wed','thu','fri','sat','sun'] as const).map(d => (
                    <label key={d} style={{ flex: 1 }}>
                      <input type="checkbox" checked={mDays.includes(d)}
                        onChange={e => setMDays(e.target.checked ? [...mDays, d] : mDays.filter(x => x !== d))}
                        style={{ display: 'none' }} />
                      <div style={{
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        height: '40px', border: `2px solid ${mDays.includes(d) ? '#7C3AED' : '#E5E7EB'}`,
                        background: mDays.includes(d) ? '#7C3AED' : '#fff',
                        borderRadius: '10px', fontSize: '11px', fontWeight: 700, cursor: 'pointer',
                        color: mDays.includes(d) ? '#fff' : '#6B7280',
                      }}>
                        {d.charAt(0).toUpperCase()}
                      </div>
                    </label>
                  ))}
                </div>
              </FormGroup>

              <FormGroup label="Times — enable up to 3" noMargin>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {(['morning','afternoon','night'] as const).map(slot => {
                    const on = mSlots[slot]
                    const icon = slot === 'morning' ? '🌅' : slot === 'afternoon' ? '☀️' : '🌙'
                    return (
                      <div key={slot} style={{
                        display: 'flex', alignItems: 'center', gap: '12px',
                        background: '#F9FAFB', borderRadius: '10px', padding: '10px 14px',
                        opacity: on ? 1 : 0.4,
                      }}>
                        <div style={{ fontSize: '14px', fontWeight: 600, flex: 1, display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{ fontSize: '20px' }}>{icon}</span>
                          {slot.charAt(0).toUpperCase() + slot.slice(1)}
                        </div>
                        <input type="time" value={mTimes[slot]} disabled={!on}
                          onChange={e => setMTimes({ ...mTimes, [slot]: e.target.value })}
                          style={{
                            border: '2px solid #E5E7EB', borderRadius: '8px',
                            padding: '7px 10px', fontSize: '14px', fontWeight: 600,
                            fontFamily: 'inherit', color: '#7C3AED', background: '#fff', outline: 'none',
                          }} />
                        <button type="button"
                          onClick={() => setMSlots({ ...mSlots, [slot]: !on })}
                          style={{
                            background: 'none', border: 'none', fontSize: '20px',
                            cursor: 'pointer', width: '32px', height: '32px',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            borderRadius: '8px',
                          }}>
                          {on ? '✓' : '＋'}
                        </button>
                      </div>
                    )
                  })}
                </div>
              </FormGroup>
            </FormCard>

            {/* Count */}
            <FormCard title="📦 Count & Details">
              <FormGroup label="Total tablets / capsules (optional)">
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <input type="number" value={mCount} onChange={e => setMCount(e.target.value)}
                    placeholder="e.g. 60" min="1" max="9999" style={{ ...inputStyle, flex: 1 }} />
                  <div style={{
                    background: '#F5F3FF', color: '#7C3AED', borderRadius: '10px',
                    padding: '10px 14px', fontSize: '12px', fontWeight: 700, whiteSpace: 'nowrap',
                  }}>💊 tablets</div>
                </div>
                {(() => {
                  const e = calcEnd()
                  return e ? (
                    <div style={{
                      background: 'linear-gradient(135deg, #F5F3FF, #FCE7F3)',
                      border: '1px solid #DDD6FE', borderRadius: '10px',
                      padding: '14px 16px', marginTop: '12px',
                      display: 'flex', alignItems: 'center', gap: '12px',
                    }}>
                      <span style={{ fontSize: '28px' }}>📅</span>
                      <div>
                        <div style={{ fontSize: '11px', fontWeight: 700, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '.5px' }}>Runs out around</div>
                        <div style={{ fontSize: '18px', fontWeight: 800, color: '#7C3AED' }}>{e.date}</div>
                        <div style={{ fontSize: '12px', color: '#6B7280' }}>~{e.days} days</div>
                      </div>
                    </div>
                  ) : null
                })()}
              </FormGroup>
              <FormGroup label="Notes (optional)" noMargin>
                <textarea value={mDesc} onChange={e => setMDesc(e.target.value)} rows={3}
                  placeholder="e.g. Take after food with warm water"
                  style={{ ...inputStyle, resize: 'none', lineHeight: '1.5' }} />
              </FormGroup>
            </FormCard>

            {addErr && <div style={{ color: '#EF4444', fontSize: '13px', margin: '0 0 8px' }}>{addErr}</div>}
          </div>

          <div style={{
            position: 'fixed', bottom: 0, left: '50%', transform: 'translateX(-50%)',
            width: '100%', maxWidth: '480px',
            background: '#fff', padding: '16px 20px 32px',
            borderTop: '1px solid #E5E7EB', boxShadow: '0 -4px 20px rgba(0,0,0,.06)',
          }}>
            <button
              onClick={submitMed}
              style={{
                width: '100%',
                background: 'linear-gradient(135deg, #7C3AED, #EC4899)',
                color: '#fff', border: 'none', borderRadius: '50px',
                padding: '16px', fontSize: '16px', fontWeight: 700,
                cursor: 'pointer', fontFamily: 'inherit',
                boxShadow: '0 8px 40px rgba(124,58,237,0.18)',
              }}
            >
              Add Medicine 💊
            </button>
            <div style={{ fontSize: '12px', color: '#6B7280', marginTop: '7px', textAlign: 'center' }}>
              Reminders fire at your selected times on your chosen days.
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ─── Small helpers ───────────────────────────────────────
const inputStyle: React.CSSProperties = {
  width: '100%', padding: '13px 15px',
  border: '2px solid #E5E7EB', borderRadius: '10px',
  fontSize: '15px', fontFamily: 'inherit', color: '#1F2937',
  background: '#fff', outline: 'none',
}

function FormCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={{ background: '#fff', borderRadius: '16px', padding: '20px', marginBottom: '12px', boxShadow: '0 4px 24px rgba(0,0,0,0.07)' }}>
      <div style={{ fontSize: '12px', fontWeight: 700, color: '#7C3AED', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '16px' }}>
        {title}
      </div>
      {children}
    </div>
  )
}

function FormGroup({ label, children, noMargin }: { label: string; children: React.ReactNode; noMargin?: boolean }) {
  return (
    <div style={{ marginBottom: noMargin ? 0 : '20px' }}>
      <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '.6px', marginBottom: '8px' }}>
        {label}
      </label>
      {children}
    </div>
  )
}
