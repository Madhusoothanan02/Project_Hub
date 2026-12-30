import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Bell,
  Briefcase,
  Compass,
  FolderKanban,
  Lightbulb,
  Search,
  ShieldCheck,
  ShoppingBag,
  Upload,
  Users,
  Wallet,
} from 'lucide-react';
import { formatCurrency } from '../config/pages.ts';
import { apiFetch } from '../lib/api.ts';
import type {
  NotificationItem,
  PageId,
  ProjectListing,
  PublicUser,
  TrackedProject,
} from '../types.ts';
import { PageHeader } from '../components/ui/PageHeader.tsx';
import { ProjectArtwork } from '../components/ui/ProjectArtwork.tsx';

interface DashboardPageProps {
  user: PublicUser;
  onNavigate: (page: PageId) => void;
  onSelectProject: (id: string) => void;
  onGlobalSearch: (term: string) => void;
}

interface DashboardData {
  featuredProjects: ProjectListing[];
  recentProjects: ProjectListing[];
  notifications: NotificationItem[];
  trackedProjects: TrackedProject[];
  counts: {
    activeProjects: number;
    unreadNotifications: number;
    applications: number;
    fundingProposals: number;
    ideaSubmissions: number;
    teams: number;
  };
}

const SERVICE_CARDS: Array<{ page: PageId; label: string; desc: string; icon: typeof ShoppingBag; tint: string }> = [
  { page: 'buy-ideas', label: 'Buy Projects', desc: '11 tech domains', icon: ShoppingBag, tint: 'bg-indigo-50 text-indigo-700' },
  { page: 'sell-ideas', label: 'Sell Ideas', desc: 'Offers & agreements', icon: Lightbulb, tint: 'bg-teal-50 text-teal-700' },
  { page: 'get-ideas', label: 'Get Project Ideas', desc: 'Curated blueprints', icon: Compass, tint: 'bg-violet-50 text-violet-700' },
  { page: 'developers', label: 'Find Developers', desc: 'Skills & ratings', icon: Users, tint: 'bg-sky-50 text-sky-700' },
  { page: 'teams', label: 'Team Builder', desc: 'Teams & invites', icon: Users, tint: 'bg-amber-50 text-amber-700' },
  { page: 'jobs', label: 'Job Board', desc: 'Project contracts', icon: Briefcase, tint: 'bg-pink-50 text-pink-700' },
  { page: 'funding', label: 'Grant Funding', desc: 'Non-loan support', icon: ShieldCheck, tint: 'bg-emerald-50 text-emerald-700' },
  { page: 'tracking', label: 'Project Tracking', desc: '8 delivery stages', icon: FolderKanban, tint: 'bg-sky-50 text-blue-700' },
  { page: 'submission', label: 'Submit Files', desc: 'Protected archives', icon: Upload, tint: 'bg-teal-50 text-teal-700' },
  { page: 'wallet', label: 'Wallet', desc: 'Simulated balance', icon: Wallet, tint: 'bg-blue-50 text-blue-700' },
];

