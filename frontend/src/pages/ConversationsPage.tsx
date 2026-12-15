import React, { useEffect, useState } from 'react'
import { Bot, MessagesSquare, Search, User } from 'lucide-react'
import { EmptyState, ErrorState, LoadingState } from '../components/States'
import { api } from '../services/api'
import type { ConversationDetail, ConversationSummary } from '../types'

export function ConversationsPage() {
  const [conversations, setConversations] = useState<ConversationSummary[]>([])
  const [selected, setSelected] = useState<ConversationDetail | null>(null)
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [loadingDetail, setLoadingDetail] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const loadList = async (q?: string) => {
    setLoading(true)
    setError(null)
    try {
      const res = await api.listConversations(q)
      setConversations(res)
      if (res.length > 0 && !selected) {
        void selectConversation(res[0].id)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load conversations.')
    } finally {
      setLoading(false)
    }
  }

  const selectConversation = async (id: string) => {
    setLoadingDetail(true)
    try {
      const detail = await api.getConversationDetail(id)
      setSelected(detail)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load conversation messages.')
    } finally {
      setLoadingDetail(false)
    }
  }

  useEffect(() => {
    void loadList()
  }, [])

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    void loadList(search.trim() || undefined)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Conversation History
          </h1>
          <p className="text-sm text-slate-500">
            Review visitor transcripts across AI Chat Studio and the embeddable website widget
          </p>
        </div>
        <form onSubmit={handleSearch} className="flex gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search sessions or messages..."
              className="rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-emerald-500 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl bg-navy-900 px-4 py-2 text-sm font-semibold text-white hover:bg-navy-800"
          >
            Search
          </button>
        </form>
      </div>

      {loading ? (
        <LoadingState message="Loading conversation logs..." />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void loadList()} />
      ) : conversations.length === 0 ? (
        <EmptyState
          icon={<MessagesSquare className="h-6 w-6" />}
          title="No conversations recorded"
          description="Visitor chats from the web assistant and embeddable widget will appear here."
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Session List */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:col-span-5">
            <div className="divide-y divide-slate-100 max-h-[620px] overflow-y-auto">
              {conversations.map((conv) => (
                <button
                  key={conv.id}
                  onClick={() => void selectConversation(conv.id)}
                  className={`w-full px-4 py-3.5 text-left transition ${
                    selected?.id === conv.id ? 'bg-emerald-50/70' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm text-slate-900 truncate">
                      {conv.visitor_name || `Visitor (${conv.session_id.slice(0, 10)})`}
                    </span>
                    <span className="shrink-0 rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-600">
                      {conv.channel}
                    </span>
                  </div>
                  <p className="mt-1 truncate text-xs text-slate-500">
                    {conv.last_message_preview || 'Empty session'}
                  </p>
                  <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-400">
                    <span>{conv.message_count} messages</span>
                    <span>{new Date(conv.updated_at).toLocaleString()}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Message Transcript */}
          <div className="flex h-[620px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:col-span-7">
            {loadingDetail ? (
              <div className="flex flex-1 items-center justify-center">
                <LoadingState message="Loading transcript..." />
              </div>
            ) : !selected ? (
              <div className="flex flex-1 items-center justify-center p-8 text-sm text-slate-500">
                Select a conversation to view its full transcript.
              </div>
            ) : (
              <>
                <div className="border-b border-slate-100 px-5 py-4">
                  <div className="text-sm font-bold text-slate-900">
                    {selected.visitor_name || `Session ${selected.session_id}`}
                  </div>
                  <div className="text-xs text-slate-500">
                    {selected.visitor_email || 'Anonymous visitor'} • Channel: {selected.channel}
                  </div>
                </div>

                <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50 p-5">
                  {selected.messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex gap-2.5 ${
                        msg.role === 'user' ? 'justify-end' : 'justify-start'
                      }`}
                    >
                      {msg.role !== 'user' && (
                        <div className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-navy-900 text-emerald-400">
                          <Bot className="h-3.5 w-3.5" />
                        </div>
                      )}
                      <div
                        className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-xs leading-relaxed whitespace-pre-wrap shadow-sm ${
                          msg.role === 'user'
                            ? 'bg-navy-900 text-white'
                            : 'bg-white text-slate-800 border border-slate-200'
                        }`}
                      >
                        {msg.content}
                        <div
                          className={`mt-1 text-[10px] ${
                            msg.role === 'user' ? 'text-slate-400' : 'text-slate-400'
                          }`}
                        >
                          {new Date(msg.created_at).toLocaleTimeString()}
                        </div>
                      </div>
                      {msg.role === 'user' && (
                        <div className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-600 text-white">
                          <User className="h-3.5 w-3.5" />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
