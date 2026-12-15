import type {
  AdminUser,
  ChatResponse,
  ConversationDetail,
  ConversationSummary,
  DashboardOverview,
  HealthStatus,
  KnowledgeDocument,
  KnowledgeDocumentDetail,
  KnowledgeSearchHit,
  Lead,
  LeadCreateInput,
  Property,
  PropertyCreateInput,
  SystemSettings,
  TokenResponse,
} from '../types'

const API_BASE = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000').replace(/\/$/, '')
const TOKEN_KEY = 'estatebot_admin_token'

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token)
  } else {
    localStorage.removeItem(TOKEN_KEY)
  }
}

export class ApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

async function request<T>(
  path: string,
  options: RequestInit & { auth?: boolean } = {}
): Promise<T> {
  const { auth = false, headers: customHeaders, ...rest } = options
  const headers = new Headers(customHeaders)

  if (!(rest.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  if (auth) {
    const token = getStoredToken()
    if (token) {
      headers.set('Authorization', `Bearer ${token}`)
    }
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...rest,
    headers,
  })

  if (response.status === 204) {
    return undefined as T
  }

  let data: unknown = null
  const text = await response.text()
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      data = { detail: text }
    }
  }

  if (!response.ok) {
    const detail =
      typeof data === 'object' && data !== null && 'detail' in data
        ? String((data as { detail: unknown }).detail)
        : `Request failed with status ${response.status}`
    throw new ApiError(detail, response.status)
  }

  return data as T
}

export const api = {
  baseUrl: API_BASE,

  health: () => request<HealthStatus>('/api/health'),

  // Auth
  login: (email: string, password: string) =>
    request<TokenResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  me: () => request<AdminUser>('/api/auth/me', { auth: true }),
  updateProfile: (full_name: string) =>
    request<AdminUser>('/api/auth/profile', {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify({ full_name }),
    }),
  updatePassword: (current_password: string, new_password: string) =>
    request<{ message: string }>('/api/auth/password', {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify({ current_password, new_password }),
    }),

  // Dashboard
  dashboardOverview: () => request<DashboardOverview>('/api/dashboard/overview', { auth: true }),

  // Properties
  listProperties: (params?: {
    search?: string
    property_type?: string
    availability_status?: string
    bedrooms?: number
  }) => {
    const qs = new URLSearchParams()
    if (params?.search) qs.set('search', params.search)
    if (params?.property_type) qs.set('property_type', params.property_type)
    if (params?.availability_status) qs.set('availability_status', params.availability_status)
    if (params?.bedrooms !== undefined) qs.set('bedrooms', String(params.bedrooms))
    const query = qs.toString()
    return request<{ items: Property[]; total: number }>(
      `/api/properties${query ? `?${query}` : ''}`
    )
  },
  createProperty: (payload: PropertyCreateInput) =>
    request<Property>('/api/properties', {
      method: 'POST',
      auth: true,
      body: JSON.stringify(payload),
    }),
  updateProperty: (id: string, payload: Partial<PropertyCreateInput>) =>
    request<Property>(`/api/properties/${id}`, {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify(payload),
    }),
  deleteProperty: (id: string) =>
    request<void>(`/api/properties/${id}`, {
      method: 'DELETE',
      auth: true,
    }),

  // Leads
  listLeads: (params?: {
    search?: string
    qualification_status?: string
    pipeline_stage?: string
  }) => {
    const qs = new URLSearchParams()
    if (params?.search) qs.set('search', params.search)
    if (params?.qualification_status) qs.set('qualification_status', params.qualification_status)
    if (params?.pipeline_stage) qs.set('pipeline_stage', params.pipeline_stage)
    const query = qs.toString()
    return request<{ items: Lead[]; total: number }>(`/api/leads${query ? `?${query}` : ''}`, {
      auth: true,
    })
  },
  createLead: (payload: LeadCreateInput) =>
    request<Lead>('/api/leads', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateLead: (id: string, payload: Partial<LeadCreateInput> & { pipeline_stage?: string }) =>
    request<Lead>(`/api/leads/${id}`, {
      method: 'PATCH',
      auth: true,
      body: JSON.stringify(payload),
    }),
  deleteLead: (id: string) =>
    request<void>(`/api/leads/${id}`, {
      method: 'DELETE',
      auth: true,
    }),

  // Chat & Conversations
  sendChatMessage: (payload: {
    session_id?: string
    message: string
    channel?: string
    visitor_name?: string
    visitor_email?: string
  }) =>
    request<ChatResponse>('/api/chat', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getChatSession: (sessionId: string) =>
    request<ConversationDetail>(`/api/chat/sessions/${encodeURIComponent(sessionId)}`),
  listConversations: (search?: string) => {
    const qs = search ? `?search=${encodeURIComponent(search)}` : ''
    return request<ConversationSummary[]>(`/api/conversations${qs}`, { auth: true })
  },
  getConversationDetail: (id: string) =>
    request<ConversationDetail>(`/api/conversations/${id}`, { auth: true }),

  // Knowledge Base
  listDocuments: () => request<KnowledgeDocument[]>('/api/knowledge', { auth: true }),
  getDocumentDetail: (id: string) =>
    request<KnowledgeDocumentDetail>(`/api/knowledge/${id}`, { auth: true }),
  uploadDocument: (file: File, title?: string) => {
    const form = new FormData()
    form.append('file', file)
    if (title) form.append('title', title)
    return request<KnowledgeDocument>('/api/knowledge/upload', {
      method: 'POST',
      auth: true,
      body: form,
    })
  },
  reindexDocument: (id: string) =>
    request<KnowledgeDocument>(`/api/knowledge/${id}/reindex`, {
      method: 'POST',
      auth: true,
    }),
  deleteDocument: (id: string) =>
    request<void>(`/api/knowledge/${id}`, {
      method: 'DELETE',
      auth: true,
    }),
  searchKnowledge: (query: string, top_k = 4) =>
    request<KnowledgeSearchHit[]>('/api/knowledge/search', {
      method: 'POST',
      auth: true,
      body: JSON.stringify({ query, top_k }),
    }),

  // Settings
  getSettings: () => request<SystemSettings>('/api/settings', { auth: true }),
}
