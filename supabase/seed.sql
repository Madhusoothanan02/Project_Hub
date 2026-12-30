-- Optional starter seed for ProjectHub Supabase PostgreSQL.
-- Note: The Express backend automatically seeds Supabase on first connection
-- if the `users` table is empty, so running this file is optional.

INSERT INTO public.site_content (id, announcement_banner, academic_integrity_notice, hero_subheadline)
VALUES (
  1,
  'Cohort Grants Open: Reviewed educational seed grants and hardware sponsorships (non-loan) are now accepting proposals.',
  'All projects, templates, and developer engagements on ProjectHub must be used responsibly and cited according to your institution’s academic integrity policies.',
  'One connected workspace to discover project ideas, license original concepts, hire developers, assemble teams, apply for grants, and track delivery from day one.'
)
ON CONFLICT (id) DO NOTHING;

-- Create private storage bucket for protected resumes & final submissions (ignore if exists)
INSERT INTO storage.buckets (id, name, public)
VALUES ('projecthub-files', 'projecthub-files', false)
ON CONFLICT (id) DO NOTHING;
