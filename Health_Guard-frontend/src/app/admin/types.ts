export interface AdminPage<T> {
  data: T[];
  current_page: number;
  last_page: number;
  total: number;
}

export interface AdminClaimSummary {
  id: number;
  claim_id: string;
  client_id: string | null;
  client_name: string;
  provider_name: string;
  type: string;
  disease_name: string | null;
  amount: string;
  approved_amount: string | null;
  status: string;
  date_submitted: string;
  assigned_to: number | null;
  assigned_analyst: string | null;
  sla_due_at: string | null;
}

export interface AdminClaimDetail {
  claim: AdminClaimSummary & {
    notes: string | null;
    description: string | null;
    service_date: string | null;
  };
  documents: AdminDocument[];
  history: {
    id: number;
    event: string;
    from_status: string | null;
    to_status: string | null;
    notes: string | null;
    created_at: string;
    actor: string | null;
  }[];
  payment: AdminPayment | null;
}

export interface AdminDocument {
  id: number;
  claim_id: string | null;
  file_name: string;
  mime_type: string;
  file_size: number;
  created_at: string;
}

export interface AdminPayment {
  id: number;
  claim_id: string | null;
  status: "paid" | "settled";
  amount: string;
  reference: string;
  paid_at: string;
  settled_at: string | null;
}

export interface AdminUser {
  id: number;
  client_id: string | null;
  name: string;
  email: string;
  role: "client" | "analyst";
  is_active: boolean;
  email_verified_at: string | null;
  two_factor_enabled: boolean;
  phone?: string | null;
  address?: string | null;
  date_of_birth?: string | null;
  claims_count?: number;
  assignments_count?: number;
}

export interface AdminCatalogItem {
  id: number;
  name: string;
  code: string;
  is_active: boolean;
  address?: string | null;
  diagnosis_code?: string | null;
  coverage_limit?: string | null;
  coverage_rules?: string | null;
}

export interface AdminCatalogs {
  providers: AdminCatalogItem[];
  categories: AdminCatalogItem[];
}

export interface AdminOverviewData {
  claims: {
    total: number;
    amount: string;
    by_status: { status: string; count: number; amount: string }[];
    pending_overdue: number;
    unassigned: number;
  };
  payments: { status: string; count: number; amount: string }[];
  accounts: { role: string; count: number }[];
  recent_claims: {
    id: number;
    claim_id: string;
    client_name: string;
    status: string;
    amount: string;
    date_submitted: string;
  }[];
  recent_activity: {
    id: number;
    claim_id: string | null;
    event: string;
    from_status: string | null;
    to_status: string | null;
    created_at: string;
  }[];
  administrator: { name: string; email: string; last_login_at: string | null };
}

export interface AdminAuditEntry {
  id: number;
  administrator: string | null;
  action: string;
  target_type: string | null;
  target_id: string | null;
  outcome: string;
  changes: Record<string, unknown> | null;
  ip: string | null;
  created_at: string;
}

export interface AdminNotificationEntry {
  id: number;
  user_id: number;
  type: string;
  title: string;
  body: string;
  claim_id: string | null;
  is_read: boolean;
  created_at: string;
}

export interface AdminSettings {
  max_amount: string;
  sla_hours: number;
  retention_days: number;
  frontend_url: string;
  features: Record<string, boolean>;
  note: string;
}

export interface AdminDeletionRequest {
  id: number;
  user_id: number | null;
  status: string;
  reason: string | null;
  review_notes: string | null;
  created_at: string;
}
