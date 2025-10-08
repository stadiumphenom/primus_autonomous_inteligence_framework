import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

export type Case = {
  id: string
  title: string
  description: string
  status: 'active' | 'archived' | 'completed'
  created_at: string
  updated_at: string
  user_id: string
  metadata: Record<string, unknown>
}

export type Resource = {
  id: string
  case_id: string
  type: 'api' | 'url' | 'dataset' | 'rss' | 'document'
  source: string
  title: string
  content: Record<string, unknown>
  metadata: Record<string, unknown>
  created_at: string
}

export type Note = {
  id: string
  case_id: string
  content: string
  type: 'insight' | 'lead' | 'observation' | 'simulation_result'
  tags: string[]
  created_at: string
  metadata: Record<string, unknown>
}

export type Simulation = {
  id: string
  case_id: string
  run_count: number
  outcomes: {
    rank: number
    scenario: string
    confidence: number
    reasoning: string
  }[]
  parameters: Record<string, unknown>
  created_at: string
  duration_ms: number
}

export type Person = {
  id: string
  case_id: string
  role: string
  attributes: Record<string, unknown>
  created_at: string
}