export function DashboardPage({ user, onNavigate, onSelectProject, onGlobalSearch }: DashboardPageProps) {
  const [data, setData] = useState<DashboardData | null>(null);
  const [searchInput, setSearchInput] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiFetch<DashboardData>('/api/dashboard')
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchInput.trim()) return;
    onGlobalSearch(searchInput.trim());
    onNavigate('buy-ideas');
  };

  return (
    <div className="animate-fade-in">
      <PageHeader
        pageId="dashboard"
        title={`Welcome, ${user.name}`}
        subtitle={`${user.college} · ${user.department} · Roles: ${user.roles.map((r) => r[0].toUpperCase() + r.slice(1)).join(', ')}`}
        breadcrumbs={[{ label: 'Home', page: 'home' }, { label: 'Dashboard' }]}
        onNavigate={onNavigate}
        onBack={() => onNavigate('home')}
        action={
          <button
            type="button"
            onClick={() => onNavigate('profile')}
            className="cursor-pointer rounded-lg border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold text-white hover:bg-white/20 whitespace-nowrap"
          >
            Manage Profile
          </button>
        }
      />

      <div className="mx-auto max-w-7xl space-y-10 px-4 py-8 sm:px-6 lg:px-8">
        {/* Verification / Terms prompt */}
        {(!user.emailVerified || !user.termsAccepted) && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-5 py-3.5 text-sm text-amber-950">
            <span>
              {!user.termsAccepted
                ? 'Please accept the Terms & Conditions to complete onboarding.'
                : 'Your email verification is pending.'}
            </span>
            <button
              type="button"
              onClick={() => onNavigate(!user.termsAccepted ? 'terms' : 'profile')}
              className="cursor-pointer rounded-md bg-amber-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-800"
            >
              Complete Step
            </button>
          </div>
        )}

        {/* Search + Account Snapshot */}
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-8">
            <form onSubmit={handleSearch} className="flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search projects by domain, keyword, or tech stack (e.g., IoT, PyTorch, React)..."
                  className="w-full rounded-lg border border-slate-300 py-2.5 pr-3 pl-10 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>
              <button
                type="submit"
                className="cursor-pointer rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 whitespace-nowrap"
              >
                Search Projects
              </button>
            </form>

            <div className="mt-6 grid grid-cols-2 gap-4 border-t border-slate-100 pt-5 sm:grid-cols-4">
              <div>
                <p className="text-xs text-slate-500">Tracked projects</p>
                <p className="mt-1 font-heading text-2xl font-bold tabular-nums text-[#0b1b36]">
                  {data?.counts.activeProjects ?? '—'}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Idea submissions</p>
                <p className="mt-1 font-heading text-2xl font-bold tabular-nums text-teal-700">
                  {data?.counts.ideaSubmissions ?? '—'}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Job applications</p>
                <p className="mt-1 font-heading text-2xl font-bold tabular-nums text-pink-700">
                  {data?.counts.applications ?? '—'}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Grant proposals</p>
                <p className="mt-1 font-heading text-2xl font-bold tabular-nums text-emerald-700">
                  {data?.counts.fundingProposals ?? '—'}
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-2xl bg-gradient-to-br from-[#0b1b36] to-[#1e40af] p-6 text-white lg:col-span-4">
            <div>
              <p className="text-xs font-medium text-blue-200">Simulated Wallet Balance</p>
              <p className="mt-1 font-heading text-3xl font-bold tabular-nums">
                {formatCurrency(user.walletBalance)}
              </p>
              <p className="mt-1 text-xs text-blue-100">
                Pending release: <span className="font-semibold tabular-nums">{formatCurrency(user.pendingBalance)}</span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('wallet')}
              className="mt-6 inline-flex w-fit cursor-pointer items-center gap-1.5 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-[#0b1b36] hover:bg-blue-50"
            >
              Open Wallet
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Service Cards */}
        <section>
          <h2 className="font-heading text-lg font-bold text-slate-900">All Services</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {SERVICE_CARDS.map((svc) => (
              <button
                key={svc.page}
                type="button"
                onClick={() => onNavigate(svc.page)}
                className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-white p-3.5 text-left transition-colors hover:border-blue-300 hover:bg-blue-50/40"
              >
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${svc.tint}`}>
                  <svc.icon className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="truncate font-heading text-sm font-semibold text-slate-900">{svc.label}</p>
                  <p className="truncate text-xs text-slate-500">{svc.desc}</p>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Active Tracking + Notifications */}
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-lg font-bold text-slate-900">Active Project Tracking</h2>
              <button
                type="button"
                onClick={() => onNavigate('tracking')}
                className="cursor-pointer text-xs font-semibold text-blue-700 hover:underline"
              >
                View all
              </button>
            </div>
            <div className="mt-4 space-y-4">
              {loading ? (
                <div className="h-24 animate-pulse rounded-xl bg-slate-100" />
              ) : data && data.trackedProjects.length > 0 ? (
                data.trackedProjects.slice(0, 3).map((tp) => (
                  <button
                    key={tp.id}
                    type="button"
                    onClick={() => onNavigate('tracking')}
                    className="block w-full cursor-pointer rounded-xl border border-slate-200 p-4 text-left transition-colors hover:border-blue-300"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-heading text-sm font-semibold text-slate-900">{tp.title}</p>
                      <span className="text-xs font-semibold text-blue-700">{tp.stage}</span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {tp.reference} · Due {tp.dueDate}
                    </p>
                    <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-blue-600 to-sky-500"
                        style={{ width: `${tp.progressPercent}%` }}
                      />
                    </div>
                  </button>
                ))
              ) : (
                <p className="rounded-xl bg-slate-50 p-5 text-sm text-slate-600">
                  No active tracked projects yet. Purchase a listing or hire a developer to start tracking delivery.
                </p>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-lg font-bold text-slate-900">Notifications</h2>
              <button
                type="button"
                onClick={() => onNavigate('messages')}
                className="cursor-pointer text-xs font-semibold text-blue-700 hover:underline"
              >
                Open inbox
              </button>
            </div>
            <div className="mt-4 divide-y divide-slate-100">
              {data && data.notifications.length > 0 ? (
                data.notifications.slice(0, 4).map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => onNavigate(n.linkPage || 'messages')}
                    className="flex w-full cursor-pointer items-start gap-3 py-3 text-left hover:bg-slate-50"
                  >
                    <Bell className={`mt-0.5 h-4 w-4 shrink-0 ${n.read ? 'text-slate-400' : 'text-blue-600'}`} />
                    <div>
                      <p className={`text-sm ${n.read ? 'text-slate-700' : 'font-semibold text-slate-900'}`}>
                        {n.title}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">{n.body}</p>
                    </div>
                  </button>
                ))
              ) : (
                <p className="py-6 text-sm text-slate-500">All caught up.</p>
              )}
            </div>
          </div>
        </div>

        {/* Popular Listings */}
        {data && (
          <section>
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-lg font-bold text-slate-900">Popular Marketplace Projects</h2>
              <button
                type="button"
                onClick={() => onNavigate('buy-ideas')}
                className="cursor-pointer text-xs font-semibold text-blue-700 hover:underline"
              >
                Browse all
              </button>
            </div>
            <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {data.featuredProjects.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onSelectProject(p.id)}
                  className="group flex cursor-pointer flex-col overflow-hidden rounded-xl border border-slate-200 bg-white text-left hover:border-blue-300"
                >
                  <ProjectArtwork title={p.title} category={p.category} imageUrl={p.imageUrl} className="aspect-[4/3] w-full" />
                  <div className="p-4">
                    <p className="text-xs text-slate-500">{p.category} · {p.difficulty}</p>
                    <p className="mt-1 line-clamp-1 font-heading text-sm font-semibold text-slate-900 group-hover:text-blue-700">
                      {p.title}
                    </p>
                    <p className="mt-2 font-heading text-sm font-bold tabular-nums text-[#0b1b36]">
                      {formatCurrency(p.price)}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
