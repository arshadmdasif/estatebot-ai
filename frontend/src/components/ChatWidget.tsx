import React, { useEffect, useRef, useState } from 'react'
import {
  AlertTriangle,
  BookOpen,
  Bot,
  Building2,
  CheckCircle2,
  MessageSquare,
  Send,
  UserPlus,
  X,
} from 'lucide-react'
import { api, ApiError } from '../services/api'
import type { ChatMessage, Property, SourceReference } from '../types'
import { formatCurrency } from './PropertyCard'

interface WidgetMessage extends ChatMessage {
  sources?: SourceReference[] | null
  recommended_properties?: Property[]
}

export function ChatWidget({
  defaultOpen = false,
  embeddedFrame = false,
}: {
  defaultOpen?: boolean
  embeddedFrame?: boolean
}) {
  const [isOpen, setIsOpen] = useState(defaultOpen || embeddedFrame)
  const [sessionId, setSessionId] = useState<string>(() => {
    const existing = localStorage.getItem('estatebot_widget_session')
    if (existing) return existing
    const created = `widget-${crypto.randomUUID()}`
    localStorage.setItem('estatebot_widget_session', created)
    return created
  })
  const [messages, setMessages] = useState<WidgetMessage[]>([
    {
      id: 'welcome',
      conversation_id: 'welcome',
      role: 'assistant',
      content:
        'Hello! I am EstateBot AI. Ask me about available properties, pricing, viewing policies, or financing — or share your requirements to get matched with a specialist.',
      created_at: new Date().toISOString(),
    },
  ])
  const [input, setInput] = useState('')
  const [isSending, setIsSending] = useState(false)
  const [groqWarning, setGroqWarning] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const [showLeadForm, setShowLeadForm] = useState(false)
  const [leadSubmitted, setLeadSubmitted] = useState(false)
  const [leadSubmitting, setLeadSubmitting] = useState(false)
  const [leadForm, setLeadForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    preferred_location: '',
    budget: '',
    property_type: 'apartment',
    bedrooms: '2',
    additional_requirements: '',
  })

  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isSending, showLeadForm])

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault()
    const trimmed = input.trim()
    if (!trimmed || isSending) return

    setErrorMsg(null)
    const optimisticUser: WidgetMessage = {
      id: `local-${Date.now()}`,
      conversation_id: sessionId,
      role: 'user',
      content: trimmed,
      created_at: new Date().toISOString(),
    }
    setMessages((prev) => [...prev, optimisticUser])
    setInput('')
    setIsSending(true)

    try {
      const res = await api.sendChatMessage({
        session_id: sessionId,
        message: trimmed,
        channel: 'embed_widget',
      })
      setSessionId(res.session_id)
      localStorage.setItem('estatebot_widget_session', res.session_id)
      if (!res.groq_configured && res.configuration_warning) {
        setGroqWarning(res.configuration_warning)
      }
      const assistantBubble: WidgetMessage = {
        ...res.assistant_message,
        sources: res.sources,
        recommended_properties: res.recommended_properties,
      }
      setMessages((prev) => [...prev, assistantBubble])
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : 'Unable to reach EstateBot backend. Check that the server is running.'
      setErrorMsg(msg)
    } finally {
      setIsSending(false)
    }
  }

  const handleLeadSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!leadForm.full_name.trim()) return
    setLeadSubmitting(true)
    setErrorMsg(null)
    try {
      await api.createLead({
        full_name: leadForm.full_name.trim(),
        email: leadForm.email.trim() || undefined,
        phone: leadForm.phone.trim() || undefined,
        preferred_location: leadForm.preferred_location.trim() || undefined,
        budget: leadForm.budget ? Number(leadForm.budget) : undefined,
        property_type: leadForm.property_type || undefined,
        bedrooms: leadForm.bedrooms ? Number(leadForm.bedrooms) : undefined,
        additional_requirements: leadForm.additional_requirements.trim() || undefined,
        source_session_id: sessionId,
        source_channel: 'embed_widget',
      })
      setLeadSubmitted(true)
      setShowLeadForm(false)
      setMessages((prev) => [
        ...prev,
        {
          id: `lead-ok-${Date.now()}`,
          conversation_id: sessionId,
          role: 'assistant',
          content: `Thank you, ${leadForm.full_name}! Your inquiry has been captured and scored for our advisory team. An agent will follow up shortly.`,
          created_at: new Date().toISOString(),
        },
      ])
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save your contact details.')
    } finally {
      setLeadSubmitting(false)
    }
  }

  const windowBox = (
    <div
      className={`flex flex-col overflow-hidden bg-white ${
        embeddedFrame
          ? 'h-screen w-full'
          : 'h-[560px] max-h-[82vh] w-[calc(100vw-2rem)] sm:w-[400px] rounded-2xl border border-slate-200 shadow-2xl'
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between bg-navy-900 px-4 py-3.5 text-white">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500 text-white">
            <Bot className="h-4 w-4" />
          </div>
          <div>
            <div className="text-sm font-semibold leading-tight">EstateBot AI Assistant</div>
            <div className="flex items-center gap-1.5 text-[11px] text-emerald-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Property & Knowledge Support
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          {!leadSubmitted && (
            <button
              type="button"
              onClick={() => setShowLeadForm((v) => !v)}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-emerald-500"
            >
              <UserPlus className="h-3.5 w-3.5" />
              Book Tour
            </button>
          )}
          {!embeddedFrame && (
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close chat widget"
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {groqWarning && (
        <div className="flex items-start gap-2 border-b border-amber-200 bg-amber-50 px-3.5 py-2 text-xs text-amber-800">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
          <span>GROQ_API_KEY not configured — showing verified database & RAG matches only.</span>
        </div>
      )}

      {/* Optional Lead Capture Drawer */}
      {showLeadForm ? (
        <form onSubmit={handleLeadSubmit} className="flex-1 space-y-2.5 overflow-y-auto p-4">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-semibold text-slate-900">Request Viewing or Callback</h4>
            <button
              type="button"
              onClick={() => setShowLeadForm(false)}
              className="text-xs font-medium text-slate-500 hover:text-slate-700"
            >
              Back to chat
            </button>
          </div>
          <input
            required
            type="text"
            placeholder="Full Name *"
            value={leadForm.full_name}
            onChange={(e) => setLeadForm({ ...leadForm, full_name: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="email"
              placeholder="Email Address"
              value={leadForm.email}
              onChange={(e) => setLeadForm({ ...leadForm, email: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
            />
            <input
              type="tel"
              placeholder="Phone Number"
              value={leadForm.phone}
              onChange={(e) => setLeadForm({ ...leadForm, phone: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              placeholder="Preferred Location"
              value={leadForm.preferred_location}
              onChange={(e) => setLeadForm({ ...leadForm, preferred_location: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
            />
            <input
              type="number"
              min="0"
              placeholder="Budget (USD)"
              value={leadForm.budget}
              onChange={(e) => setLeadForm({ ...leadForm, budget: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <select
              value={leadForm.property_type}
              onChange={(e) => setLeadForm({ ...leadForm, property_type: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
            >
              <option value="apartment">Apartment</option>
              <option value="villa">Villa</option>
              <option value="penthouse">Penthouse</option>
              <option value="townhouse">Townhouse</option>
              <option value="duplex">Duplex</option>
              <option value="studio">Studio</option>
              <option value="commercial">Commercial</option>
            </select>
            <input
              type="number"
              min="0"
              max="20"
              placeholder="Bedrooms"
              value={leadForm.bedrooms}
              onChange={(e) => setLeadForm({ ...leadForm, bedrooms: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
            />
          </div>
          <textarea
            rows={2}
            placeholder="Timeline, financing status, or special requirements..."
            value={leadForm.additional_requirements}
            onChange={(e) =>
              setLeadForm({ ...leadForm, additional_requirements: e.target.value })
            }
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={leadSubmitting}
            className="w-full rounded-lg bg-emerald-600 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            {leadSubmitting ? 'Submitting...' : 'Submit Enquiry'}
          </button>
        </form>
      ) : (
        <>
          {/* Messages */}
          <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50 p-3.5">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-sm whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-navy-900 text-white rounded-br-sm'
                      : 'bg-white text-slate-800 border border-slate-200 rounded-bl-sm'
                  }`}
                >
                  {msg.content}
                </div>

                {msg.recommended_properties && msg.recommended_properties.length > 0 && (
                  <div className="mt-2 w-full max-w-[92%] space-y-1.5">
                    {msg.recommended_properties.slice(0, 2).map((prop) => (
                      <div
                        key={prop.id}
                        className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs shadow-sm"
                      >
                        <div className="min-w-0 pr-2">
                          <div className="flex items-center gap-1 font-semibold text-slate-900 truncate">
                            <Building2 className="h-3 w-3 shrink-0 text-emerald-600" />
                            <span className="truncate">{prop.title}</span>
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {prop.location} • {prop.bedrooms} bd • {prop.availability_status}
                          </div>
                        </div>
                        <div className="shrink-0 font-bold text-emerald-700">
                          {formatCurrency(Number(prop.price), prop.currency)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {msg.sources && msg.sources.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1 max-w-[90%]">
                    {msg.sources.map((src, i) => (
                      <span
                        key={`${src.document_id}-${i}`}
                        className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700 border border-emerald-200"
                      >
                        <BookOpen className="h-2.5 w-2.5" />
                        {src.document_title}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {isSending && (
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <div className="flex items-center gap-1 rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 shadow-sm">
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-emerald-500 [animation-delay:-0.2s]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-emerald-500 [animation-delay:-0.1s]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-emerald-500" />
                </div>
              </div>
            )}

            {errorMsg && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {errorMsg}
              </div>
            )}

            {leadSubmitted && (
              <div className="flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Lead saved to agency dashboard
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Lead Capture Trigger */}
          <div className="border-t border-slate-200 bg-slate-50 px-3 py-2">
            <button
              type="button"
              onClick={() => setShowLeadForm(true)}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100"
            >
              <UserPlus className="h-3.5 w-3.5" />
              Request a Viewing / Callback
            </button>
          </div>

          {/* Input */}
          <form
            onSubmit={handleSend}
            className="flex items-center gap-2 border-t border-slate-200 bg-white p-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about properties, prices, financing..."
              className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              disabled={!input.trim() || isSending}
              aria-label="Send message"
              className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-600 text-white transition hover:bg-emerald-700 disabled:opacity-40"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </>
      )}
    </div>
  )

  if (embeddedFrame) {
    return windowBox
  }

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3">
      {isOpen && windowBox}
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        aria-label="Toggle EstateBot AI Chat Widget"
        className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-600 text-white shadow-xl ring-4 ring-emerald-500/20 transition hover:scale-105 hover:bg-emerald-700"
      >
        {isOpen ? <X className="h-6 w-6" /> : <MessageSquare className="h-6 w-6" />}
      </button>
    </div>
  )
}
