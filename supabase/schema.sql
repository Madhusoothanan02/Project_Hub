-- ProjectHub Supabase PostgreSQL Schema
-- Run this script once in your Supabase Dashboard -> SQL Editor.
-- All tables enable Row Level Security (RLS); the Express backend accesses them
-- strictly server-side using SUPABASE_SERVICE_ROLE_KEY (never exposed to browsers).

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Users
CREATE TABLE IF NOT EXISTS public.users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  mobile TEXT NOT NULL DEFAULT '',
  college TEXT NOT NULL,
  department TEXT NOT NULL,
  roles TEXT[] NOT NULL DEFAULT ARRAY['student']::TEXT[],
  password_hash TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  email_verified BOOLEAN NOT NULL DEFAULT FALSE,
  verification_code TEXT,
  terms_accepted BOOLEAN NOT NULL DEFAULT FALSE,
  share_contact BOOLEAN NOT NULL DEFAULT FALSE,
  avatar_initials TEXT NOT NULL DEFAULT 'PH',
  wallet_balance INTEGER NOT NULL DEFAULT 0 CHECK (wallet_balance >= 0),
  pending_balance INTEGER NOT NULL DEFAULT 0 CHECK (pending_balance >= 0),
  joined_at TEXT NOT NULL,
  bio TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Marketplace Projects (Buy Ideas)
CREATE TABLE IF NOT EXISTS public.projects (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  short_summary TEXT NOT NULL,
  problem TEXT NOT NULL,
  solution TEXT NOT NULL,
  tech_stack TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  estimated_budget INTEGER NOT NULL DEFAULT 0,
  price INTEGER NOT NULL DEFAULT 0 CHECK (price >= 0),
  difficulty TEXT NOT NULL,
  licence TEXT NOT NULL,
  seller_id TEXT NOT NULL,
  seller_name TEXT NOT NULL,
  seller_college TEXT NOT NULL,
  ownership_confirmed BOOLEAN NOT NULL DEFAULT TRUE,
  uniqueness TEXT,
  proof_type TEXT,
  proof_ref TEXT,
  proof_file_id TEXT,
  proof_file_name TEXT,
  image_url TEXT,
  accent_color TEXT NOT NULL DEFAULT '#1d4ed8',
  rating NUMERIC(3,2) NOT NULL DEFAULT 5.0,
  review_count INTEGER NOT NULL DEFAULT 0,
  featured BOOLEAN NOT NULL DEFAULT FALSE,
  status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Pending Review', 'Archived')),
  created_at TEXT NOT NULL,
  deliverables TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[]
);

-- 3. Sell Ideas Submissions
CREATE TABLE IF NOT EXISTS public.idea_submissions (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  owner_name TEXT NOT NULL,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  problem TEXT NOT NULL,
  solution TEXT NOT NULL,
  uniqueness TEXT NOT NULL,
  tech_stack TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  expected_price INTEGER NOT NULL DEFAULT 0,
  estimated_budget INTEGER,
  difficulty TEXT,
  licence TEXT,
  deliverables TEXT[] DEFAULT ARRAY[]::TEXT[],
  ownership_declared BOOLEAN NOT NULL DEFAULT TRUE,
  proof_type TEXT,
  proof_ref TEXT,
  proof_file_id TEXT,
  proof_file_name TEXT,
  linked_project_id TEXT,
  status TEXT NOT NULL DEFAULT 'Submitted'
    CHECK (status IN ('Submitted', 'Under Review', 'Offer Made', 'Agreement Signed', 'Paid', 'Declined')),
  admin_offer INTEGER,
  admin_notes TEXT,
  agreement_accepted BOOLEAN DEFAULT FALSE,
  created_at TEXT NOT NULL
);

-- 4. Idea Bank (Get Project Ideas)
CREATE TABLE IF NOT EXISTS public.idea_bank (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  difficulty TEXT NOT NULL,
  estimated_budget INTEGER NOT NULL DEFAULT 0,
  access_price INTEGER NOT NULL DEFAULT 0,
  is_free BOOLEAN NOT NULL DEFAULT FALSE,
  summary TEXT NOT NULL,
  problem_outline TEXT NOT NULL,
  suggested_stack TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  module_outline TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  unlocked_by TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[]
);

-- 5. Developer Profiles
CREATE TABLE IF NOT EXISTS public.developers (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  name TEXT NOT NULL,
  title TEXT NOT NULL,
  college TEXT NOT NULL,
  department TEXT NOT NULL,
  skills TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  bio TEXT NOT NULL,
  portfolio JSONB NOT NULL DEFAULT '[]'::JSONB,
  rating NUMERIC(3,2) NOT NULL DEFAULT 5.0,
  completed_projects INTEGER NOT NULL DEFAULT 0,
  availability TEXT NOT NULL,
  expected_rate INTEGER NOT NULL DEFAULT 0,
  rate_unit TEXT NOT NULL DEFAULT 'per hour',
  share_contact BOOLEAN NOT NULL DEFAULT FALSE,
  contact_email TEXT,
  contact_mobile TEXT,
  accent_color TEXT NOT NULL DEFAULT '#0284c7'
);

