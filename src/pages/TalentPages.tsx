import { useEffect, useState, type FormEvent } from 'react';
import { Lock, Mail, Phone, Search, Star, UserPlus } from 'lucide-react';
import { formatCurrency, PROJECT_CATEGORIES } from '../config/pages.ts';
import { apiFetch } from '../lib/api.ts';
import type {
  CheckoutDraft,
  DeveloperProfile,
  PageId,
  ProjectCategory,
  ProjectTeam,
  PublicUser,
  ReviewItem,
  TeamInvitation,
} from '../types.ts';
import { PageHeader } from '../components/ui/PageHeader.tsx';

interface DevelopersPageProps {
  onNavigate: (page: PageId) => void;
  onSelectDeveloper: (id: string) => void;
}

export function DevelopersPage({ onNavigate, onSelectDeveloper }: DevelopersPageProps) {
  const [devs, setDevs] = useState<DeveloperProfile[]>([]);
  const [search, setSearch] = useState('');
  const [availability, setAvailability] = useState('All');

  useEffect(() => {
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    if (availability !== 'All') params.set('availability', availability);
    apiFetch<{ developers: DeveloperProfile[] }>(`/api/developers?${params.toString()}`)
      .then((res) => setDevs(res.developers))
      .catch(() => {});
  }, [search, availability]);

  return (
    <div className="animate-fade-in">
      <PageHeader
        pageId="developers"
        breadcrumbs={[{ label: 'Home', page: 'home' }, { label: 'Find Developers' }]}
        onNavigate={onNavigate}
        onBack={() => onNavigate('dashboard')}
        action={
          <button
            type="button"
            onClick={() => onNavigate('teams')}
            className="cursor-pointer rounded-lg bg-white px-4 py-2 text-xs font-semibold text-[#0b1b36] hover:bg-sky-50 whitespace-nowrap"
          >
            Build a Team
          </button>
        }
      />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search skills, specialization, or name (e.g., ROS2, React, Security)..."
              className="w-full rounded-lg border border-slate-300 py-2 pr-3 pl-10 text-sm"
            />
          </div>
          <select
            value={availability}
            onChange={(e) => setAvailability(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="All">All Availability</option>
            <option value="Available Now">Available Now</option>
            <option value="Part-Time">Part-Time</option>
            <option value="Booked Until Next Month">Booked Until Next Month</option>
          </select>
        </div>

        <div className="mt-6 grid gap-6 md:grid-cols-2">
          {devs.map((dev) => (
            <button
              key={dev.id}
              type="button"
              onClick={() => onSelectDeveloper(dev.id)}
              className="flex cursor-pointer flex-col rounded-2xl border border-slate-200 bg-white p-6 text-left transition-all hover:border-sky-300 hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl font-heading text-base font-bold text-white"
                    style={{ backgroundColor: dev.accentColor }}
                  >
                    {dev.name.split(' ').map((p) => p[0]).join('').slice(0, 2)}
                  </div>
                  <div>
                    <h3 className="font-heading text-lg font-semibold text-slate-900">{dev.name}</h3>
                    <p className="text-xs text-slate-600">{dev.title}</p>
                    <p className="text-xs text-slate-400">{dev.college}</p>
                  </div>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold tabular-nums text-amber-600">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  {dev.rating}
                </span>
              </div>

              <p className="mt-3 text-sm leading-relaxed text-slate-600">{dev.bio}</p>
              <p className="mt-3 text-xs font-medium text-sky-800">{dev.skills.join(' · ')}</p>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs">
                <span className="text-slate-600">
                  {dev.availability} · {dev.completedProjects} delivered
                </span>
                <span className="font-heading text-sm font-bold tabular-nums text-[#0b1b36]">
                  {formatCurrency(dev.expectedRate)} / {dev.rateUnit.replace('per ', '')}
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

interface DeveloperProfileProps {
  developerId: string;
  onNavigate: (page: PageId) => void;
  onStartCheckout: (draft: CheckoutDraft) => void;
  onToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

export function DeveloperProfilePage({
  developerId,
  onNavigate,
  onStartCheckout,
  onToast,
}: DeveloperProfileProps) {
  const [dev, setDev] = useState<DeveloperProfile | null>(null);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [hours, setHours] = useState(10);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiFetch<{ developer: DeveloperProfile; reviews: ReviewItem[] }>(`/api/developers/${developerId}`)
      .then((res) => {
        setDev(res.developer);
        setReviews(res.reviews);
      })
      .catch(() => setDev(null))
      .finally(() => setLoading(false));
  }, [developerId]);

  const requestContact = async () => {
    if (!dev) return;
    try {
      await apiFetch(`/api/developers/${dev.id}/request-contact`, {
        method: 'POST',
        body: JSON.stringify({ note: 'Interested in collaborating on a student project.' }),
      });
      onToast('Permission request sent to developer inbox.', 'success');
    } catch (err: any) {
      onToast(err.message, 'error');
    }
  };

  if (loading) return <div className="mx-auto max-w-6xl px-4 py-16"><div className="h-80 animate-pulse rounded-2xl bg-slate-200" /></div>;
  if (!dev) return null;

  return (
    <div className="animate-fade-in">
      <PageHeader
        pageId="developer-profile"
        title={dev.name}
        subtitle={`${dev.title} · ${dev.college} · ${dev.availability}`}
        breadcrumbs={[
          { label: 'Home', page: 'home' },
          { label: 'Developers', page: 'developers' },
          { label: dev.name },
        ]}
        onNavigate={onNavigate}
        onBack={() => onNavigate('developers')}
      />

      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-8 sm:px-6 lg:grid-cols-12 lg:px-8">
        <div className="space-y-6 lg:col-span-8">
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="font-heading text-lg font-bold text-slate-900">About</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-700">{dev.bio}</p>

            <h3 className="mt-6 font-heading text-base font-semibold text-slate-900">Skills</h3>
            <p className="mt-2 text-sm font-medium text-sky-800">{dev.skills.join('  ·  ')}</p>

            <h3 className="mt-6 font-heading text-base font-semibold text-slate-900">Selected Portfolio</h3>
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              {dev.portfolio.map((item) => (
                <div key={item.name} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <p className="font-heading text-sm font-semibold text-slate-900">{item.name}</p>
                  <p className="mt-1 text-xs text-slate-600">{item.summary}</p>
                  <p className="mt-2 text-xs font-medium text-sky-700">{item.tech}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="font-heading text-lg font-bold text-slate-900">Ratings & Reviews</h2>
            {reviews.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">No reviews submitted yet.</p>
            ) : (
              <div className="mt-4 divide-y divide-slate-100">
                {reviews.map((r) => (
                  <div key={r.id} className="py-3 first:pt-0">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-semibold text-slate-900">{r.title}</p>
                      <span className="text-xs font-semibold tabular-nums text-amber-600">{r.rating}.0 / 5</span>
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
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <p className="text-xs text-slate-500">Expected payment</p>
            <p className="mt-1 font-heading text-2xl font-bold tabular-nums text-[#0b1b36]">
              {formatCurrency(dev.expectedRate)} <span className="text-sm font-normal text-slate-500">{dev.rateUnit}</span>
            </p>

            <div className="mt-4">
              <label className="block text-xs font-medium text-slate-700">Estimated retainer hours</label>
              <input
                type="number"
                min={2}
                max={80}
                value={hours}
                onChange={(e) => setHours(Math.max(2, Number(e.target.value) || 2))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums"
              />
              <p className="mt-1 text-xs text-slate-500">
                Subtotal: <strong className="tabular-nums text-slate-900">{formatCurrency(dev.expectedRate * hours)}</strong>
              </p>
            </div>

            <button
              type="button"
              onClick={() =>
                onStartCheckout({
                  itemType: 'developer-hire',
                  itemId: dev.id,
                  title: `Development Retainer · ${dev.name} (${hours} hrs)`,
                  baseAmount: dev.expectedRate * hours,
                  counterpartyId: dev.userId,
                  counterpartyName: dev.name,
                })
              }
              className="mt-5 w-full cursor-pointer rounded-lg bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-700"
            >
              Book Milestone Retainer
            </button>

            <div className="mt-5 border-t border-slate-100 pt-4">
              <h3 className="text-xs font-semibold text-slate-800">Private Contact Details</h3>
              {dev.contactEmail ? (
                <div className="mt-2 space-y-1.5 text-xs text-slate-700">
                  <p className="flex items-center gap-2"><Mail className="h-3.5 w-3.5 text-sky-600" /> {dev.contactEmail}</p>
                  <p className="flex items-center gap-2"><Phone className="h-3.5 w-3.5 text-sky-600" /> {dev.contactMobile}</p>
                </div>
              ) : (
                <div className="mt-2">
                  <p className="flex items-center gap-1.5 text-xs text-slate-500">
                    <Lock className="h-3.5 w-3.5" />
                    Hidden until permission is granted.
                  </p>
                  <button
                    type="button"
                    onClick={requestContact}
                    className="mt-2.5 w-full cursor-pointer rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                  >
                    Request Contact Permission
                  </button>
                </div>
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

interface TeamsPageProps {
  user: PublicUser | null;
  onNavigate: (page: PageId) => void;
  onToast: (message: string, type?: 'success' | 'error' | 'info') => void;
  onRequireAuth: () => void;
}

export function TeamsPage({ user, onNavigate, onToast, onRequireAuth }: TeamsPageProps) {
  const [teams, setTeams] = useState<ProjectTeam[]>([]);
  const [invitations, setInvitations] = useState<TeamInvitation[]>([]);
  const [directory, setDirectory] = useState<Array<{ id: string; name: string; college: string; department: string }>>([]);
  const [form, setForm] = useState({
    name: '',
    projectTitle: '',
    category: 'AI' as ProjectCategory,
    description: '',
    openRoles: '',
  });
  const [inviteTeamId, setInviteTeamId] = useState('');
  const [inviteUserId, setInviteUserId] = useState('');
  const [inviteRole, setInviteRole] = useState('Frontend Developer');
  const [inviteMsg, setInviteMsg] = useState('');

  const load = () => {
    apiFetch<{
      teams: ProjectTeam[];
      invitations: TeamInvitation[];
      directory: Array<{ id: string; name: string; college: string; department: string }>;
    }>('/api/teams')
      .then((res) => {
        setTeams(res.teams);
        setInvitations(res.invitations);
        setDirectory(res.directory);
        if (res.teams.length > 0 && !inviteTeamId) setInviteTeamId(res.teams[0].id);
        if (res.directory.length > 0 && !inviteUserId) setInviteUserId(res.directory[0].id);
      })
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, [user]);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return onRequireAuth();
    try {
      await apiFetch('/api/teams', { method: 'POST', body: JSON.stringify(form) });
      setForm({ name: '', projectTitle: '', category: 'AI', description: '', openRoles: '' });
      load();
      onToast('Team created and open for invitations.', 'success');
    } catch (err: any) {
      onToast(err.message, 'error');
    }
  };

  const handleInvite = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return onRequireAuth();
    try {
      await apiFetch(`/api/teams/${inviteTeamId}/invite`, {
        method: 'POST',
        body: JSON.stringify({ toUserId: inviteUserId, roleNeeded: inviteRole, message: inviteMsg }),
      });
      setInviteMsg('');
      load();
      onToast('Team invitation sent.', 'success');
    } catch (err: any) {
      onToast(err.message, 'error');
    }
  };

  const respondInvite = async (id: string, action: 'accept' | 'reject') => {
    try {
      await apiFetch(`/api/invitations/${id}/respond`, {
        method: 'POST',
        body: JSON.stringify({ action }),
      });
      load();
      onToast(action === 'accept' ? 'Invitation accepted!' : 'Invitation declined.', 'info');
    } catch (err: any) {
      onToast(err.message, 'error');
    }
  };

  return (
    <div className="animate-fade-in">
      <PageHeader
        pageId="teams"
        breadcrumbs={[{ label: 'Home', page: 'home' }, { label: 'Find Team Members' }]}
        onNavigate={onNavigate}
        onBack={() => onNavigate('dashboard')}
      />

      <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
        {/* Invitations */}
        {user && invitations.length > 0 && (
          <section className="rounded-2xl border border-amber-200 bg-amber-50/60 p-6">
            <h2 className="font-heading text-lg font-bold text-slate-900">Team Invitations</h2>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              {invitations.map((inv) => (
                <div key={inv.id} className="rounded-xl border border-slate-200 bg-white p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-heading text-sm font-semibold text-slate-900">{inv.teamName}</p>
                      <p className="text-xs text-slate-500">
                        From {inv.fromUserName} → {inv.toUserName} · {inv.roleNeeded}
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-amber-700">{inv.status}</span>
                  </div>
                  <p className="mt-2 text-sm text-slate-600">{inv.message}</p>
                  {inv.status === 'Pending' && inv.toUserId === user.id && (
                    <div className="mt-3 flex gap-2">
                      <button
                        type="button"
                        onClick={() => respondInvite(inv.id, 'accept')}
                        className="cursor-pointer rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        Accept
                      </button>
                      <button
                        type="button"
                        onClick={() => respondInvite(inv.id, 'reject')}
                        className="cursor-pointer rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        Reject
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        <div className="grid gap-8 lg:grid-cols-12">
          {/* Existing Teams */}
          <div className="space-y-4 lg:col-span-7">
            <h2 className="font-heading text-xl font-bold text-slate-900">Active Recruiting Teams</h2>
            {teams.map((t) => (
              <div key={t.id} className="rounded-2xl border border-slate-200 bg-white p-6">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-xs text-slate-500">{t.category} · Lead: {t.ownerName}</p>
                    <h3 className="mt-0.5 font-heading text-lg font-semibold text-slate-900">{t.name}</h3>
                    <p className="text-sm font-medium text-amber-800">{t.projectTitle}</p>
                  </div>
                  <span className="text-xs font-semibold text-emerald-700">{t.status}</span>
                </div>
                <p className="mt-2 text-sm text-slate-600">{t.description}</p>
                <p className="mt-3 text-xs text-slate-700">
                  <strong>Open roles:</strong> {t.openRoles.join(', ') || 'General collaborators'}
                </p>
                <div className="mt-3 border-t border-slate-100 pt-3 text-xs text-slate-600">
                  <strong>Members ({t.members.length}):</strong>{' '}
                  {t.members.map((m) => `${m.name} (${m.role})`).join(' · ')}
                </div>
              </div>
            ))}
          </div>

          {/* Create & Invite forms */}
          <div className="space-y-6 lg:col-span-5">
            <form onSubmit={handleCreate} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6">
              <h3 className="font-heading text-lg font-bold text-slate-900">Create a Team</h3>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Team name"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                required
                value={form.projectTitle}
                onChange={(e) => setForm({ ...form, projectTitle: e.target.value })}
                placeholder="Project title"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value as ProjectCategory })}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                {PROJECT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <textarea
                required
                rows={2}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Project goal and timeline..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                value={form.openRoles}
                onChange={(e) => setForm({ ...form, openRoles: e.target.value })}
                placeholder="Open roles (comma separated)"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="w-full cursor-pointer rounded-lg bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-amber-700"
              >
                Create Team
              </button>
            </form>

            <form onSubmit={handleInvite} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6">
              <h3 className="flex items-center gap-2 font-heading text-lg font-bold text-slate-900">
                <UserPlus className="h-4 w-4 text-amber-600" />
                Send Team Invitation
              </h3>
              <select
                value={inviteTeamId}
                onChange={(e) => setInviteTeamId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                {teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
              <select
                value={inviteUserId}
                onChange={(e) => setInviteUserId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                {directory.map((d) => <option key={d.id} value={d.id}>{d.name} · {d.department}</option>)}
              </select>
              <input
                value={inviteRole}
                onChange={(e) => setInviteRole(e.target.value)}
                placeholder="Role needed"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <textarea
                rows={2}
                value={inviteMsg}
                onChange={(e) => setInviteMsg(e.target.value)}
                placeholder="Short invitation message..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="w-full cursor-pointer rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
              >
                Send Invitation
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
