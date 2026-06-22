'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { DashboardShell } from '@/components/layout/DashboardShell'
import { PageHeader } from '@/components/ui/PageHeader'
import { complaintsAPI } from '@/lib/api'
import { CATEGORY_LABELS } from '@/types'
import toast from 'react-hot-toast'
import {
  Globe, MessageCircle, Mic, MessageSquare, Phone, QrCode,
  MapPin, Camera, Video, Upload, AlertTriangle
} from 'lucide-react'
import { cn } from '@/lib/utils'

const CHANNELS = [
  { id: 'web', label: 'Website', icon: Globe },
  { id: 'whatsapp', label: 'WhatsApp', icon: MessageCircle },
  { id: 'voice', label: 'Voice Note', icon: Mic },
  { id: 'sms', label: 'SMS', icon: MessageSquare },
  { id: 'ivr', label: 'Phone (IVR)', icon: Phone },
  { id: 'qr_code', label: 'QR Code', icon: QrCode },
]

const SEVERITIES = [
  { id: 'low', label: 'Low', desc: 'Minor inconvenience' },
  { id: 'medium', label: 'Medium', desc: 'Affects daily life' },
  { id: 'high', label: 'High', desc: 'Significant disruption' },
  { id: 'critical', label: 'Critical', desc: 'Safety risk / emergency' },
]

