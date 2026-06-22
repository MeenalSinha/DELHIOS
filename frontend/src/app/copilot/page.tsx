'use client'

import { useEffect, useState, useRef } from 'react'
import { DashboardShell } from '@/components/layout/DashboardShell'
import { PageHeader } from '@/components/ui/PageHeader'
import { copilotAPI } from '@/lib/api'
import { Send, Bot, User as UserIcon } from 'lucide-react'
import { useAuthStore } from '@/store/auth'

interface Message {
  role: 'user' | 'assistant'
  content: string
}

export default function CopilotPage() {
  const [messages, setMessages] = useState<Message[]>([
    { role: 'assistant', content: "I'm DELHIOS Copilot. Ask me which wards need attention, why complaints are trending, which departments are underperforming, or request today's briefing." }
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [suggestions, setSuggestions] = useState<string[]>([])
  const scrollRef = useRef<HTMLDivElement>(null)
  const { user } = useAuthStore()

  useEffect(() => {
    copilotAPI.suggestions().then((d) => setSuggestions(d.queries)).catch(() => {})
  }, [])

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages])

  const sendMessage = async (text: string) => {
    if (!text.trim()) return
    const newMessages = [...messages, { role: 'user' as const, content: text }]
    setMessages(newMessages)
    setInput('')
    setLoading(true)
    try {
      const res = await copilotAPI.chat(text, newMessages)
      setMessages([...newMessages, { role: 'assistant', content: res.reply }])
    } catch {
      setMessages([...newMessages, { role: 'assistant', content: 'I could not reach the AI service. Please check your connection and try again.' }])
    } finally {
      setLoading(false)
    }
  }

  return (
    <DashboardShell>
      <div className="page-container h-[calc(100vh-52px)] flex flex-col">
        <PageHeader
          eyebrow="09 — Governance Copilot"
          title="AI Copilot."
          description="Natural language access to live city intelligence, powered by Claude."
        />

        <div className="flex-1 card flex flex-col overflow-hidden">
          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-5">
            {messages.map((m, i) => (
              <div key={i} className={`flex gap-3 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                {m.role === 'assistant' && (
                  <div className="w-7 h-7 rounded-full bg-signal flex items-center justify-center flex-shrink-0">
                    <Bot size={14} className="text-ink" />
                  </div>
                )}
                <div className={`max-w-[70%] rounded p-3.5 ${
                  m.role === 'user' ? 'bg-signal text-ink' : 'bg-ink-700 text-ash-700'
                }`}>
                  <p className="text-xs leading-relaxed whitespace-pre-wrap">{m.content}</p>
                </div>
                {m.role === 'user' && (
                  <div className="w-7 h-7 rounded-full bg-ink-600 flex items-center justify-center flex-shrink-0">
                    <UserIcon size={14} className="text-ash-700" />
                  </div>
                )}
              </div>
            ))}
            {loading && (
              <div className="flex gap-3">
                <div className="w-7 h-7 rounded-full bg-signal flex items-center justify-center flex-shrink-0">
                  <Bot size={14} className="text-ink" />
                </div>
                <div className="bg-ink-700 rounded p-3.5">
                  <div className="flex gap-1">
                    <span className="w-1.5 h-1.5 bg-ash-600 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="w-1.5 h-1.5 bg-ash-600 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                    <span className="w-1.5 h-1.5 bg-ash-600 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Suggestions */}
          {messages.length <= 1 && (
            <div className="px-6 pb-3 flex flex-wrap gap-2">
              {suggestions.slice(0, 4).map((s) => (
                <button
                  key={s}
                  onClick={() => sendMessage(s)}
                  className="text-2xs px-3 py-1.5 bg-ink-700 text-ash-600 rounded hover:text-ash-800 hover:bg-ink-600 transition-colors"
                >
                  {s}
                </button>
              ))}
            </div>
          )}

          {/* Input */}
          <form
            onSubmit={(e) => { e.preventDefault(); sendMessage(input) }}
            className="border-t border-ink-600 p-4 flex items-center gap-2"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask DELHIOS Copilot anything about the city..."
              className="input-field flex-1"
              disabled={loading}
            />
            <button type="submit" disabled={loading || !input.trim()} className="btn-primary px-3 disabled:opacity-40">
              <Send size={14} />
            </button>
          </form>
        </div>
      </div>
    </DashboardShell>
  )
}
