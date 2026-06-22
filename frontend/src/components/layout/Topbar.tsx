'use client'

import { useState, useEffect } from 'react'
import { Search, Bell, AlertTriangle, ChevronDown } from 'lucide-react'
import { useAuthStore } from '@/store/auth'
import { analyticsAPI, escalationsAPI, notificationsAPI } from '@/lib/api'
import { useRouter } from 'next/navigation'

export function Topbar() {
  const { user, logout } = useAuthStore()
  const router = useRouter()
  const [healthScore, setHealthScore] = useState<number | null>(null)
  const [showProfile, setShowProfile] = useState(false)
  const [openEscalations, setOpenEscalations] = useState(0)
  const [unreadNotifications, setUnreadNotifications] = useState(0)

  useEffect(() => {
    analyticsAPI.cityHealth().then((data) => setHealthScore(data.avg_health_score)).catch(() => {})
    escalationsAPI.list().then((data) => setOpenEscalations(data.filter((e: any) => !e.resolved).length)).catch(() => {})
    notificationsAPI.list().then((data) => setUnreadNotifications(data.filter((n: any) => !n.is_read).length)).catch(() => {})
  }, [])

  const handleLogout = () => {
    logout()
    router.push('/login')
  }

  return (
    <header className="topbar">
      {/* Search */}
      <form
        onSubmit={(e) => {
          e.preventDefault()
          const q = (e.currentTarget.elements.namedItem('q') as HTMLInputElement)?.value
          if (q?.trim()) router.push(`/complaints?search=${encodeURIComponent(q.trim())}`)
        }}
        className="flex items-center gap-2 flex-1 max-w-md"
      >
        <div className="relative w-full">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-ash-500" />
          <input
            name="q"
            type="text"
            placeholder="Search complaints, wards, departments..."
            className="input-field pl-9 py-1.5 text-xs bg-ink-700"
          />
        </div>
      </form>

      {/* Right cluster */}
      <div className="flex items-center gap-4">
        {/* Today's City Health Score */}
        <div className="flex items-center gap-2 px-3 py-1.5 bg-ink-700 rounded border border-ink-600">
          <span className="label-xs">City Health</span>
          <span className={`text-sm font-bold ${
            healthScore && healthScore >= 75 ? 'text-status-green' :
            healthScore && healthScore >= 60 ? 'text-status-yellow' : 'text-status-red'
          }`}>
            {healthScore !== null ? healthScore.toFixed(1) : '—'}
          </span>
        </div>

        {/* Emergency Alerts -> open escalations */}
        <button onClick={() => router.push('/escalations')} className="btn-ghost relative px-2">
          <AlertTriangle size={16} />
          {openEscalations > 0 && (
            <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-status-red text-2xs font-bold text-white rounded-full flex items-center justify-center">
              {openEscalations > 9 ? '9+' : openEscalations}
            </span>
          )}
        </button>

        {/* Notifications */}
        <button onClick={() => router.push('/notifications')} className="btn-ghost relative px-2">
          <Bell size={16} />
          {unreadNotifications > 0 && (
            <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-signal text-2xs font-bold text-ink rounded-full flex items-center justify-center">
              {unreadNotifications > 9 ? '9+' : unreadNotifications}
            </span>
          )}
        </button>

        {/* Profile */}
        <div className="relative">
          <button
            onClick={() => setShowProfile(!showProfile)}
            className="flex items-center gap-2 pl-3 border-l border-ink-600 cursor-pointer"
          >
            <div className="w-7 h-7 rounded-full bg-ink-600 flex items-center justify-center text-xs font-bold text-ash-700">
              {user?.full_name?.charAt(0) || 'U'}
            </div>
            <div className="text-left">
              <div className="text-xs font-medium text-ash-800">{user?.full_name || 'User'}</div>
              <div className="text-2xs text-ash-600 capitalize">{user?.role?.replace('_', ' ') || ''}</div>
            </div>
            <ChevronDown size={12} className="text-ash-600" />
          </button>

          {showProfile && (
            <div className="absolute right-0 top-full mt-2 w-48 card shadow-card-hover z-50 py-1">
              <div className="px-3 py-2 border-b border-ink-600">
                <div className="text-xs font-medium text-ash-800">{user?.email}</div>
              </div>
              <button
                onClick={handleLogout}
                className="w-full text-left px-3 py-2 text-xs text-ash-600 hover:bg-ink-700 hover:text-ash-800"
              >
                Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
