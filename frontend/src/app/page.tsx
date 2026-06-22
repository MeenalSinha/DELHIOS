'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/store/auth'

export default function RootPage() {
  const router = useRouter()
  const { hydrate, isAuthenticated } = useAuthStore()

  useEffect(() => {
    hydrate()
  }, [hydrate])

  useEffect(() => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('delhios_token') : null
    if (token) {
      router.push('/overview')
    } else {
      router.push('/login')
    }
  }, [router])

  return (
    <div className="min-h-screen bg-ink flex items-center justify-center">
      <div className="flex items-center gap-3">
        <div className="w-2 h-2 bg-signal rounded-full animate-pulse" />
        <span className="text-ash-600 text-sm font-medium">DELHIOS</span>
      </div>
    </div>
  )
}
