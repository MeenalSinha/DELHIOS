export interface Complaint {
  id: string
  complaint_number: string
  title: string
  description: string
  category: string
  status: string
  severity: string
  intake_channel: string
  latitude?: number
  longitude?: number
  address?: string
  ward_id?: string
  citizen_id?: string
  department_id?: string
  assigned_officer_id?: string
  ai_category_confidence?: number
  sla_deadline?: string
  sla_breached: boolean
  citizen_rating?: number
  citizen_verified: boolean
  escalation_level?: string
  created_at: string
  resolved_at?: string
  images: string[]
}

export interface Ward {
  id: string
  ward_number: number
  name: string
  district: string
  zone: string
  latitude: number
  longitude: number
  population: number
  area_sqkm: number
  health_score: number
  water_score: number
  electricity_score: number
  roads_score: number
  sanitation_score: number
  traffic_score: number
  risk_level: 'green' | 'yellow' | 'red'
}

export interface Department {
  id: string
  name: string
  code: string
  head_name: string
  contact_email: string
  contact_phone: string
  categories: string[]
  sla_hours: number
  samadhan_score: number
  resolution_rate: number
  avg_resolution_hours: number
  citizen_satisfaction: number
  active_complaints: number
  total_resolved: number
}

export interface Prediction {
  id: string
  ward_id: string
  ward_name: string
  category: string
  prediction_date: string
  probability: number
  predicted_severity: string
  confidence_score: number
  predicted_complaint_count: number
  trend_direction: string
  key_factors: string[]
  recommended_actions: string[]
}

export interface RootCauseChain {
  id: string
  title: string
  root_cause: string
  affected_categories: string[]
  evidence_chain: { step: number; event: string; ward: string; confidence: number }[]
  dependency_graph: { nodes: any[]; edges: any[] }
  recommended_intervention: string
  estimated_impact_score: number
  confidence: number
  status: string
  created_at: string
}

export const CATEGORY_LABELS: Record<string, string> = {
  water: 'Water',
  roads: 'Roads',
  electricity: 'Electricity',
  sanitation: 'Sanitation',
  drainage: 'Drainage',
  public_safety: 'Public Safety',
  environment: 'Environment',
  traffic: 'Traffic',
  healthcare: 'Healthcare',
  others: 'Others',
}

export const STATUS_LABELS: Record<string, string> = {
  submitted: 'Submitted',
  assigned: 'Assigned',
  in_progress: 'In Progress',
  resolved: 'Resolved',
  escalated: 'Escalated',
  closed: 'Closed',
  rejected: 'Rejected',
}

export const SEVERITY_LABELS: Record<string, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  critical: 'Critical',
}
