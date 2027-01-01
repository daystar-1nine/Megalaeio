export type AccentColor = "red" | "blue" | "yellow";
export type RegistrationStatus = "tba" | "open" | "closed" | "full";
export type ParticipationMode = "unconfirmed" | "individual" | "team" | "either";
export type UserRoleName = "participant" | "coordinator" | "check_in_staff" | "admin";

export interface ApiErrorPayload {
  error: {
    code: string;
    message: string;
    details?: Array<{ field: string; message: string }> | Record<string, unknown>;
  };
}

export interface User {
  id: string;
  email: string;
  full_name: string;
  college: string | null;
  academic_year: string | null;
  branch: string | null;
  phone: string | null;
  is_active: boolean;
  roles: UserRoleName[];
  permissions?: string[];
  created_at: string | null;
}

export interface EventCategory {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  is_poster_group: boolean;
  display_order: number;
  is_active: boolean;
}

export interface Venue {
  id: string;
  name: string;
  building: string | null;
  room: string | null;
  directions: string | null;
  is_confirmed: boolean;
}

export interface CoordinatorContact {
  id: string;
  full_name: string;
  phone: string;
  role_type: "student" | "faculty";
  department: string | null;
  is_confirmed: boolean;
  source_note: string | null;
  display_order: number;
  is_public: boolean;
}

export interface ScheduleEntry {
  id: string;
  event_id: string | null;
  event_name: string | null;
  event_slug: string | null;
  title: string;
  day_date: string;
  start_time: string | null;
  end_time: string | null;
  description: string | null;
  venue: Venue | null;
  is_published: boolean;
}

export interface EventRecord {
  id: string;
  name: string;
  slug: string;
  poster_group: string | null;
  category: EventCategory | null;
  short_summary: string | null;
  description?: string | null;
  rules?: string | null;
  eligibility?: string | null;
  participation_mode: ParticipationMode;
  min_team_size: number | null;
  max_team_size: number | null;
  registration_fee_minor: number | null;
  currency: string;
  requires_payment: boolean;
  prize_details: string | null;
  capacity: number | null;
  registration_opens_at: string | null;
  registration_closes_at: string | null;
  registration_status: RegistrationStatus;
  is_published: boolean;
  banner_url: string | null;
  rulebook_url: string | null;
  visual_key: string;
  accent_color: AccentColor;
  display_order: number;
  venue: Venue | null;
  active_registrations?: number;
  spots_remaining?: number;
  coordinators?: CoordinatorContact[];
  schedule_entries?: ScheduleEntry[];
  updated_at: string | null;
}

export interface TeamMember {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  college: string;
  academic_year: string;
  branch: string;
  is_captain: boolean;
}

export interface Team {
  id: string;
  name: string;
  event_id: string;
  owner_user_id: string;
  members: TeamMember[];
  event_name?: string | null;
  event_slug?: string | null;
  created_at: string | null;
}

export interface PaymentRecord {
  id: string;
  registration_id: string;
  provider: string;
  provider_order_id: string | null;
  provider_payment_id: string | null;
  amount_minor: number;
  currency: string;
  status: "pending" | "authorized" | "succeeded" | "failed" | "refunded";
  is_sandbox: boolean;
  failure_reason: string | null;
  verified_at: string | null;
  created_at: string | null;
  reference_code?: string | null;
  participant_name?: string | null;
}

export interface TicketRecord {
  id: string;
  registration_id: string;
  event_id: string;
  token_hint: string;
  status: "active" | "revoked" | "used";
  issued_at: string | null;
  revoked_at: string | null;
  checked_in: boolean;
  checked_in_at: string | null;
  token?: string;
  reference_code?: string | null;
  event_name?: string | null;
  event_slug?: string | null;
  participant_name?: string | null;
}

export interface RegistrationRecord {
  id: string;
  reference_code: string;
  event_id: string;
  user_id: string;
  team_id: string | null;
  status: "pending" | "awaiting_payment" | "confirmed" | "cancelled" | "rejected";
  participant_name: string;
  participant_email: string;
  participant_phone: string;
  college: string;
  academic_year: string;
  branch: string;
  payment_required_snapshot: boolean;
  fee_amount_minor_snapshot: number | null;
  currency_snapshot: string;
  notes: string | null;
  submitted_at: string | null;
  updated_at: string | null;
  event?: {
    id: string;
    name: string;
    slug: string;
    accent_color: AccentColor;
    participation_mode: ParticipationMode;
  };
  team?: Team | null;
  payments?: PaymentRecord[];
  ticket?: TicketRecord | null;
}

export interface AnnouncementRecord {
  id: string;
  title: string;
  content: string;
  audience: "all" | "participants" | "event";
  event_id: string | null;
  status: "draft" | "published";
  published_at: string | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface SponsorRecord {
  id: string;
  name: string;
  tier: string | null;
  logo_url: string | null;
  website_url: string | null;
  is_approved: boolean;
  display_order: number;
}

export interface GalleryItem {
  id: string;
  title: string;
  caption: string | null;
  image_url: string;
  alt_text: string;
  event_id: string | null;
  is_approved: boolean;
  display_order: number;
}

export interface FAQItem {
  id: string;
  question: string;
  answer: string;
  display_order: number;
  is_published: boolean;
}

export interface ResultRecord {
  id: string;
  event_id: string;
  event_name: string | null;
  event_slug: string | null;
  participant_or_team_name: string;
  rank: number | null;
  score: number | null;
  remarks: string | null;
  is_published: boolean;
  published_at: string | null;
}

export interface AuditLogRecord {
  id: string;
  actor_user_id: string | null;
  actor_email: string | null;
  action: string;
  target_type: string;
  target_id: string | null;
  meta: Record<string, unknown> | null;
  ip_address: string | null;
  created_at: string | null;
}

export interface DashboardStats {
  total_registrations: number;
  confirmed_registrations: number;
  pending_payments_count: number;
  confirmed_payment_minor: number;
  total_check_ins: number;
  events_count: number;
  registrations_by_event: Array<{
    event_id: string;
    name: string;
    slug: string;
    registration_status: RegistrationStatus;
    count: number;
  }>;
  recent_activity: AuditLogRecord[];
}
