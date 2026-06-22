'use client'

import { useState, useEffect } from 'react'
import { DashboardShell } from '@/components/layout/DashboardShell'
import { PageHeader } from '@/components/ui/PageHeader'
import { useAuthStore } from '@/store/auth'
import { authAPI } from '@/lib/api'
import toast from 'react-hot-toast'

const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'Hindi (हिन्दी)' },
  { code: 'pa', label: 'Punjabi (ਪੰਜਾਬੀ)' },
  { code: 'ur', label: 'Urdu (اردو)' },
]

export default function SettingsPage() {
  const { user } = useAuthStore()
  const [language, setLanguage] = useState('en')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    authAPI.me().then((data) => {
      if (data.preferred_language) setLanguage(data.preferred_language)
    }).catch(() => {})
  }, [])

  const handleLanguageChange = async (newLang: string) => {
    setLanguage(newLang)
    setSaving(true)
    try {
      await authAPI.updatePreferences(newLang)
      toast.success(
        newLang === 'en'
          ? 'Language preference saved'
          : 'Language preference saved — AI Copilot will now respond in this language'
      )
    } catch {
      toast.error('Could not save language preference')
    } finally {
      setSaving(false)
    }
  }

  return (
    <DashboardShell>
      <div className="page-container max-w-2xl">
        <PageHeader eyebrow="11 — Settings" title="Account & preferences." />

        <div className="card p-6 space-y-5">
          <div>
            <label className="label-xs">Full name</label>
            <input className="input-field mt-1" defaultValue={user?.full_name} disabled />
          </div>
          <div>
            <label className="label-xs">Email</label>
            <input className="input-field mt-1" defaultValue={user?.email} disabled />
          </div>
          <div>
            <label className="label-xs">Role</label>
            <input className="input-field mt-1 capitalize" defaultValue={user?.role?.replace('_', ' ')} disabled />
          </div>
          <div>
            <label className="label-xs">Preferred language</label>
            <select
              className="input-field mt-1"
              value={language}
              disabled={saving}
              onChange={(e) => handleLanguageChange(e.target.value)}
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>{l.label}</option>
              ))}
            </select>
            <p className="text-2xs text-ash-600 mt-1.5">
              This is saved to your account and used by the AI Copilot to respond in your preferred language. Full interface translation is on the roadmap; the Copilot integration is live today.
            </p>
          </div>
        </div>

        <div className="card p-6">
          <h3 className="text-sm font-bold text-ash-800 mb-4">Notification preferences</h3>
          <div className="space-y-3">
            {['WhatsApp', 'SMS', 'Email', 'Push notifications'].map((ch) => (
              <label key={ch} className="flex items-center justify-between">
                <span className="text-xs text-ash-700">{ch}</span>
                <input type="checkbox" defaultChecked className="accent-signal" />
              </label>
            ))}
          </div>
        </div>
      </div>
    </DashboardShell>
  )
}