-- 6. Project Teams
CREATE TABLE IF NOT EXISTS public.teams (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  project_title TEXT NOT NULL,
  category TEXT NOT NULL,
  description TEXT NOT NULL,
  owner_id TEXT NOT NULL,
  owner_name TEXT NOT NULL,
  open_roles TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  members JSONB NOT NULL DEFAULT '[]'::JSONB,
  status TEXT NOT NULL DEFAULT 'Recruiting' CHECK (status IN ('Recruiting', 'Active', 'Completed')),
  created_at TEXT NOT NULL
);

-- 7. Team Invitations
CREATE TABLE IF NOT EXISTS public.team_invitations (
  id TEXT PRIMARY KEY,
  team_id TEXT NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  team_name TEXT NOT NULL,
  from_user_id TEXT NOT NULL,
  from_user_name TEXT NOT NULL,
  to_user_id TEXT NOT NULL,
  to_user_name TEXT NOT NULL,
  role_needed TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Accepted', 'Rejected')),
  created_at TEXT NOT NULL
);

-- 8. Job Postings
CREATE TABLE IF NOT EXISTS public.jobs (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  posted_by_id TEXT NOT NULL,
  posted_by_name TEXT NOT NULL,
  organization TEXT NOT NULL,
  category TEXT NOT NULL,
  work_type TEXT NOT NULL,
  budget_min INTEGER NOT NULL DEFAULT 0,
  budget_max INTEGER NOT NULL DEFAULT 0,
  duration TEXT NOT NULL,
  skills TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  description TEXT NOT NULL,
  deliverables TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  status TEXT NOT NULL DEFAULT 'Open' CHECK (status IN ('Open', 'Closed')),
  applicants_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

-- 9. Job Applications
CREATE TABLE IF NOT EXISTS public.job_applications (
  id TEXT PRIMARY KEY,
  job_id TEXT NOT NULL REFERENCES public.jobs(id) ON DELETE CASCADE,
  job_title TEXT NOT NULL,
  applicant_id TEXT NOT NULL,
  applicant_name TEXT NOT NULL,
  resume_file_id TEXT,
  resume_file_name TEXT NOT NULL,
  cover_note TEXT NOT NULL,
  expected_pay INTEGER NOT NULL DEFAULT 0,
  portfolio_url TEXT,
  status TEXT NOT NULL DEFAULT 'Submitted'
    CHECK (status IN ('Submitted', 'Shortlisted', 'Interview', 'Accepted', 'Rejected')),
  created_at TEXT NOT NULL
);

-- 10. Funding Applications (Non-Loan Grants & Sponsorships)
CREATE TABLE IF NOT EXISTS public.funding_applications (
  id TEXT PRIMARY KEY,
  applicant_id TEXT NOT NULL,
  applicant_name TEXT NOT NULL,
  college TEXT NOT NULL,
  project_title TEXT NOT NULL,
  category TEXT NOT NULL,
  funding_type TEXT NOT NULL,
  requested_amount INTEGER NOT NULL DEFAULT 0,
  summary TEXT NOT NULL,
  development_plan TEXT NOT NULL,
  team_details TEXT NOT NULL,
  budget_breakdown JSONB NOT NULL DEFAULT '[]'::JSONB,
  academic_integrity_confirmed BOOLEAN NOT NULL DEFAULT TRUE,
  proof_type TEXT,
  proof_ref TEXT,
  proof_file_id TEXT,
  proof_file_name TEXT,
  status TEXT NOT NULL DEFAULT 'Pending'
    CHECK (status IN ('Pending', 'Under Review', 'Approved', 'Changes Requested', 'Declined')),
  reviewer_note TEXT,
  created_at TEXT NOT NULL
);

-- 11. Transactions (Never stores CVV, PIN, or banking passwords)
CREATE TABLE IF NOT EXISTS public.transactions (
  id TEXT PRIMARY KEY,
  reference TEXT NOT NULL UNIQUE,
  user_id TEXT NOT NULL,
  user_name TEXT NOT NULL,
  counterparty_id TEXT,
  counterparty_name TEXT,
  item_type TEXT NOT NULL,
  item_id TEXT NOT NULL,
  item_title TEXT NOT NULL,
  base_amount INTEGER NOT NULL DEFAULT 0,
  platform_fee INTEGER NOT NULL DEFAULT 0,
  total_amount INTEGER NOT NULL DEFAULT 0,
  method TEXT NOT NULL,
  masked_instrument TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Verified' CHECK (status IN ('Verified', 'Pending', 'Refunded')),
  created_at TEXT NOT NULL
);

-- 12. Tracked Projects (8-Stage Delivery Pipeline)
CREATE TABLE IF NOT EXISTS public.tracked_projects (
  id TEXT PRIMARY KEY,
  reference TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  buyer_id TEXT NOT NULL,
  buyer_name TEXT NOT NULL,
  developer_id TEXT,
  developer_name TEXT,
  stage TEXT NOT NULL,
  progress_percent INTEGER NOT NULL DEFAULT 10,
  due_date TEXT NOT NULL,
  updates JSONB NOT NULL DEFAULT '[]'::JSONB,
  updated_at TEXT NOT NULL
);

-- 13. Reviews & Ratings
CREATE TABLE IF NOT EXISTS public.reviews (
  id TEXT PRIMARY KEY,
  target_type TEXT NOT NULL CHECK (target_type IN ('project', 'developer', 'platform')),
  target_id TEXT NOT NULL,
  target_title TEXT NOT NULL,
  author_id TEXT NOT NULL,
  author_name TEXT NOT NULL,
  author_role TEXT NOT NULL,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  title TEXT NOT NULL,
  comment TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Published'
    CHECK (status IN ('Published', 'Pending Moderation', 'Flagged', 'Hidden')),
  created_at TEXT NOT NULL
);

-- 14. Project Submissions (Final Deliverables)
CREATE TABLE IF NOT EXISTS public.project_submissions (
  id TEXT PRIMARY KEY,
  tracked_project_id TEXT NOT NULL,
  project_title TEXT NOT NULL,
  submitted_by_id TEXT NOT NULL,
  submitted_by_name TEXT NOT NULL,
  source_code_ref TEXT NOT NULL,
  report_file_name TEXT NOT NULL,
  documentation_file_name TEXT NOT NULL,
  screenshot_file_names TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  demo_video_url TEXT NOT NULL,
  notes TEXT DEFAULT '',
  uploaded_file_ids TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  status TEXT NOT NULL DEFAULT 'Submitted'
    CHECK (status IN ('Submitted', 'Approved', 'Revision Requested')),
  created_at TEXT NOT NULL
);

-- 15. Notifications
CREATE TABLE IF NOT EXISTS public.notifications (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  category TEXT NOT NULL,
  read BOOLEAN NOT NULL DEFAULT FALSE,
  link_page TEXT,
  created_at TEXT NOT NULL
);

-- 16. Direct Messages
CREATE TABLE IF NOT EXISTS public.messages (
  id TEXT PRIMARY KEY,
  thread_id TEXT NOT NULL,
  thread_title TEXT NOT NULL,
  from_user_id TEXT NOT NULL,
  from_user_name TEXT NOT NULL,
  to_user_id TEXT NOT NULL,
  to_user_name TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at TEXT NOT NULL
);

-- 17. Support Tickets, Complaints & Refunds
CREATE TABLE IF NOT EXISTS public.support_tickets (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('Help', 'Feedback', 'Complaint', 'Refund Request')),
  subject TEXT NOT NULL,
  related_ref TEXT,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Open' CHECK (status IN ('Open', 'In Review', 'Resolved')),
  admin_reply TEXT,
  created_at TEXT NOT NULL
);

