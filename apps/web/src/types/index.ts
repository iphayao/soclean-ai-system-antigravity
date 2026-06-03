export interface Brand {
  id: number;
  name: string;
  tone_of_voice: string;
  target_audience: string;
  core_values: string[];
  brand_guidelines?: string;
  created_at: string;
  updated_at: string;
}

export interface Product {
  id: number;
  brand_id: number;
  name: string;
  description: string;
  key_benefits: string[];
  target_demographics: string;
  created_at: string;
  updated_at: string;
}

export interface Campaign {
  id: number;
  brand_id: number;
  name: string;
  description: string;
  objective: string;
  start_date?: string;
  end_date?: string;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface ContentItem {
  id: number;
  campaign_id: number;
  title: string;
  body_content: string;
  platform: string;
  status: string;
  embedding?: number[];
  generated_at: string;
  updated_at: string;
}

export interface Approval {
  id: number;
  content_item_id: number;
  status: string;
  reviewer_feedback?: string;
  reviewed_by: string;
  reviewed_at: string;
}

export interface AgentRunStep {
  id: number;
  run_id: number;
  node_name: string;
  status: string;
  inputs?: string;
  outputs?: string;
  created_at: string;
}

export interface AgentRun {
  id: number;
  campaign_id: number;
  status: string;
  created_at: string;
  updated_at: string;
  steps: AgentRunStep[];
  llm_logs?: LLMUsageLog[];
}

export interface LLMUsageLog {
  id: number;
  run_id?: number;
  model_name: string;
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
  created_at: string;
}

export interface PerformanceMetric {
  id: number;
  campaign_id: number;
  platform: string;
  views: number;
  clicks: number;
  conversions: number;
  spend: number;
  date: string;
}

export interface CampaignAnalyticsMetric {
  id: number;
  content_id: number;
  content_title: string;
  platform: string;
  views: number;
  likes: number;
  comments: number;
  shares: number;
  clicks: number;
  add_to_cart: number;
  orders: number;
  revenue: number;
  spend: number;
  roas: number;
  metric_date: string;
}

export interface CampaignAnalyticsAggregates {
  views: number;
  clicks: number;
  spend: number;
  revenue: number;
  orders: number;
  roas: number;
}

export interface CampaignAnalytics {
  campaign_id: number;
  campaign_name: string;
  aggregates: CampaignAnalyticsAggregates;
  metrics: CampaignAnalyticsMetric[];
}

