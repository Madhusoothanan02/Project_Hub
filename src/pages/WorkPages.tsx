import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Download, Plus, ShieldCheck, Trash2, Upload } from 'lucide-react';
import { formatCurrency, PROJECT_CATEGORIES } from '../config/pages.ts';
import { apiFetch, fileToBase64, getAuthToken } from '../lib/api.ts';
import type {
  FundingApplication,
  FundingBudgetItem,
  FundingProofType,
  JobApplication,
  JobPosting,
  PageId,
  ProjectCategory,
  PublicUser,
  ThankYouContext,
} from '../types.ts';
import { PageHeader } from '../components/ui/PageHeader.tsx';

const FUNDING_PROOF_TYPES: FundingProofType[] = [
  'Faculty / HOD Endorsement Letter',
  'Vendor Quotation / Cost Estimate',
  'Prototype Photo / Lab Report',
  'College ID & Bonafide Certificate',
  'Prior Grant / Sponsor Letter',
  'Bank Account / UPI Verification Slip',
];

async function downloadFundingProof(fileId: string, fileName: string, onError: (m: string) => void) {
  try {
    const token = getAuthToken();
    const res = await fetch(`/api/uploads/${fileId}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) throw new Error('Unable to download funding proof file.');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(url);
  } catch (err: any) {
    onError(err.message);
  }
}

interface JobsPageProps {
  user: PublicUser | null;
  onNavigate: (page: PageId) => void;
  onApplyJob: (jobId: string) => void;
  onToast: (message: string, type?: 'success' | 'error' | 'info') => void;
  onRequireAuth: () => void;
}

export function JobsPage({ user, onNavigate, onApplyJob, onToast, onRequireAuth }: JobsPageProps) {
  const [jobs, setJobs] = useState<JobPosting[]>([]);
  const [showPostForm, setShowPostForm] = useState(false);
  const [form, setForm] = useState({
    title: '',
    organization: '',
    category: 'Web' as ProjectCategory,
    workType: 'Fixed Milestone',
    budgetMin: '5000',
    budgetMax: '10000',
    duration: '2 weeks',
    skills: '',
    description: '',
    deliverables: '',
  });

  const load = () => {
    apiFetch<{ jobs: JobPosting[] }>('/api/jobs')
      .then((res) => setJobs(res.jobs))
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const handlePost = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return onRequireAuth();
    try {
      await apiFetch('/api/jobs', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          budgetMin: Number(form.budgetMin),
          budgetMax: Number(form.budgetMax),
        }),
      });
      setShowPostForm(false);
      setForm({
        title: '',
        organization: '',
        category: 'Web',
        workType: 'Fixed Milestone',
        budgetMin: '5000',
        budgetMax: '10000',
        duration: '2 weeks',
        skills: '',
        description: '',
        deliverables: '',
      });
      load();
      onToast('Job posted successfully.', 'success');
    } catch (err: any) {
      onToast(err.message, 'error');
    }
  };

  return (
    <div className="animate-fade-in">
      <PageHeader
        pageId="jobs"
        breadcrumbs={[{ label: 'Home', page: 'home' }, { label: 'Job Opportunities' }]}
        onNavigate={onNavigate}
        onBack={() => onNavigate('dashboard')}
        action={
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => onNavigate('job-application')}
              className="cursor-pointer rounded-lg border border-white/25 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/20 whitespace-nowrap"
            >
              My Applications
            </button>
            <button
              type="button"
              onClick={() => (user ? setShowPostForm((v) => !v) : onRequireAuth())}
              className="cursor-pointer rounded-lg bg-white px-4 py-2 text-xs font-semibold text-[#500724] hover:bg-pink-50 whitespace-nowrap"
            >
              {showPostForm ? 'Cancel' : 'Post a Job'}
            </button>
          </div>
        }
      />

      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        {showPostForm && (
          <form onSubmit={handlePost} className="rounded-2xl border border-pink-200 bg-white p-6 space-y-4">
            <h2 className="font-heading text-lg font-bold text-slate-900">Post a Project-Based Job</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Job title" className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              <input value={form.organization} onChange={(e) => setForm({ ...form, organization: e.target.value })} placeholder="College lab / organization" className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as ProjectCategory })} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
                {PROJECT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <select value={form.workType} onChange={(e) => setForm({ ...form, workType: e.target.value })} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
                <option>Fixed Milestone</option>
                <option>Hourly Contract</option>
                <option>Part-Time</option>
              </select>
              <input type="number" required value={form.budgetMin} onChange={(e) => setForm({ ...form, budgetMin: e.target.value })} placeholder="Min budget (₹)" className="rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums" />
              <input type="number" required value={form.budgetMax} onChange={(e) => setForm({ ...form, budgetMax: e.target.value })} placeholder="Max budget (₹)" className="rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums" />
            </div>
            <input value={form.skills} onChange={(e) => setForm({ ...form, skills: e.target.value })} placeholder="Required skills (comma separated)" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            <textarea required rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Describe scope, milestones, and expectations..." className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            <input value={form.deliverables} onChange={(e) => setForm({ ...form, deliverables: e.target.value })} placeholder="Deliverables (comma separated)" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            <button type="submit" className="cursor-pointer rounded-lg bg-pink-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-pink-700">
              Publish Job Posting
            </button>
          </form>
        )}

        <div className="space-y-4">
          {jobs.map((job) => (
            <div key={job.id} className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="text-xs text-slate-500">
                    {job.organization} · {job.category} · {job.workType} · {job.duration}
                  </p>
                  <h3 className="mt-1 font-heading text-lg font-semibold text-slate-900">{job.title}</h3>
                  <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600">{job.description}</p>
                  <p className="mt-3 text-xs font-medium text-pink-800">{job.skills.join(' · ')}</p>
                </div>
                <div className="shrink-0 sm:text-right">
                  <p className="font-heading text-lg font-bold tabular-nums text-[#0b1b36]">
                    {formatCurrency(job.budgetMin)} – {formatCurrency(job.budgetMax)}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500 tabular-nums">{job.applicantsCount} applicants</p>
                  <button
                    type="button"
                    onClick={() => onApplyJob(job.id)}
                    className="mt-3 cursor-pointer rounded-lg bg-pink-600 px-4 py-2 text-xs font-semibold text-white hover:bg-pink-700"
                  >
                    Apply Now
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

interface JobApplicationPageProps {
  selectedJobId: string | null;
  onNavigate: (page: PageId) => void;
  onToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

export function JobApplicationPage({ selectedJobId, onNavigate, onToast }: JobApplicationPageProps) {
  const [jobs, setJobs] = useState<JobPosting[]>([]);
  const [apps, setApps] = useState<JobApplication[]>([]);
  const [jobId, setJobId] = useState(selectedJobId || '');
  const [coverNote, setCoverNote] = useState('');
  const [expectedPay, setExpectedPay] = useState('9000');
  const [portfolioUrl, setPortfolioUrl] = useState('');
  const [resumeFileId, setResumeFileId] = useState<string | undefined>();
  const [resumeFileName, setResumeFileName] = useState('');
  const [uploading, setUploading] = useState(false);

  const load = () => {
    apiFetch<{ jobs: JobPosting[] }>('/api/jobs').then((r) => {
      setJobs(r.jobs);
      if (!jobId && r.jobs.length > 0) setJobId(selectedJobId || r.jobs[0].id);
    }).catch(() => {});
    apiFetch<{ applications: JobApplication[] }>('/api/applications')
      .then((r) => setApps(r.applications))
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, [selectedJobId]);

  const handleResumeUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const base64Data = await fileToBase64(file);
      const res = await apiFetch<{ file: { id: string; originalName: string } }>('/api/uploads', {
        method: 'POST',
        body: JSON.stringify({
          fileName: file.name,
          mimeType: file.type || 'application/pdf',
          purpose: 'resume',
          base64Data,
        }),
      });
      setResumeFileId(res.file.id);
      setResumeFileName(res.file.originalName);
      onToast(`Uploaded resume: ${res.file.originalName}`, 'success');
    } catch (err: any) {
      onToast(err.message, 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/applications', {
        method: 'POST',
        body: JSON.stringify({
          jobId,
          coverNote,
          expectedPay: Number(expectedPay),
          portfolioUrl,
          resumeFileId,
          resumeFileName: resumeFileName || 'Candidate_Resume.pdf',
        }),
      });
      setCoverNote('');
      setPortfolioUrl('');
      setResumeFileId(undefined);
      setResumeFileName('');
      load();
      onToast('Application submitted successfully.', 'success');
    } catch (err: any) {
      onToast(err.message, 'error');
    }
  };

  return (
    <div className="animate-fade-in">
      <PageHeader
        pageId="job-application"
        breadcrumbs={[{ label: 'Home', page: 'home' }, { label: 'Jobs', page: 'jobs' }, { label: 'Applications' }]}
        onNavigate={onNavigate}
        onBack={() => onNavigate('jobs')}
      />

      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-8 sm:px-6 lg:grid-cols-12 lg:px-8">
        <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5">
          <h2 className="font-heading text-lg font-bold text-slate-900">Submit Job Application</h2>
          <div>
            <label className="block text-sm font-medium text-slate-700">Select Job</label>
            <select value={jobId} onChange={(e) => setJobId(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
              {jobs.map((j) => <option key={j.id} value={j.id}>{j.title}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700">Expected Pay (₹)</label>
            <input type="number" required value={expectedPay} onChange={(e) => setExpectedPay(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700">Portfolio Link (optional)</label>
            <input type="url" value={portfolioUrl} onChange={(e) => setPortfolioUrl(e.target.value)} placeholder="https://..." className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700">Protected Resume Upload (PDF/DOCX, max 2 MB)</label>
            <label className="mt-1 flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-4 text-xs font-medium text-slate-700 hover:bg-slate-100">
              <Upload className="h-4 w-4 text-fuchsia-700" />
              {uploading ? 'Uploading...' : resumeFileName || 'Choose resume file'}
              <input type="file" accept=".pdf,.doc,.docx,.txt" onChange={handleResumeUpload} className="hidden" />
            </label>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700">Cover Note</label>
            <textarea required rows={4} value={coverNote} onChange={(e) => setCoverNote(e.target.value)} placeholder="Highlight relevant projects, skills, and delivery availability..." className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <button type="submit" className="w-full cursor-pointer rounded-lg bg-fuchsia-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-fuchsia-700">
            Submit Application
          </button>
        </form>

        <div className="space-y-4 lg:col-span-7">
          <h2 className="font-heading text-lg font-bold text-slate-900">Your Application Status Tracker</h2>
          {apps.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-600">
              No job applications yet.
            </div>
          ) : (
            apps.map((app) => (
              <div key={app.id} className="rounded-2xl border border-slate-200 bg-white p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="font-heading text-base font-semibold text-slate-900">{app.jobTitle}</h3>
                    <p className="text-xs text-slate-500">Applied {app.createdAt} · Resume: {app.resumeFileName}</p>
                  </div>
                  <span className="text-xs font-semibold text-fuchsia-700">{app.status}</span>
                </div>
                <p className="mt-2 text-sm text-slate-600">{app.coverNote}</p>
                <p className="mt-2 text-xs text-slate-500">
                  Expected pay: <strong className="tabular-nums text-slate-900">{formatCurrency(app.expectedPay)}</strong>
                </p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

interface FundingPageProps {
  onNavigate: (page: PageId) => void;
  onToast: (message: string, type?: 'success' | 'error' | 'info') => void;
  onThankYou: (ctx: ThankYouContext) => void;
}

export function FundingPage({ onNavigate, onToast, onThankYou }: FundingPageProps) {
  const [applications, setApplications] = useState<FundingApplication[]>([]);
  const [projectTitle, setProjectTitle] = useState('');
  const [category, setCategory] = useState<ProjectCategory>('IoT');
  const [fundingType, setFundingType] = useState<'Seed Grant' | 'Hardware Sponsorship' | 'Research Micro-Grant'>('Seed Grant');
  const [summary, setSummary] = useState('');
  const [developmentPlan, setDevelopmentPlan] = useState('');
  const [teamDetails, setTeamDetails] = useState('');
  const [academicIntegrityConfirmed, setAcademicIntegrityConfirmed] = useState(false);
  const [proofType, setProofType] = useState<FundingProofType>('Faculty / HOD Endorsement Letter');
  const [proofRef, setProofRef] = useState('');
  const [proofFileId, setProofFileId] = useState<string | undefined>();
  const [proofFileName, setProofFileName] = useState('');
  const [uploadingProof, setUploadingProof] = useState(false);
  const [budget, setBudget] = useState<FundingBudgetItem[]>([
    { label: 'Hardware Components & Sensors', amount: 8000 },
    { label: 'Testing & Cloud Sandbox', amount: 3000 },
  ]);

  const totalRequested = budget.reduce((sum, i) => sum + (Number(i.amount) || 0), 0);

  const load = () => {
    apiFetch<{ applications: FundingApplication[] }>('/api/funding')
      .then((res) => setApplications(res.applications))
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const handleProofUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingProof(true);
    try {
      const base64Data = await fileToBase64(file);
      const res = await apiFetch<{ file: { id: string; originalName: string } }>('/api/uploads', {
        method: 'POST',
        body: JSON.stringify({
          fileName: file.name,
          mimeType: file.type || 'application/octet-stream',
          purpose: 'document',
          base64Data,
        }),
      });
      setProofFileId(res.file.id);
      setProofFileName(res.file.originalName);
      onToast(`Funding proof uploaded: ${res.file.originalName}`, 'success');
    } catch (err: any) {
      onToast(err.message, 'error');
    } finally {
      setUploadingProof(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!proofRef.trim() && !proofFileId) {
      onToast('Please add funding proof (a reference ID/link or upload a proof document).', 'error');
      return;
    }
    try {
      const res = await apiFetch<{ application: FundingApplication }>('/api/funding', {
        method: 'POST',
        body: JSON.stringify({
          projectTitle,
          category,
          fundingType,
          summary,
          developmentPlan,
          teamDetails,
          budgetBreakdown: budget,
          academicIntegrityConfirmed,
          proofType,
          proofRef: proofRef.trim() || undefined,
          proofFileId,
          proofFileName: proofFileName || undefined,
        }),
      });
      setProjectTitle('');
      setSummary('');
      setDevelopmentPlan('');
      setTeamDetails('');
      setAcademicIntegrityConfirmed(false);
      setProofType('Faculty / HOD Endorsement Letter');
      setProofRef('');
      setProofFileId(undefined);
      setProofFileName('');
      load();
      onThankYou({
        title: 'Grant Proposal & Proof Submitted',
        subtitle: `Your non-loan ${fundingType} proposal (${projectTitle}) with ${proofType} is now queued for committee review.`,
        reference: res.application.id.toUpperCase(),
        amount: res.application.requestedAmount,
        nextPage: 'funding',
        nextLabel: 'Track Review Status',
        secondaryPage: 'dashboard',
        secondaryLabel: 'Return to Dashboard',
      });
    } catch (err: any) {
      onToast(err.message, 'error');
    }
  };

  return (
    <div className="animate-fade-in">
      <PageHeader
        pageId="funding"
        breadcrumbs={[{ label: 'Home', page: 'home' }, { label: 'Funding Support' }]}
        onNavigate={onNavigate}
        onBack={() => onNavigate('dashboard')}
      />

      <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-5 py-3.5 text-sm text-emerald-950">
          <strong>Important policy:</strong> ProjectHub Funding Support provides reviewed educational grants and hardware sponsorships only. No loans are offered without required legal and regulatory approval.
        </div>

        <div className="grid gap-8 lg:grid-cols-12">
          <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7">
            <h2 className="font-heading text-xl font-bold text-slate-900">Apply for a Grant or Sponsorship</h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-slate-700">Project Title</label>
                <input required value={projectTitle} onChange={(e) => setProjectTitle(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700">Category</label>
                <select value={category} onChange={(e) => setCategory(e.target.value as ProjectCategory)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
                  {PROJECT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700">Grant Type</label>
                <select value={fundingType} onChange={(e) => setFundingType(e.target.value as any)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
                  <option value="Seed Grant">Seed Grant</option>
                  <option value="Hardware Sponsorship">Hardware Sponsorship</option>
                  <option value="Research Micro-Grant">Research Micro-Grant</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">Executive Summary</label>
              <textarea required rows={2} value={summary} onChange={(e) => setSummary(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">Development Plan & Milestones</label>
              <textarea required rows={3} value={developmentPlan} onChange={(e) => setDevelopmentPlan(e.target.value)} placeholder="Weeks 1–2: ..., Weeks 3–4: ..." className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">Team Details & Faculty Advisor</label>
              <textarea required rows={2} value={teamDetails} onChange={(e) => setTeamDetails(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-slate-900">Itemized Budget Breakdown</p>
                <button
                  type="button"
                  onClick={() => setBudget([...budget, { label: '', amount: 0 }])}
                  className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline"
                >
                  <Plus className="h-3.5 w-3.5" /> Add item
                </button>
              </div>
              <div className="mt-3 space-y-2">
                {budget.map((item, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      value={item.label}
                      onChange={(e) => setBudget(budget.map((b, i) => (i === idx ? { ...b, label: e.target.value } : b)))}
                      placeholder="Expense item"
                      className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                    />
                    <input
                      type="number"
                      min={0}
                      value={item.amount}
                      onChange={(e) => setBudget(budget.map((b, i) => (i === idx ? { ...b, amount: Number(e.target.value) } : b)))}
                      className="w-28 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm tabular-nums"
                    />
                    {budget.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setBudget(budget.filter((_, i) => i !== idx))}
                        className="cursor-pointer p-1.5 text-slate-400 hover:text-rose-600"
                        aria-label="Remove item"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
              <p className="mt-3 text-right text-sm font-bold tabular-nums text-emerald-800">
                Total requested: {formatCurrency(totalRequested)}
              </p>
            </div>

            <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-emerald-950">
                <ShieldCheck className="h-4 w-4 text-emerald-700" />
                Project Funding Proof (Required)
              </div>
              <p className="text-xs text-emerald-900">
                Provide a reference ID/link or upload a protected document (faculty endorsement, vendor quotation, bonafide certificate, or lab report). Only you and the administrator can access it.
              </p>
              <div>
                <label className="block text-xs font-medium text-slate-700">Proof Type</label>
                <select
                  value={proofType}
                  onChange={(e) => setProofType(e.target.value as FundingProofType)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  {FUNDING_PROOF_TYPES.map((pt) => <option key={pt} value={pt}>{pt}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">Proof Reference ID / Link</label>
                <input
                  value={proofRef}
                  onChange={(e) => setProofRef(e.target.value)}
                  placeholder="e.g., BMSIT-CSE-GRANT-2026-041 or https://drive.google.com/..."
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">Upload Proof Document / Photo (optional if reference entered, max 2 MB)</label>
                <label className="mt-1 flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-emerald-400 bg-white px-4 py-3 text-xs font-medium text-emerald-900 hover:bg-emerald-50">
                  <Upload className="h-4 w-4" />
                  {uploadingProof ? 'Uploading proof...' : proofFileName || 'Upload PDF, PNG, JPG, ZIP, or DOCX'}
                  <input type="file" accept=".pdf,.png,.jpg,.jpeg,.zip,.txt,.doc,.docx" onChange={handleProofUpload} className="hidden" />
                </label>
              </div>
            </div>

            <label className="flex cursor-pointer items-start gap-2.5 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={academicIntegrityConfirmed}
                onChange={(e) => setAcademicIntegrityConfirmed(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300"
              />
              <span>I confirm this proposal complies with college academic integrity standards, the funding proof is authentic, and this requests a non-loan educational grant.</span>
            </label>

            <button type="submit" disabled={uploadingProof} className="w-full cursor-pointer rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60">
              Submit Grant Application & Proof
            </button>
          </form>

          <div className="space-y-4 lg:col-span-5">
            <h2 className="font-heading text-xl font-bold text-slate-900">Your Review Status</h2>
            {applications.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
                No funding proposals submitted yet.
              </div>
            ) : (
              applications.map((app) => (
                <div key={app.id} className="rounded-2xl border border-slate-200 bg-white p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs text-slate-500">{app.fundingType} · {app.createdAt}</p>
                      <h3 className="mt-0.5 font-heading text-base font-semibold text-slate-900">{app.projectTitle}</h3>
                    </div>
                    <span className="text-xs font-semibold text-emerald-700">{app.status}</span>
                  </div>
                  <p className="mt-2 font-heading text-lg font-bold tabular-nums text-[#0b1b36]">
                    {formatCurrency(app.requestedAmount)}
                  </p>
                  <ul className="mt-3 space-y-1 text-xs text-slate-600">
                    {app.budgetBreakdown.map((b, idx) => (
                      <li key={idx} className="flex justify-between">
                        <span>{b.label}</span>
                        <span className="tabular-nums font-medium">{formatCurrency(b.amount)}</span>
                      </li>
                    ))}
                  </ul>
                  {(app.proofType || app.proofRef || app.proofFileId) && (
                    <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50/60 p-3 text-xs text-emerald-950 space-y-1">
                      <p><strong>Funding Proof:</strong> {app.proofType || 'Attached'}</p>
                      {app.proofRef && <p className="break-all"><strong>Reference:</strong> <span className="font-mono">{app.proofRef}</span></p>}
                      {app.proofFileId && (
                        <button
                          type="button"
                          onClick={() => downloadFundingProof(app.proofFileId!, app.proofFileName || 'funding-proof', (m) => onToast(m, 'error'))}
                          className="mt-1 inline-flex cursor-pointer items-center gap-1 rounded-md bg-emerald-700 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-800"
                        >
                          <Download className="h-3.5 w-3.5" />
                          Download Proof ({app.proofFileName || 'file'})
                        </button>
                      )}
                    </div>
                  )}
                  {app.reviewerNote && (
                    <p className="mt-3 rounded-lg bg-slate-50 p-3 text-xs text-slate-700">
                      Reviewer note: {app.reviewerNote}
                    </p>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
