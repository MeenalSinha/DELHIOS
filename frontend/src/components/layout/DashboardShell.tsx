'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Sidebar } from './Sidebar'
import { Topbar } from './Topbar'
import { useAuthStore } from '@/store/auth'
import toast from 'react-hot-toast'

interface DashboardShellProps {
  children: React.ReactNode
  allowedRoles?: string[]
}

export function DashboardShell({ children, allowedRoles }: DashboardShellProps) {
  const { user, isAuthenticated, isLoading, hydrate } = useAuthStore()
  const router = useRouter()

  useEffect(() => {
    hydrate()
  }, [hydrate])

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push('/login')
    }
  }, [isLoading, isAuthenticated, router])

  useEffect(() => {
    if (!isLoading && isAuthenticated && allowedRoles && user && !allowedRoles.includes(user.role)) {
      toast.error("You don't have access to that section.")
      router.push('/overview')
    }
  }, [isLoading, isAuthenticated, allowedRoles, user, router])

  if (isLoading) {
    return (
      <div className="min-h-screen bg-ink flex items-center justify-center">
        <div className="flex items-center gap-3">
          <div className="w-2 h-2 bg-signal rounded-full animate-pulse" />
          <span className="text-ash-600 text-sm font-medium">Loading DELHIOS...</span>
        </div>
      </div>
    )
  }

  if (!isAuthenticated) return null
  if (allowedRoles && user && !allowedRoles.includes(user.role)) return null

  return (
    <div className="min-h-screen bg-ink">
      <Sidebar />
      <div className="main-content">
        <Topbar />
        <main>{children}</main>
      </div>
    </div>
  )
}
