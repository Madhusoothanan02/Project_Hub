import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, ExternalLink, FileText, Lock, Search, Star, Unlock } from 'lucide-react';
import { formatCurrency, PROJECT_CATEGORIES } from '../config/pages.ts';
import { apiFetch } from '../lib/api.ts';
import type {
  CheckoutDraft,
  DifficultyLevel,
  IdeaBankItem,
  IdeaSubmission,
  LicenseType,
  PageId,
  ProjectCategory,
  ProjectListing,
  PublicUser,
  ReviewItem,
  ThankYouContext,
} from '../types.ts';
import { PageHeader } from '../components/ui/PageHeader.tsx';
import { ProjectArtwork } from '../components/ui/ProjectArtwork.tsx';

const LICENCE_TYPES: LicenseType[] = [
  'Academic Personal License',
  'Research & Team License',
  'Commercial Single-Use License',
  'Full Ownership Transfer',
];

interface BuyIdeasProps {
  initialSearch: string;
  onNavigate: (page: PageId) => void;
  onSelectProject: (id: string) => void;
}

export function BuyIdeasPage({ initialSearch, onNavigate, onSelectProject }: BuyIdeasProps) {
  const [projects, setProjects] = useState<ProjectListing[]>([]);
  const [search, setSearch] = useState(initialSearch);
  const [category, setCategory] = useState('All');
  const [difficulty, setDifficulty] = useState('All');
  const [sort, setSort] = useState('featured');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setSearch(initialSearch);
  }, [initialSearch]);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    if (category !== 'All') params.set('category', category);
    if (difficulty !== 'All') params.set('difficulty', difficulty);
    if (sort) params.set('sort', sort);
    apiFetch<{ projects: ProjectListing[] }>(`/api/projects?${params.toString()}`)
      .then((res) => setProjects(res.projects))
      .catch(() => setProjects([]))
      .finally(() => setLoading(false));
  }, [search, category, difficulty, sort]);

  return (
    <div className="animate-fade-in">
      <PageHeader
        pageId="buy-ideas"
        breadcrumbs={[{ label: 'Home', page: 'home' }, { label: 'Buy Ideas & Projects' }]}
        onNavigate={onNavigate}
        onBack={() => onNavigate('dashboard')}
        action={
          <button
            type="button"
            onClick={() => onNavigate('sell-ideas')}
            className="cursor-pointer rounded-lg bg-white px-4 py-2 text-xs font-semibold text-[#0b1b36] hover:bg-blue-50 whitespace-nowrap"
          >
            List / Sell an Idea
          </button>
        }
      />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Search & Filters */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="grid gap-3 md:grid-cols-12">
            <div className="relative md:col-span-5">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search title, category, or tech stack..."
                className="w-full rounded-lg border border-slate-300 py-2 pr-3 pl-10 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
              />
            </div>
            <div className="md:col-span-3">
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="All">All Difficulties</option>
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
            <div className="md:col-span-4">
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="featured">Sort: Featured</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="rating">Highest Rated</option>
              </select>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-1.5">
            {['All', ...PROJECT_CATEGORIES].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  category === cat
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <p className="mt-5 text-xs text-slate-500 tabular-nums">
          Showing {projects.length} vetted project{projects.length === 1 ? '' : 's'}
        </p>

        {loading ? (
          <div className="mt-4 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-80 animate-pulse rounded-2xl bg-slate-200" />
            ))}
          </div>
        ) : projects.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-12 text-center">
            <p className="font-heading text-lg font-semibold text-slate-900">No matching projects found</p>
            <p className="mt-1 text-sm text-slate-600">Try clearing filters or search terms.</p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setCategory('All');
                setDifficulty('All');
              }}
              className="mt-4 cursor-pointer rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="mt-4 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {projects.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onSelectProject(p.id)}
                className="group flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-left transition-all hover:-translate-y-0.5 hover:shadow-md"
              >
                <ProjectArtwork title={p.title} category={p.category} imageUrl={p.imageUrl} className="aspect-[4/3] w-full" />
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span>{p.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{p.difficulty}</span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 tabular-nums text-slate-700">
                      <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                      {p.rating} ({p.reviewCount})
                    </span>
                  </div>
                  <h3 className="mt-2 font-heading text-base font-semibold text-slate-900 group-hover:text-indigo-700">
                    {p.title}
                  </h3>
                  <p className="mt-2 line-clamp-2 flex-1 text-sm text-slate-600">{p.shortSummary}</p>
                  <p className="mt-3 text-xs text-slate-500">{p.techStack.join(' · ')}</p>
                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                    <div>
                      <p className="text-[11px] text-slate-500">{p.licence}</p>
                      <p className="font-heading text-lg font-bold tabular-nums text-[#0b1b36]">
                        {formatCurrency(p.price)}
                      </p>
                    </div>
                    <span className="rounded-md bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700">
                      Inspect
                    </span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

interface ProjectDetailProps {
  projectId: string;
  user: PublicUser | null;
  onNavigate: (page: PageId) => void;
  onStartCheckout: (draft: CheckoutDraft) => void;
  onToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

export function ProjectDetailPage({ projectId, user, onNavigate, onStartCheckout }: ProjectDetailProps) {
  const [project, setProject] = useState<ProjectListing | null>(null);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiFetch<{ project: ProjectListing; reviews: ReviewItem[] }>(`/api/projects/${projectId}`)
      .then((res) => {
        setProject(res.project);
        setReviews(res.reviews);
        if (user) {
          apiFetch('/api/activity/track', {
            method: 'POST',
            body: JSON.stringify({
              action: 'Viewed Project Details',
              category: 'Project',
              page: 'project-detail',
              details: `Viewed full project details for "${res.project.title}".`,
              targetId: res.project.id,
            }),
          }).catch(() => {});
        }
      })
      .catch(() => setProject(null))
      .finally(() => setLoading(false));
  }, [projectId, user?.id]);

  if (loading) {
    return <div className="mx-auto max-w-6xl px-4 py-16"><div className="h-96 animate-pulse rounded-2xl bg-slate-200" /></div>;
  }
  if (!project) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center">
        <p className="font-heading text-xl font-bold text-slate-900">Project not found</p>
        <button type="button" onClick={() => onNavigate('buy-ideas')} className="mt-4 cursor-pointer rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white">
          Return to Marketplace
        </button>
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      <PageHeader
        pageId="project-detail"
        title={project.title}
        subtitle={`${project.category} · ${project.difficulty} · By ${project.sellerName} (${project.sellerCollege})`}
        breadcrumbs={[
          { label: 'Home', page: 'home' },
          { label: 'Buy Projects', page: 'buy-ideas' },
          { label: project.title },
        ]}
        onNavigate={onNavigate}
        onBack={() => onNavigate('buy-ideas')}
      />

      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-8 sm:px-6 lg:grid-cols-12 lg:px-8">
        <div className="space-y-6 lg:col-span-8">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <ProjectArtwork title={project.title} category={project.category} imageUrl={project.imageUrl} className="aspect-[16/9] w-full" />
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-6">
            <div>
              <h2 className="font-heading text-lg font-bold text-slate-900">Problem Statement</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-700">{project.problem}</p>
            </div>
            <div className="border-t border-slate-100 pt-5">
              <h2 className="font-heading text-lg font-bold text-slate-900">Proposed Solution</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-700">{project.solution}</p>
            </div>
            {project.uniqueness && (
              <div className="border-t border-slate-100 pt-5">
                <h2 className="font-heading text-lg font-bold text-slate-900">Uniqueness & Value</h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-700">{project.uniqueness}</p>
              </div>
            )}
            <div className="border-t border-slate-100 pt-5">
              <h2 className="font-heading text-lg font-bold text-slate-900">Technology Stack</h2>
              <p className="mt-2 text-sm font-medium text-blue-800">{project.techStack.join('  ·  ')}</p>
            </div>
            <div className="border-t border-slate-100 pt-5">
              <h2 className="font-heading text-lg font-bold text-slate-900">Included Deliverables</h2>
              <ul className="mt-3 space-y-2 text-sm text-slate-700">
                {project.deliverables.map((d) => (
                  <li key={d} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    <span>{d}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-lg font-bold text-slate-900">Verified Reviews</h2>
              <button
                type="button"
                onClick={() => onNavigate('reviews')}
                className="cursor-pointer text-xs font-semibold text-blue-700 hover:underline"
              >
                Write a review
              </button>
            </div>
            {reviews.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">No written reviews for this listing yet.</p>
            ) : (
              <div className="mt-4 divide-y divide-slate-100">
                {reviews.map((r) => (
                  <div key={r.id} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-slate-900">{r.title}</p>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold tabular-nums text-amber-600">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                        {r.rating}.0
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-slate-600">{r.comment}</p>
                    <p className="mt-1 text-xs text-slate-400">{r.authorName} · {r.createdAt}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <aside className="space-y-4 lg:col-span-4">
          <div className="sticky top-32 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <p className="text-xs text-slate-500">Licence price</p>
            <p className="mt-1 font-heading text-3xl font-bold tabular-nums text-[#0b1b36]">
              {formatCurrency(project.price)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              + 5% platform fee ({formatCurrency(Math.round(project.price * 0.05))}) at checkout
            </p>

            <dl className="mt-5 space-y-2.5 border-t border-slate-100 pt-4 text-sm">
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Estimated build budget</dt>
                <dd className="font-medium tabular-nums text-slate-900">{formatCurrency(project.estimatedBudget)}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Licence agreement</dt>
                <dd className="text-right font-medium text-slate-900">{project.licence}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Seller rights</dt>
                <dd className="font-medium text-emerald-700">
                  {project.ownershipConfirmed ? 'Confirmed in writing' : 'Pending'}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-500">Rating</dt>
                <dd className="font-medium tabular-nums text-slate-900">{project.rating} / 5 ({project.reviewCount})</dd>
              </div>
            </dl>

            <button
              type="button"
              onClick={() =>
                onStartCheckout({
                  itemType: 'project',
                  itemId: project.id,
                  title: project.title,
                  baseAmount: project.price,
                  counterpartyId: project.sellerId,
                  counterpartyName: project.sellerName,
                  licence: project.licence,
                  category: project.category,
                })
              }
              className="mt-6 w-full cursor-pointer rounded-lg bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
            >
              Proceed to Payment
            </button>
            <button
              type="button"
              onClick={() => onNavigate('developers')}
              className="mt-2.5 w-full cursor-pointer rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
            >
              Hire a Developer to Customize
            </button>

            <p className="mt-4 text-xs leading-relaxed text-slate-500">
              Follow your college academic integrity guidelines by citing reused components and documenting your own extensions.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}

interface SellIdeasProps {
  onNavigate: (page: PageId) => void;
  onSelectProject: (id: string) => void;
  onToast: (message: string, type?: 'success' | 'error' | 'info') => void;
  onThankYou: (ctx: ThankYouContext) => void;
  onUserRefresh: () => void;
}

export function SellIdeasPage({ onNavigate, onSelectProject, onToast, onThankYou, onUserRefresh }: SellIdeasProps) {
  const [submissions, setSubmissions] = useState<IdeaSubmission[]>([]);
  const [form, setForm] = useState({
    title: '',
    category: 'AI' as ProjectCategory,
    difficulty: 'Intermediate' as DifficultyLevel,
    licence: 'Academic Personal License' as LicenseType,
    problem: '',
    solution: '',
    uniqueness: '',
    techStack: '',
    deliverables: '',
    expectedPrice: '8000',
    estimatedBudget: '12000',
    ownershipDeclared: false,
  });
  const [submitting, setSubmitting] = useState(false);

  const load = () => {
    apiFetch<{ submissions: IdeaSubmission[] }>('/api/sell-ideas')
      .then((res) => setSubmissions(res.submissions))
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await apiFetch<{ submission: IdeaSubmission; project: ProjectListing }>('/api/sell-ideas', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          expectedPrice: Number(form.expectedPrice),
          estimatedBudget: Number(form.estimatedBudget),
        }),
      });
      setForm({
        title: '',
        category: 'AI',
        difficulty: 'Intermediate',
        licence: 'Academic Personal License',
        problem: '',
        solution: '',
        uniqueness: '',
        techStack: '',
        deliverables: '',
        expectedPrice: '8000',
        estimatedBudget: '12000',
        ownershipDeclared: false,
      });
      load();
      onToast('Saved to Buy Projects and tracking started!', 'success');
      onThankYou({
        title: 'Project Published to Buy Projects',
        subtitle: `${res.project.title} is now live inside Buy Projects with activity tracking enabled.`,
        reference: res.project.id.toUpperCase(),
        amount: res.project.price,
        nextPage: 'buy-ideas',
        nextLabel: 'Open Buy Projects',
        secondaryPage: 'tracking',
        secondaryLabel: 'Track Progress',
      });
    } catch (err: any) {
      onToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const acceptOffer = async (id: string) => {
    try {
      const res = await apiFetch<{ submission: IdeaSubmission; reference: string }>(`/api/sell-ideas/${id}/accept-offer`, {
        method: 'POST',
      });
      onUserRefresh();
      load();
      onThankYou({
        title: 'Agreement Signed & Offer Paid',
        subtitle: `You accepted the licensing agreement for ${res.submission.title}. Funds credited to your simulated wallet.`,
        reference: res.reference,
        amount: res.submission.adminOffer,
        nextPage: 'wallet',
        nextLabel: 'Open Simulated Wallet',
        secondaryPage: 'sell-ideas',
        secondaryLabel: 'Back to Sell Ideas',
      });
    } catch (err: any) {
      onToast(err.message, 'error');
    }
  };

  return (
    <div className="animate-fade-in">
      <PageHeader
        pageId="sell-ideas"
        breadcrumbs={[{ label: 'Home', page: 'home' }, { label: 'Dashboard', page: 'dashboard' }, { label: 'Sell Your Idea' }]}
        onNavigate={onNavigate}
        onBack={() => onNavigate('dashboard')}
      />

      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-8 sm:px-6 lg:grid-cols-12 lg:px-8">
        <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-6">
          <h2 className="font-heading text-xl font-bold text-slate-900">Publish & Submit an Original Project</h2>
          <p className="text-xs text-slate-600">
            Saves directly into <strong>Buy Projects</strong> and starts live progress & user activity tracking.
          </p>

          <div>
            <label className="block text-sm font-medium text-slate-700">Project / Idea Title</label>
            <input
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g., Smart Acoustic Water Leak Sensor"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-slate-700">Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value as ProjectCategory })}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                {PROJECT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">Difficulty</label>
              <select
                value={form.difficulty}
                onChange={(e) => setForm({ ...form, difficulty: e.target.value as DifficultyLevel })}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">Selling Price (₹)</label>
              <input
                type="number"
                required
                min={500}
                value={form.expectedPrice}
                onChange={(e) => setForm({ ...form, expectedPrice: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">Estimated Build Budget (₹)</label>
              <input
                type="number"
                required
                min={500}
                value={form.estimatedBudget}
                onChange={(e) => setForm({ ...form, estimatedBudget: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">Licence Agreement Type</label>
            <select
              value={form.licence}
              onChange={(e) => setForm({ ...form, licence: e.target.value as LicenseType })}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              {LICENCE_TYPES.map((l) => <option key={l} value={l}>{l}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">Problem it solves</label>
            <textarea
              required
              rows={3}
              value={form.problem}
              onChange={(e) => setForm({ ...form, problem: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">Proposed solution</label>
            <textarea
              required
              rows={3}
              value={form.solution}
              onChange={(e) => setForm({ ...form, solution: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">Uniqueness & commercial potential</label>
            <textarea
              required
              rows={2}
              value={form.uniqueness}
              onChange={(e) => setForm({ ...form, uniqueness: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-slate-700">Technologies (comma separated)</label>
              <input
                value={form.techStack}
                onChange={(e) => setForm({ ...form, techStack: e.target.value })}
                placeholder="ESP32, React, Python"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">Deliverables (comma separated)</label>
              <input
                value={form.deliverables}
                onChange={(e) => setForm({ ...form, deliverables: e.target.value })}
                placeholder="Source code, report, demo"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>
          </div>

          <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-700">
            <input
              type="checkbox"
              checked={form.ownershipDeclared}
              onChange={(e) => setForm({ ...form, ownershipDeclared: e.target.checked })}
              className="mt-0.5 h-4 w-4 rounded border-slate-400"
            />
            <span>I confirm this is original work and I hold the right to publish and sell it.</span>
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="w-full cursor-pointer rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-60"
          >
            {submitting ? 'Publishing...' : 'Save & Publish to Buy Projects'}
          </button>
        </form>

        <div className="space-y-4 lg:col-span-6">
          <h2 className="font-heading text-xl font-bold text-slate-900">Your Published Ideas</h2>
          {submissions.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-600">
              No submissions yet. Publish your first project on the left — it will appear in Buy Projects right away.
            </div>
          ) : (
            submissions.map((item) => (
              <div key={item.id} className="rounded-2xl border border-slate-200 bg-white p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-xs text-slate-500">{item.category} · {item.createdAt}</p>
                    <h3 className="mt-0.5 font-heading text-base font-semibold text-slate-900">{item.title}</h3>
                  </div>
                  <span className="text-xs font-semibold text-teal-700">{item.status}</span>
                </div>
                <p className="mt-2 text-sm text-slate-600">{item.solution}</p>
                <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-600">
                  <span>Price: <strong className="tabular-nums text-slate-900">{formatCurrency(item.expectedPrice)}</strong></span>
                  {item.adminOffer && (
                    <span>Offer: <strong className="tabular-nums text-emerald-700">{formatCurrency(item.adminOffer)}</strong></span>
                  )}
                </div>
                {item.adminNotes && (
                  <p className="mt-3 rounded-lg bg-slate-50 p-3 text-xs text-slate-700">
                    Reviewer note: {item.adminNotes}
                  </p>
                )}
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  {item.linkedProjectId && (
                    <button
                      type="button"
                      onClick={() => onSelectProject(item.linkedProjectId!)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      View Full Project Details
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onNavigate('tracking')}
                    className="cursor-pointer rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                  >
                    Track Progress
                  </button>
                  {item.status === 'Offer Made' && item.adminOffer && (
                    <button
                      type="button"
                      onClick={() => acceptOffer(item.id)}
                      className="cursor-pointer rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      Accept Offer {formatCurrency(item.adminOffer)}
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

interface GetIdeasProps {
  user: PublicUser | null;
  onNavigate: (page: PageId) => void;
  onStartCheckout: (draft: CheckoutDraft) => void;
}

export function GetIdeasPage({ user, onNavigate, onStartCheckout }: GetIdeasProps) {
  const [ideas, setIdeas] = useState<IdeaBankItem[]>([]);
  const [catFilter, setCatFilter] = useState('All');
  const [diffFilter, setDiffFilter] = useState('All');

  useEffect(() => {
    apiFetch<{ ideas: IdeaBankItem[] }>('/api/idea-bank')
      .then((res) => setIdeas(res.ideas))
      .catch(() => {});
  }, [user]);

  const filtered = ideas.filter((i) => {
    if (catFilter !== 'All' && i.category !== catFilter) return false;
    if (diffFilter !== 'All' && i.difficulty !== diffFilter) return false;
    return true;
  });

  return (
    <div className="animate-fade-in">
      <PageHeader
        pageId="get-ideas"
        breadcrumbs={[{ label: 'Home', page: 'home' }, { label: 'Get Project Ideas' }]}
        onNavigate={onNavigate}
        onBack={() => onNavigate('dashboard')}
      />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex flex-wrap gap-1.5">
            {['All', 'AI', 'IoT', 'Cybersecurity', 'Hardware', 'Robotics', 'Data Science'].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCatFilter(cat)}
                className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium ${
                  catFilter === cat ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
          <select
            value={diffFilter}
            onChange={(e) => setDiffFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium"
          >
            <option value="All">All Difficulties</option>
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
          </select>
        </div>

        <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((idea) => (
            <div key={idea.id} className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6">
              <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                <span>{idea.category} · {idea.difficulty}</span>
                <span className="font-semibold text-indigo-700">
                  {idea.isFree ? 'Free Access' : formatCurrency(idea.accessPrice)}
                </span>
              </div>
              <h3 className="mt-2 font-heading text-lg font-semibold text-slate-900">{idea.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{idea.summary}</p>
              <p className="mt-3 text-xs text-slate-500">
                Est. build budget: <strong className="tabular-nums text-slate-900">{formatCurrency(idea.estimatedBudget)}</strong>
              </p>
              <p className="mt-1 text-xs text-slate-500">Stack: {idea.suggestedStack.join(', ')}</p>

              <div className="mt-4 flex-1 border-t border-slate-100 pt-3">
                <p className="text-xs font-semibold text-slate-800">Module Outline</p>
                <ul className="mt-2 space-y-1.5 text-xs text-slate-600">
                  {idea.moduleOutline.map((m, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-500" />
                      <span>{m}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-5">
                {idea.unlocked ? (
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                    <Unlock className="h-4 w-4" />
                    Full blueprint unlocked
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      onStartCheckout({
                        itemType: 'idea-access',
                        itemId: idea.id,
                        title: `${idea.title} (Blueprint)`,
                        baseAmount: idea.accessPrice,
                        category: idea.category,
                      })
                    }
                    className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                  >
                    <Lock className="h-3.5 w-3.5" />
                    Unlock Blueprint · {formatCurrency(idea.accessPrice)}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