export default function NewComplaintPage() {
  const router = useRouter()
  const [channel, setChannel] = useState('web')
  const [category, setCategory] = useState('')
  const [severity, setSeverity] = useState('medium')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [address, setAddress] = useState('')
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null)
  const [attachedFiles, setAttachedFiles] = useState<string[]>([])
  const [submitting, setSubmitting] = useState(false)
  const [voiceSimulated, setVoiceSimulated] = useState(false)

  const detectLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation not supported by this browser')
      return
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude })
        toast.success('Location captured')
      },
      () => {
        // Fallback to Delhi center for demo purposes if permission denied
        setLocation({ lat: 28.6139, lng: 77.209 })
        toast('Using approximate Delhi location (permission denied)', { icon: '\u26A0' })
      }
    )
  }

  const simulateVoiceNote = () => {
    setVoiceSimulated(true)
    setTitle((prev) => prev || 'Voice complaint — auto-transcribed')
    setDescription((prev) => prev || 'AI transcription: "There is a major water leakage near my house for the past two days, please send someone to fix it urgently."')
    setCategory((prev) => prev || 'water')
    toast.success('Voice note transcribed by AI')
  }

  const handleFileAttach = (type: 'image' | 'video') => {
    // Demo-only: simulates Cloudinary upload without requiring real file I/O
    const mockUrl = `https://res.cloudinary.com/delhios/${type}/sample_${Date.now()}.${type === 'image' ? 'jpg' : 'mp4'}`
    setAttachedFiles((prev) => [...prev, mockUrl])
    toast.success(`${type === 'image' ? 'Photo' : 'Video'} attached`)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!category || !title || !description) {
      toast.error('Please fill in category, title, and description')
      return
    }
    setSubmitting(true)
    try {
      const complaint = await complaintsAPI.create({
        title,
        description,
        category,
        severity,
        latitude: location?.lat,
        longitude: location?.lng,
        address,
        intake_channel: channel,
      })
      if (complaint.duplicate_warning) {
        toast(
          `Possible duplicate detected: ${complaint.duplicate_warning}`,
          { icon: '\u26A0', duration: 6000 }
        )
      }
      toast.success(`Complaint ${complaint.complaint_number} submitted`)
      router.push('/complaints')
    } catch (err) {
      toast.error('Failed to submit complaint. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <DashboardShell>
      <div className="page-container max-w-3xl">
        <PageHeader
          eyebrow="03 — Unified Intake"
          title="File a complaint."
          description="Submit through any channel. AI will categorize, detect urgency, transcribe voice, and route to the right department automatically."
        />

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Channel selector */}
          <div className="card p-5">
            <label className="label-xs mb-3 block">Intake channel</label>
            <div className="grid grid-cols-6 gap-2">
              {CHANNELS.map((ch) => {
                const Icon = ch.icon
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setChannel(ch.id)}
                    className={cn(
                      'flex flex-col items-center gap-2 p-3 rounded border transition-colors',
                      channel === ch.id
                        ? 'border-signal bg-signal-muted text-signal'
                        : 'border-ink-600 bg-ink-700 text-ash-600 hover:text-ash-800'
                    )}
                  >
                    <Icon size={18} />
                    <span className="text-2xs font-medium text-center">{ch.label}</span>
                  </button>
                )
              })}
            </div>

            {channel === 'voice' && (
              <div className="mt-4 pt-4 border-t border-ink-600">
                <button
                  type="button"
                  onClick={simulateVoiceNote}
                  disabled={voiceSimulated}
                  className="btn-secondary w-full justify-center disabled:opacity-50"
                >
                  <Mic size={14} /> {voiceSimulated ? 'Voice note transcribed' : 'Record voice note (AI will transcribe)'}
                </button>
              </div>
            )}

            {channel === 'qr_code' && (
              <div className="mt-4 pt-4 border-t border-ink-600 flex items-center gap-3 text-2xs text-ash-600">
                <QrCode size={28} className="text-ash-500" />
                <p>This complaint will be tagged as scanned from a municipal QR code, pre-filling the ward location automatically in production.</p>
              </div>
            )}

            {(channel === 'whatsapp' || channel === 'sms' || channel === 'ivr') && (
              <div className="mt-4 pt-4 border-t border-ink-600 text-2xs text-ash-600">
                In production, this channel is handled by an automated webhook (Twilio) — this form simulates the same intake path for the demo.
              </div>
            )}
          </div>

          {/* Category + Severity */}
          <div className="card p-5 grid grid-cols-2 gap-6">
            <div>
              <label className="label-xs mb-2 block">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="input-field"
                required
              >
                <option value="">Select category...</option>
                {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-xs mb-2 block">Severity</label>
              <div className="grid grid-cols-2 gap-2">
                {SEVERITIES.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSeverity(s.id)}
                    className={cn(
                      'text-left px-2.5 py-1.5 rounded border text-2xs transition-colors',
                      severity === s.id ? 'border-signal bg-signal-muted text-ash-800' : 'border-ink-600 bg-ink-700 text-ash-600'
                    )}
                  >
                    <div className="font-bold">{s.label}</div>
                    <div className="text-ash-600">{s.desc}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Title + description */}
          <div className="card p-5 space-y-4">
            <div>
              <label className="label-xs mb-2 block">Title</label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Brief summary, e.g. No water supply for 3 days"
                className="input-field"
                required
              />
            </div>
            <div>
              <label className="label-xs mb-2 block">Description</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the issue in detail. You can write in English or Hindi — DELHIOS will detect the language automatically."
                className="input-field min-h-[100px] resize-none"
                required
              />
            </div>
          </div>

          {/* Location */}
          <div className="card p-5">
            <label className="label-xs mb-2 block">Location</label>
            <div className="flex items-center gap-3 mb-3">
              <button type="button" onClick={detectLocation} className="btn-secondary">
                <MapPin size={14} /> {location ? 'Location captured' : 'Use my current location'}
              </button>
              {location && (
                <span className="text-2xs text-ash-600 font-mono">
                  {location.lat.toFixed(4)}, {location.lng.toFixed(4)}
                </span>
              )}
            </div>
            <input
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Street address / landmark"
              className="input-field"
            />
          </div>

          {/* Media attachments */}
          <div className="card p-5">
            <label className="label-xs mb-3 block">Attachments</label>
            <div className="flex gap-2 mb-3">
              <button type="button" onClick={() => handleFileAttach('image')} className="btn-secondary">
                <Camera size={14} /> Add photo
              </button>
              <button type="button" onClick={() => handleFileAttach('video')} className="btn-secondary">
                <Video size={14} /> Add video
              </button>
            </div>
            {attachedFiles.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {attachedFiles.map((f, i) => (
                  <div key={i} className="flex items-center gap-1.5 px-2 py-1 bg-ink-700 rounded text-2xs text-ash-600">
                    <Upload size={10} /> {f.split('/').pop()}
                  </div>
                ))}
              </div>
            )}
          </div>

          {severity === 'critical' && (
            <div className="card-signal p-4 flex items-center gap-3">
              <AlertTriangle size={16} className="text-signal flex-shrink-0" />
              <p className="text-xs text-ash-800">
                Critical complaints are auto-escalated to the supervisor level immediately and trigger emergency department notification.
              </p>
            </div>
          )}

          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => router.back()} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={submitting} className="btn-primary disabled:opacity-50">
              {submitting ? 'Submitting...' : 'Submit complaint'}
            </button>
          </div>
        </form>
      </div>
    </DashboardShell>
  )
}
