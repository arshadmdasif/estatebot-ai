import React, { useEffect, useState } from 'react'
import {
  BookOpen,
  FileText,
  RefreshCw,
  Search,
  Trash2,
  Upload,
} from 'lucide-react'
import { EmptyState, ErrorState, LoadingState } from '../components/States'
import { api } from '../services/api'
import type {
  KnowledgeDocument,
  KnowledgeDocumentDetail,
  KnowledgeSearchHit,
} from '../types'

export function KnowledgeBasePage() {
  const [docs, setDocs] = useState<KnowledgeDocument[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [docTitle, setDocTitle] = useState('')
  const [uploading, setUploading] = useState(false)
  const [reindexingId, setReindexingId] = useState<string | null>(null)

  const [detailDoc, setDetailDoc] = useState<KnowledgeDocumentDetail | null>(null)

  const [searchQuery, setSearchQuery] = useState('')
  const [searchHits, setSearchHits] = useState<KnowledgeSearchHit[]>([])
  const [searching, setSearching] = useState(false)

  const loadDocs = async () => {
    setLoading(true)
    setError(null)
    try {
      const list = await api.listDocuments()
      setDocs(list)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load knowledge documents.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadDocs()
  }, [])

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedFile) return
    setUploading(true)
    setError(null)
    try {
      await api.uploadDocument(selectedFile, docTitle.trim() || undefined)
      setSelectedFile(null)
      setDocTitle('')
      await loadDocs()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Document upload failed.')
    } finally {
      setUploading(false)
    }
  }

  const handleReindex = async (id: string) => {
    setReindexingId(id)
    setError(null)
    try {
      await api.reindexDocument(id)
      await loadDocs()
      if (detailDoc?.id === id) {
        const refreshed = await api.getDocumentDetail(id)
        setDetailDoc(refreshed)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Re-indexing failed.')
    } finally {
      setReindexingId(null)
    }
  }

  const handleDelete = async (doc: KnowledgeDocument) => {
    if (!window.confirm(`Delete knowledge document "${doc.title}" and all vector chunks?`)) return
    try {
      await api.deleteDocument(doc.id)
      if (detailDoc?.id === doc.id) setDetailDoc(null)
      await loadDocs()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete document.')
    }
  }

  const handleInspect = async (id: string) => {
    try {
      const detail = await api.getDocumentDetail(id)
      setDetailDoc(detail)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to inspect document chunks.')
    }
  }

  const handleVectorSearch = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!searchQuery.trim()) return
    setSearching(true)
    try {
      const hits = await api.searchKnowledge(searchQuery.trim(), 4)
      setSearchHits(hits)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Vector search failed.')
    } finally {
      setSearching(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Knowledge Base (RAG Pipeline)
        </h1>
        <p className="text-sm text-slate-500">
          Upload PDF or TXT agency documents, generate Sentence Transformer embeddings, and store in
          PostgreSQL pgvector
        </p>
      </div>

      {/* Upload + Vector Search Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        <form
          onSubmit={handleUpload}
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4"
        >
          <div className="flex items-center gap-2">
            <Upload className="h-4 w-4 text-emerald-600" />
            <h2 className="text-base font-semibold text-slate-900">Upload & Index Document</h2>
          </div>
          <input
            type="text"
            placeholder="Document Title (optional — defaults to filename)"
            value={docTitle}
            onChange={(e) => setDocTitle(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none"
          />
          <input
            type="file"
            accept=".pdf,.txt"
            onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
            className="block w-full text-xs text-slate-600 file:mr-4 file:rounded-xl file:border-0 file:bg-emerald-50 file:px-4 file:py-2 file:text-xs file:font-semibold file:text-emerald-700 hover:file:bg-emerald-100"
          />
          <button
            type="submit"
            disabled={!selectedFile || uploading}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-40"
          >
            <Upload className="h-4 w-4" />
            {uploading ? 'Extracting & Embedding...' : 'Upload & Index to pgvector'}
          </button>
        </form>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2">
            <Search className="h-4 w-4 text-emerald-600" />
            <h2 className="text-base font-semibold text-slate-900">Test Vector Retrieval</h2>
          </div>
          <form onSubmit={handleVectorSearch} className="flex gap-2">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="e.g., What are the buyer closing costs?"
              className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!searchQuery.trim() || searching}
              className="rounded-xl bg-navy-900 px-4 py-2 text-sm font-semibold text-white hover:bg-navy-800 disabled:opacity-40"
            >
              {searching ? 'Searching...' : 'Retrieve'}
            </button>
          </form>

          {searchHits.length > 0 && (
            <div className="max-h-44 space-y-2 overflow-y-auto">
              {searchHits.map((hit, i) => (
                <div
                  key={`${hit.document_id}-${i}`}
                  className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-3 text-xs"
                >
                  <div className="flex items-center justify-between font-semibold text-slate-800">
                    <span>
                      {hit.document_title} (Chunk #{hit.chunk_index})
                    </span>
                    <span className="text-emerald-700">
                      {Math.round(hit.similarity * 100)}% similarity
                    </span>
                  </div>
                  <p className="mt-1 text-slate-600 line-clamp-3">{hit.content}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {error && <ErrorState message={error} onRetry={loadDocs} />}

      {loading ? (
        <LoadingState message="Loading indexed documents..." />
      ) : docs.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-6 w-6" />}
          title="No documents indexed yet"
          description="Upload a PDF or TXT document above to enable RAG answers in the AI assistant."
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:col-span-7">
            <div className="divide-y divide-slate-100">
              {docs.map((doc) => (
                <div
                  key={doc.id}
                  onClick={() => void handleInspect(doc.id)}
                  className={`flex cursor-pointer items-center justify-between gap-4 p-4 transition ${
                    detailDoc?.id === doc.id ? 'bg-emerald-50/50' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
                      <FileText className="h-5 w-5 text-emerald-600" />
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-slate-900">
                        {doc.title}
                      </div>
                      <div className="text-xs text-slate-500">
                        {doc.filename} • {doc.file_type.toUpperCase()} • {doc.chunk_count} chunks •{' '}
                        {(doc.file_size_bytes / 1024).toFixed(1)} KB
                      </div>
                    </div>
                  </div>

                  <div
                    className="flex shrink-0 items-center gap-2"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        doc.status === 'indexed'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-rose-50 text-rose-700'
                      }`}
                    >
                      {doc.status}
                    </span>
                    <button
                      onClick={() => void handleReindex(doc.id)}
                      disabled={reindexingId === doc.id}
                      title="Re-index document"
                      className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100"
                    >
                      <RefreshCw
                        className={`h-4 w-4 ${reindexingId === doc.id ? 'animate-spin' : ''}`}
                      />
                    </button>
                    <button
                      onClick={() => void handleDelete(doc)}
                      title="Delete document"
                      className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-5">
            {!detailDoc ? (
              <div className="py-12 text-center text-xs text-slate-500">
                Click a document on the left to inspect its stored chunks.
              </div>
            ) : (
              <div className="space-y-3">
                <div className="border-b border-slate-100 pb-3">
                  <h3 className="text-sm font-bold text-slate-900">{detailDoc.title}</h3>
                  <p className="text-xs text-slate-500">
                    {detailDoc.chunks.length} embedded vector chunks (384-dim)
                  </p>
                </div>
                <div className="max-h-96 space-y-2.5 overflow-y-auto pr-1">
                  {detailDoc.chunks.map((chunk) => (
                    <div
                      key={chunk.id}
                      className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs"
                    >
                      <div className="mb-1 flex justify-between font-semibold text-slate-700">
                        <span>Chunk #{chunk.chunk_index}</span>
                        <span className="text-slate-400">~{chunk.token_estimate} tokens</span>
                      </div>
                      <p className="whitespace-pre-wrap text-slate-600">{chunk.content}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
