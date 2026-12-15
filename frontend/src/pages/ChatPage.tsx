import React, { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  Bot,
  Building2,
  CheckCircle2,
  Plus,
  Send,
  Sparkles,
  User,
  UserPlus,
} from 'lucide-react'
import { PropertyCard } from '../components/PropertyCard'
import { api, ApiError } from '../services/api'
import type { ChatMessage, Property, SourceReference } from '../types'

interface RichMessage extends ChatMessage {
  sources?: SourceReference[] | null
  recommended_properties?: Property[]
}

const SUGGESTED_PROMPTS = [
  'Show me available 3-bedroom homes under $1,000,000',
  'What are your buyer closing costs and mortgage pre-approval rules?',
  'Do you have any villas in Austin or Miami penthouses?',
  'How do I schedule a private property viewing?',
]

export function ChatPage({ standalone = false }: { standalone?: boolean }) {
  const [sessionId, setSessionId] = useState<string>(() => {
    const saved = sessionStorage.getItem('estatebot_chat_session')
    if (saved) return saved
    const created = `chat-${crypto.randomUUID()}`
    sessionStorage.setItem('estatebot_chat_session', created)
    return created
  })

  const [messages, setMessages] = useState<RichMessage[]>([
    {
      id: 'intro',
      conversation_id: 'intro',
      role: 'assistant',
      content:
        'Welcome to EstateBot AI. Ask me about available listings, budgets, bedrooms, locations, or agency policies from our Knowledge Base.',
      created_at: new Date().toISOString(),
    },
  ])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [groqConfigured, setGroqConfigured] = useState<boolean>(true)
  const [configWarning, setConfigWarning] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const [activeSources, setActiveSources] = useState<SourceReference[]>([])
  const [activeProperties, setActiveProperties] = useState<Property[]>([])

  // Lead Capture Modal/Card
  const [showLeadModal, setShowLeadModal] = useState(false)
  const [leadSaved, setLeadSaved] = useState<string | null>(null)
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
    api
      .health()
      .then((h) => {
        setGroqConfigured(h.groq_configured)
        if (!h.groq_configured) {
          setConfigWarning(
            'GROQ_API_KEY is not configured in backend/.env. Property retrieval and pgvector RAG citations still work; configure GROQ_API_KEY to enable live Groq LLM answers.'
          )
        }
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, sending])

  const startNewSession = () => {
    const next = `chat-${crypto.randomUUID()}`
    sessionStorage.setItem('estatebot_chat_session', next)
    setSessionId(next)
    setActiveSources([])
    setActiveProperties([])
    setLeadSaved(null)
    setMessages([
      {
        id: 'intro-' + Date.now(),
        conversation_id: next,
        role: 'assistant',
        content:
          'Started a fresh conversation session. How can I help you find a property today?',
        created_at: new Date().toISOString(),
      },
    ])
  }

  const sendMessage = async (textToSend?: string) => {
    const text = (textToSend ?? input).trim()
    if (!text || sending) return

    setError(null)
    const userMsg: RichMessage = {
      id: `user-${Date.now()}`,
      conversation_id: sessionId,
      role: 'user',
      content: text,
      created_at: new Date().toISOString(),
    }
    setMessages((prev) => [...prev, userMsg])
    if (!textToSend) setInput('')
    setSending(true)

    try {
      const res = await api.sendChatMessage({
        session_id: sessionId,
        message: text,
        channel: 'web_chat',
      })
      setSessionId(res.session_id)
      sessionStorage.setItem('estatebot_chat_session', res.session_id)
      setGroqConfigured(res.groq_configured)
      setConfigWarning(res.configuration_warning || null)
      setActiveSources(res.sources)
      setActiveProperties(res.recommended_properties)

      setMessages((prev) => [
        ...prev,
        {
          ...res.assistant_message,
          sources: res.sources,
          recommended_properties: res.recommended_properties,
        },
      ])
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to communicate with chat server.')
    } finally {
      setSending(false)
    }
  }

  const handleCaptureLead = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!leadForm.full_name.trim()) return
    setLeadSubmitting(true)
    setError(null)
    try {
      const created = await api.createLead({
        full_name: leadForm.full_name.trim(),
        email: leadForm.email.trim() || undefined,
        phone: leadForm.phone.trim() || undefined,
        preferred_location: leadForm.preferred_location.trim() || undefined,
        budget: leadForm.budget ? Number(leadForm.budget) : undefined,
        property_type: leadForm.property_type || undefined,
        bedrooms: leadForm.bedrooms ? Number(leadForm.bedrooms) : undefined,
        additional_requirements: leadForm.additional_requirements.trim() || undefined,
        source_session_id: sessionId,
        source_channel: 'web_chat',
      })
      setLeadSaved(
        `Saved! Qualified as ${created.qualification_status} (${created.lead_score}/100).`
      )
      setShowLeadModal(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit lead enquiry.')
    } finally {
      setLeadSubmitting(false)
    }
  }

  return (
    <div className={standalone ? 'min-h-screen bg-slate-50 p-4 sm:p-6' : 'space-y-4'}>
      <div className="mx-auto max-w-7xl space-y-4">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
          <div className="flex items-center gap-3">
            {standalone && (
              <Link
                to="/"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Home
              </Link>
            )}
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-900 text-emerald-400">
              <Bot className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900">EstateBot AI Chat Studio</h1>
              <p className="text-xs text-slate-500">
                Session: <code className="font-mono">{sessionId.slice(0, 18)}...</code>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowLeadModal(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              <UserPlus className="h-3.5 w-3.5" />
              Save Buyer Enquiry
            </button>
            <button
              type="button"
              onClick={startNewSession}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Plus className="h-3.5 w-3.5" />
              New Session
            </button>
            {standalone && (
              <Link
                to="/dashboard"
                className="rounded-xl bg-navy-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-navy-800"
              >
                Admin Console
              </Link>
            )}
          </div>
        </div>

        {!groqConfigured && configWarning && (
          <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div>
              <span className="font-semibold">Configuration Notice: </span>
              {configWarning}
            </div>
          </div>
        )}

        {leadSaved && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            {leadSaved}
          </div>
        )}

        {/* Main Chat + Context Grid */}
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Chat Thread */}
          <div className="flex h-[640px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:col-span-7">
            <div className="flex-1 space-y-4 overflow-y-auto bg-slate-50/70 p-5">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  {msg.role !== 'user' && (
                    <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-navy-900 text-emerald-400">
                      <Bot className="h-4 w-4" />
                    </div>
                  )}

                  <div className="max-w-[82%] space-y-2">
                    <div
                      className={`rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap shadow-sm ${
                        msg.role === 'user'
                          ? 'bg-navy-900 text-white rounded-br-sm'
                          : 'bg-white text-slate-800 border border-slate-200 rounded-bl-sm'
                      }`}
                    >
                      {msg.content}
                    </div>

                    {msg.model_used && msg.role === 'assistant' && (
                      <div className="text-[11px] text-slate-400">
                        {msg.model_used === 'unconfigured'
                          ? 'Groq API unconfigured — deterministic DB/RAG context shown'
                          : `Generated via ${msg.model_used}`}
                      </div>
                    )}
                  </div>

                  {msg.role === 'user' && (
                    <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
                      <User className="h-4 w-4" />
                    </div>
                  )}
                </div>
              ))}

              {sending && (
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-navy-900 text-emerald-400">
                    <Bot className="h-4 w-4" />
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-500 shadow-sm">
                    Searching property database & pgvector knowledge base...
                  </div>
                </div>
              )}

              {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-700">
                  {error}
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            {/* Suggested Prompts */}
            <div className="flex gap-2 overflow-x-auto border-t border-slate-100 bg-white px-4 py-2.5">
              {SUGGESTED_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => void sendMessage(prompt)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700"
                >
                  <Sparkles className="h-3 w-3 text-emerald-600" />
                  {prompt}
                </button>
              ))}
            </div>

            {/* Input Form */}
            <form
              onSubmit={(e) => {
                e.preventDefault()
                void sendMessage()
              }}
              className="flex items-center gap-3 border-t border-slate-200 bg-white p-4"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about properties, pricing, financing, or schedule a viewing..."
                className="flex-1 rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={!input.trim() || sending}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-40"
              >
                <Send className="h-4 w-4" />
                Send
              </button>
            </form>
          </div>

          {/* Right Context Panel: Matching Properties + Verified RAG Citations */}
          <div className="space-y-4 lg:col-span-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-emerald-600" />
                <h2 className="text-sm font-semibold text-slate-900">
                  Knowledge Base Citations (pgvector)
                </h2>
              </div>
              {activeSources.length === 0 ? (
                <p className="mt-3 text-xs text-slate-500">
                  Ask a question about financing, closing costs, HOA fees, or viewing policies to
                  see verified vector-retrieved excerpts here.
                </p>
              ) : (
                <div className="mt-3 space-y-2.5 max-h-56 overflow-y-auto">
                  {activeSources.map((src, idx) => (
                    <div
                      key={`${src.document_id}-${idx}`}
                      className="rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-900">
                          {src.document_title}
                        </span>
                        <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">
                          {Math.round(src.similarity * 100)}% match
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                        {src.excerpt}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-2">
                <Building2 className="h-4 w-4 text-emerald-600" />
                <h2 className="text-sm font-semibold text-slate-900">
                  Matched Database Properties
                </h2>
              </div>
              {activeProperties.length === 0 ? (
                <p className="mt-3 text-xs text-slate-500">
                  Matching properties from PostgreSQL will appear here when you ask about listings,
                  locations, bedrooms, or budgets.
                </p>
              ) : (
                <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-1 max-h-[340px] overflow-y-auto pr-1">
                  {activeProperties.slice(0, 3).map((prop) => (
                    <PropertyCard key={prop.id} property={prop} compact />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Lead Capture Modal */}
      {showLeadModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">Capture Buyer Enquiry</h3>
              <button
                onClick={() => setShowLeadModal(false)}
                className="text-xs font-semibold text-slate-500 hover:text-slate-700"
              >
                Close
              </button>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Automatically scored using transparent Hot/Warm/Cold rules and linked to this chat
              session.
            </p>
            <form onSubmit={handleCaptureLead} className="mt-4 space-y-3">
              <input
                required
                type="text"
                placeholder="Full Name *"
                value={leadForm.full_name}
                onChange={(e) => setLeadForm({ ...leadForm, full_name: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="email"
                  placeholder="Email Address"
                  value={leadForm.email}
                  onChange={(e) => setLeadForm({ ...leadForm, email: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                />
                <input
                  type="tel"
                  placeholder="Phone Number"
                  value={leadForm.phone}
                  onChange={(e) => setLeadForm({ ...leadForm, phone: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="Preferred Location"
                  value={leadForm.preferred_location}
                  onChange={(e) =>
                    setLeadForm({ ...leadForm, preferred_location: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                />
                <input
                  type="number"
                  min="0"
                  placeholder="Budget (USD)"
                  value={leadForm.budget}
                  onChange={(e) => setLeadForm({ ...leadForm, budget: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={leadForm.property_type}
                  onChange={(e) => setLeadForm({ ...leadForm, property_type: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none"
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
                  placeholder="Bedrooms"
                  value={leadForm.bedrooms}
                  onChange={(e) => setLeadForm({ ...leadForm, bedrooms: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <textarea
                rows={3}
                placeholder="Additional requirements (e.g., pre-approved mortgage, ready to schedule viewing this month)"
                value={leadForm.additional_requirements}
                onChange={(e) =>
                  setLeadForm({ ...leadForm, additional_requirements: e.target.value })
                }
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowLeadModal(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={leadSubmitting}
                  className="rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  {leadSubmitting ? 'Saving...' : 'Submit & Qualify Lead'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
