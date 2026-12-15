export interface AdminUser {
  id: string
  email: string
  full_name: string
  role: string
  is_active: boolean
  created_at: string
}

export interface TokenResponse {
  access_token: string
  token_type: string
  user: AdminUser
}

export type PropertyType =
  | 'apartment'
  | 'villa'
  | 'penthouse'
  | 'townhouse'
  | 'commercial'
  | 'studio'
  | 'duplex'

export type AvailabilityStatus = 'available' | 'reserved' | 'sold' | 'under_offer'

export interface Property {
  id: string
  title: string
  description: string
  property_type: PropertyType
  location: string
  price: number
  currency: string
  bedrooms: number
  bathrooms: number
  area_sqft: number
  availability_status: AvailabilityStatus
  image_url: string | null
  features: string[]
  is_demo: boolean
  created_at: string
  updated_at: string
}

export interface PropertyCreateInput {
  title: string
  description: string
  property_type: PropertyType
  location: string
  price: number
  currency?: string
  bedrooms: number
  bathrooms: number
  area_sqft: number
  availability_status: AvailabilityStatus
  image_url?: string | null
  features: string[]
}

export type QualificationStatus = 'HOT' | 'WARM' | 'COLD'
export type PipelineStage = 'new' | 'contacted' | 'viewing_scheduled' | 'closed' | 'archived'

export interface ScoreRuleItem {
  rule: string
  points: number
  max_points: number
  matched: boolean
  signals?: string[]
}

export interface ScoreBreakdown {
  method: string
  total_score: number
  max_score: number
  status: QualificationStatus
  summary: string
  thresholds: Record<string, string>
  rules: ScoreRuleItem[]
}

export interface Lead {
  id: string
  full_name: string
  email: string | null
  phone: string | null
  preferred_location: string | null
  budget: number | null
  property_type: string | null
  bedrooms: number | null
  additional_requirements: string | null
  lead_score: number
  qualification_status: QualificationStatus
  pipeline_stage: PipelineStage
  score_breakdown: ScoreBreakdown
  source_conversation_id: string | null
  source_channel: string
  notes: string | null
  created_at: string
  updated_at: string
}

export interface LeadCreateInput {
  full_name: string
  email?: string
  phone?: string
  preferred_location?: string
  budget?: number
  property_type?: string
  bedrooms?: number
  additional_requirements?: string
  source_session_id?: string
  source_conversation_id?: string
  source_channel?: string
  notes?: string
}

export interface SourceReference {
  document_id: string
  document_title: string
  filename: string
  chunk_index: number
  similarity: number
  excerpt: string
}

export interface ChatMessage {
  id: string
  conversation_id: string
  role: 'user' | 'assistant' | 'system'
  content: string
  sources?: SourceReference[] | null
  recommended_property_ids?: string[] | null
  model_used?: string | null
  created_at: string
}

export interface ChatResponse {
  session_id: string
  conversation_id: string
  user_message: ChatMessage
  assistant_message: ChatMessage
  sources: SourceReference[]
  recommended_properties: Property[]
  groq_configured: boolean
  configuration_warning?: string | null
}

export interface ConversationSummary {
  id: string
  session_id: string
  visitor_name: string | null
  visitor_email: string | null
  channel: string
  status: string
  message_count: number
  last_message_preview: string | null
  last_message_at: string | null
  created_at: string
  updated_at: string
}

export interface ConversationDetail {
  id: string
  session_id: string
  visitor_name: string | null
  visitor_email: string | null
  channel: string
  status: string
  created_at: string
  updated_at: string
  messages: ChatMessage[]
}

export interface KnowledgeDocument {
  id: string
  title: string
  filename: string
  file_type: string
  file_size_bytes: number
  status: string
  chunk_count: number
  error_message: string | null
  is_demo: boolean
  created_at: string
  updated_at: string
}

export interface KnowledgeChunk {
  id: string
  chunk_index: number
  content: string
  token_estimate: number
}

export interface KnowledgeDocumentDetail extends KnowledgeDocument {
  chunks: KnowledgeChunk[]
}

export interface KnowledgeSearchHit {
  document_id: string
  document_title: string
  filename: string
  chunk_index: number
  content: string
  similarity: number
}

export interface ActivityItem {
  id: string
  type: string
  title: string
  description: string
  timestamp: string
  badge: string | null
}

export interface DashboardOverview {
  total_leads: number
  hot_leads: number
  warm_leads: number
  cold_leads: number
  total_properties: number
  available_properties: number
  total_conversations: number
  total_documents: number
  groq_configured: boolean
  qualification_chart: {
    hot: number
    warm: number
    cold: number
  }
  recent_enquiries: Lead[]
  recent_activity: ActivityItem[]
}

export interface SystemSettings {
  app_name: string
  app_env: string
  groq_configured: boolean
  groq_model: string
  embedding_model: string
  embedding_dimension: number
  database_connected: boolean
  pgvector_enabled: boolean
  max_upload_size_mb: number
  cors_origins: string[]
}

export interface HealthStatus {
  status: string
  app: string
  database: string
  pgvector_enabled: boolean
  groq_configured: boolean
  groq_model: string
  embedding_model: string
}