-- 18. Protected Upload Metadata
CREATE TABLE IF NOT EXISTS public.uploads (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL,
  original_name TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL,
  purpose TEXT NOT NULL CHECK (purpose IN ('resume', 'submission', 'document')),
  storage_path TEXT,
  created_at TEXT NOT NULL
);

-- 19. Site Content Notices
CREATE TABLE IF NOT EXISTS public.site_content (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  announcement_banner TEXT NOT NULL,
  academic_integrity_notice TEXT NOT NULL,
  hero_subheadline TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 20. Admin Credentials (First-run claim hash when ADMIN_PASSCODE env var is unset)
CREATE TABLE IF NOT EXISTS public.admin_credentials (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  email TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  claimed_at TEXT NOT NULL
);

-- 21. User Activity Tracking Logs
CREATE TABLE IF NOT EXISTS public.user_activity_logs (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  user_name TEXT NOT NULL,
  user_email TEXT,
  action TEXT NOT NULL,
  category TEXT NOT NULL,
  page TEXT NOT NULL,
  details TEXT NOT NULL,
  target_id TEXT,
  created_at TEXT NOT NULL
);

-- Useful Indexes
CREATE INDEX IF NOT EXISTS idx_projects_category ON public.projects(category);
CREATE INDEX IF NOT EXISTS idx_projects_status ON public.projects(status);
CREATE INDEX IF NOT EXISTS idx_idea_submissions_owner ON public.idea_submissions(owner_id);
CREATE INDEX IF NOT EXISTS idx_transactions_user ON public.transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_tracked_projects_buyer ON public.tracked_projects(buyer_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON public.notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_messages_participants ON public.messages(from_user_id, to_user_id);
CREATE INDEX IF NOT EXISTS idx_reviews_target ON public.reviews(target_type, target_id);
CREATE INDEX IF NOT EXISTS idx_activity_user ON public.user_activity_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_activity_created ON public.user_activity_logs(created_at DESC);

-- Enforce strict RLS: deny direct browser anon access; server uses service_role key
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.idea_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.idea_bank ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.developers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.funding_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tracked_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.uploads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_content ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_credentials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_activity_logs ENABLE ROW LEVEL SECURITY;
