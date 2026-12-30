import { useEffect, useState, type FormEvent } from 'react';
import { formatCurrency } from '../config/pages.ts';
import { apiFetch, getAuthToken } from '../lib/api.ts';
import type {
  FundingApplication,
  IdeaSubmission,
  JobPosting,
  PageId,
  ProjectListing,
  ProjectTeam,
  PublicUser,
  ReviewItem,
  SiteContentNotice,
  SupportTicket,
  TransactionRecord,
  UserActivityLog,
} from '../types.ts';
import { PageHeader } from '../components/ui/PageHeader.tsx';

interface AdminPageProps {
  onNavigate: (page: PageId) => void;
  onToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

interface AdminOverview {
  analytics: {
    totalUsers: number;
    activeListings: number;
    grossVolume: number;
    platformRevenue: number;
    grantsApproved: number;
    openTickets: number;
    pendingIdeas: number;
    categoryCounts: Record<string, number>;
  };
  users: PublicUser[];
  projects: ProjectListing[];
  ideaSubmissions: IdeaSubmission[];
  teams: ProjectTeam[];
  jobs: JobPosting[];
  funding: FundingApplication[];
  transactions: TransactionRecord[];
  tickets: SupportTicket[];
  reviews: ReviewItem[];
  activityLogs: UserActivityLog[];
  siteContent: SiteContentNotice;
}

export function AdminPage({ onNavigate, onToast }: AdminPageProps) {
  const [data, setData] = useState<AdminOverview | null>(null);
  const [tab, setTab] = useState<'analytics' | 'users' | 'tracking' | 'ideas' | 'listings' | 'funding' | 'transactions' | 'tickets' | 'reviews' | 'content'>('analytics');
  const [activityFilterUser, setActivityFilterUser] = useState('All');
  const [activityFilterCat, setActivityFilterCat] = useState('All');
  const [offerDraft, setOfferDraft] = useState<Record<string, string>>({});
  const [ticketReply, setTicketReply] = useState<Record<string, string>>({});
  const [contentForm, setContentForm] = useState<SiteContentNotice>({
    announcementBanner: '',
    academicIntegrityNotice: '',
    heroSubheadline: '',
  });
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    apiFetch<AdminOverview>('/api/admin/overview')
      .then((res) => {
        setData(res);
        setContentForm(res.siteContent);
        setError(null);
      })
      .catch((err) => setError(err.message));
  };

  useEffect(() => {
    load();
  }, []);

  if (error) {
    return (
      <div className="animate-fade-in">
        <PageHeader pageId="admin" breadcrumbs={[{ label: 'Home', page: 'home' }, { label: 'Admin Console' }]} onNavigate={onNavigate} />
        <div className="mx-auto max-w-xl px-4 py-16 text-center">
          <p className="font-heading text-xl font-bold text-slate-900">Protected Administrator Area</p>
          <p className="mt-2 text-sm text-slate-600">{error}</p>
          <button type="button" onClick={() => onNavigate('login')} className="mt-5 cursor-pointer rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white">
            Open Admin Sign In
          </button>
        </div>
      </div>
    );
  }

  if (!data) {
    return <div className="mx-auto max-w-7xl px-4 py-12"><div className="h-80 animate-pulse rounded-2xl bg-slate-200" /></div>;
  }

  const maxCat = Math.max(1, ...Object.values(data.analytics.categoryCounts));

  const sendOffer = async (id: string, status: 'Offer Made' | 'Declined') => {
    try {
      await apiFetch(`/api/admin/ideas/${id}/offer`, {
        method: 'POST',
        body: JSON.stringify({
          status,
          adminOffer: status === 'Offer Made' ? Number(offerDraft[id] || 7500) : 0,
          adminNotes: status === 'Offer Made' ? 'Reviewed and approved for licensing offer.' : 'Needs further validation before purchase.',
        }),
      });
      load();
      onToast(`Idea updated: ${status}`, 'success');
    } catch (err: any) {
      onToast(err.message, 'error');
    }
  };

  const reviewGrant = async (id: string, status: 'Approved' | 'Changes Requested' | 'Declined') => {
    try {
      await apiFetch(`/api/admin/funding/${id}/review`, {
        method: 'POST',
        body: JSON.stringify({ status, reviewerNote: `Committee decision: ${status}.` }),
      });
      load();
      onToast(`Grant marked ${status}.`, 'success');
    } catch (err: any) {
      onToast(err.message, 'error');
    }
  };

  const refundTxn = async (id: string) => {
    try {
      await apiFetch(`/api/admin/transactions/${id}/refund`, { method: 'POST' });
      load();
      onToast('Transaction refunded to buyer simulated wallet.', 'success');
    } catch (err: any) {
      onToast(err.message, 'error');
    }
  };

  const toggleListing = async (id: string, status: 'Active' | 'Archived') => {
    try {
      await apiFetch(`/api/admin/projects/${id}/status`, {
        method: 'POST',
        body: JSON.stringify({ status }),
      });
      load();
      onToast(`Listing set to ${status}.`, 'info');
    } catch (err: any) {
      onToast(err.message, 'error');
    }
  };

  const moderateReview = async (id: string, status: 'Published' | 'Hidden') => {
    try {
      await apiFetch(`/api/admin/reviews/${id}/moderate`, {
        method: 'POST',
        body: JSON.stringify({ status }),
      });
      load();
      onToast(`Review ${status.toLowerCase()}.`, 'info');
    } catch (err: any) {
      onToast(err.message, 'error');
    }
  };

  const resolveTicket = async (id: string) => {
    try {
      await apiFetch(`/api/admin/tickets/${id}/resolve`, {
        method: 'POST',
        body: JSON.stringify({ adminReply: ticketReply[id] || 'Resolved by ProjectHub Support.' }),
      });
      load();
      onToast('Ticket resolved.', 'success');
    } catch (err: any) {
      onToast(err.message, 'error');
    }
  };

  const saveContent = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/admin/content', { method: 'PATCH', body: JSON.stringify(contentForm) });
      load();
      onToast('Homepage content notices updated.', 'success');
    } catch (err: any) {
      onToast(err.message, 'error');
    }
  };

  return (
    <div className="animate-fade-in">
      <PageHeader
        pageId="admin"
        breadcrumbs={[{ label: 'Home', page: 'home' }, { label: 'Admin Console' }]}
        onNavigate={onNavigate}
        onBack={() => onNavigate('home')}
      />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Tabs */}
        <div className="mb-6 flex flex-wrap gap-1 rounded-xl bg-slate-200/70 p-1">
          {[
            { id: 'analytics', label: 'Analytics' },
            { id: 'users', label: `Users (${data.users.length})` },
            { id: 'tracking', label: `User Tracking (${data.activityLogs?.length || 0})` },
            { id: 'ideas', label: `Idea Offers (${data.ideaSubmissions.length})` },
            { id: 'listings', label: `Listings (${data.projects.length})` },
            { id: 'funding', label: `Funding (${data.funding.length})` },
            { id: 'transactions', label: `Transactions (${data.transactions.length})` },
            { id: 'tickets', label: `Complaints (${data.tickets.length})` },
            { id: 'reviews', label: `Reviews (${data.reviews.length})` },
            { id: 'content', label: 'Site Content' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as any)}
              className={`cursor-pointer rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                tab === t.id ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === 'analytics' && (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <p className="text-xs text-slate-500">Registered users</p>
                <p className="mt-1 font-heading text-3xl font-bold tabular-nums text-[#0b1b36]">{data.analytics.totalUsers}</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <p className="text-xs text-slate-500">Gross transaction volume (sim)</p>
                <p className="mt-1 font-heading text-3xl font-bold tabular-nums text-blue-700">{formatCurrency(data.analytics.grossVolume)}</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <p className="text-xs text-slate-500">Platform fees (5%)</p>
                <p className="mt-1 font-heading text-3xl font-bold tabular-nums text-emerald-700">{formatCurrency(data.analytics.platformRevenue)}</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <p className="text-xs text-slate-500">Approved grants</p>
                <p className="mt-1 font-heading text-3xl font-bold tabular-nums text-teal-700">{formatCurrency(data.analytics.grantsApproved)}</p>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="font-heading text-base font-bold text-slate-900">Active Listings by Domain</h2>
              <div className="mt-4 space-y-2.5">
                {Object.entries(data.analytics.categoryCounts).map(([cat, count]) => (
                  <div key={cat} className="grid grid-cols-12 items-center gap-3 text-xs">
                    <span className="col-span-4 sm:col-span-2 font-medium text-slate-700">{cat}</span>
                    <div className="col-span-6 sm:col-span-9 h-3 overflow-hidden rounded-full bg-slate-100">
                      <div className="h-full rounded-full bg-blue-600" style={{ width: `${(count / maxCat) * 100}%` }} />
                    </div>
                    <span className="col-span-2 sm:col-span-1 text-right font-semibold tabular-nums text-slate-900">{count}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'users' && (
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500">
                <tr>
                  <th className="px-5 py-3">Name</th>
                  <th className="px-5 py-3">College & Dept</th>
                  <th className="px-5 py-3">Roles</th>
                  <th className="px-5 py-3 text-right">Simulated Wallet</th>
                  <th className="px-5 py-3">Verified</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.users.map((u) => (
                  <tr key={u.id}>
                    <td className="px-5 py-3 font-medium text-slate-900">{u.name}<div className="text-xs text-slate-500">{u.email}</div></td>
                    <td className="px-5 py-3 text-xs text-slate-600">{u.college} · {u.department}</td>
                    <td className="px-5 py-3 text-xs capitalize text-slate-700">{u.roles.join(', ')}</td>
                    <td className="px-5 py-3 text-right font-semibold tabular-nums">{formatCurrency(u.walletBalance)}</td>
                    <td className="px-5 py-3 text-xs">{u.emailVerified ? 'Yes' : 'Pending'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'tracking' && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-3 rounded-2xl border border-slate-200 bg-white p-4">
              <select
                value={activityFilterUser}
                onChange={(e) => setActivityFilterUser(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium"
              >
                <option value="All">All Users</option>
                {data.users.map((u) => (
                  <option key={u.id} value={u.id}>{u.name} ({u.email})</option>
                ))}
              </select>
              <select
                value={activityFilterCat}
                onChange={(e) => setActivityFilterCat(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium"
              >
                <option value="All">All Categories</option>
                {['Auth', 'Project', 'Proof', 'Payment', 'Team', 'Job', 'Funding', 'Tracking', 'Support', 'Admin'].map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Timestamp</th>
                    <th className="px-5 py-3">User</th>
                    <th className="px-5 py-3">Action</th>
                    <th className="px-5 py-3">Category</th>
                    <th className="px-5 py-3">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(data.activityLogs || [])
                    .filter((l) => (activityFilterUser === 'All' || l.userId === activityFilterUser) && (activityFilterCat === 'All' || l.category === activityFilterCat))
                    .map((l) => (
                      <tr key={l.id}>
                        <td className="px-5 py-3 font-mono text-xs text-slate-500 whitespace-nowrap">{l.createdAt}</td>
                        <td className="px-5 py-3 font-medium text-slate-900">
                          {l.userName}
                          <div className="text-[11px] text-slate-500">{l.userEmail || l.userId}</div>
                        </td>
                        <td className="px-5 py-3 text-xs font-semibold text-slate-800">{l.action}</td>
                        <td className="px-5 py-3 text-xs text-blue-700">{l.category}</td>
                        <td className="px-5 py-3 text-xs text-slate-600">{l.details}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'ideas' && (
          <div className="space-y-4">
            {data.ideaSubmissions.map((s) => (
              <div key={s.id} className="rounded-2xl border border-slate-200 bg-white p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="font-heading text-base font-semibold text-slate-900">{s.title}</h3>
                    <p className="text-xs text-slate-500">By {s.ownerName} · Price {formatCurrency(s.expectedPrice)}</p>
                  </div>
                  <span className="text-xs font-semibold text-teal-700">{s.status}</span>
                </div>
                <p className="mt-2 text-sm text-slate-600">{s.solution}</p>
                {s.status !== 'Paid' && (
                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <input
                      type="number"
                      placeholder="Offer amount (₹)"
                      value={offerDraft[s.id] ?? String(s.adminOffer || s.expectedPrice)}
                      onChange={(e) => setOfferDraft({ ...offerDraft, [s.id]: e.target.value })}
                      className="w-40 rounded-lg border border-slate-300 px-3 py-1.5 text-sm tabular-nums"
                    />
                    <button type="button" onClick={() => sendOffer(s.id, 'Offer Made')} className="cursor-pointer rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white">Send Offer</button>
                    <button type="button" onClick={() => sendOffer(s.id, 'Declined')} className="cursor-pointer rounded-md border border-slate-300 px-3 py-1.5 text-xs font-semibold text-rose-700">Decline</button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {tab === 'listings' && (
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500">
                <tr>
                  <th className="px-5 py-3">Listing</th>
                  <th className="px-5 py-3">Category</th>
                  <th className="px-5 py-3 text-right">Price</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.projects.map((p) => (
                  <tr key={p.id}>
                    <td className="px-5 py-3 font-medium text-slate-900">{p.title}</td>
                    <td className="px-5 py-3 text-xs text-slate-600">{p.category}</td>
                    <td className="px-5 py-3 text-right tabular-nums">{formatCurrency(p.price)}</td>
                    <td className="px-5 py-3 text-xs font-semibold">{p.status}</td>
                    <td className="px-5 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => toggleListing(p.id, p.status === 'Active' ? 'Archived' : 'Active')}
                        className="cursor-pointer rounded-md border border-slate-300 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        {p.status === 'Active' ? 'Archive' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'funding' && (
          <div className="space-y-4">
            {data.funding.map((f) => (
              <div key={f.id} className="rounded-2xl border border-slate-200 bg-white p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="font-heading text-base font-semibold text-slate-900">{f.projectTitle}</h3>
                    <p className="text-xs text-slate-500">{f.applicantName} · {f.fundingType} · <strong className="tabular-nums">{formatCurrency(f.requestedAmount)}</strong></p>
                  </div>
                  <span className="text-xs font-semibold text-emerald-700">{f.status}</span>
                </div>
                <p className="mt-2 text-sm text-slate-600">{f.summary}</p>
                {(f.proofType || f.proofRef || f.proofFileId) && (
                  <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs text-emerald-950 space-y-1">
                    <p><strong>Funding Proof:</strong> {f.proofType || 'Not specified'}</p>
                    {f.proofRef && <p className="break-all"><strong>Reference:</strong> <span className="font-mono">{f.proofRef}</span></p>}
                    {f.proofFileId && (
                      <button
                        type="button"
                        onClick={async () => {
                          const token = getAuthToken();
                          const res = await fetch(`/api/uploads/${f.proofFileId}`, {
                            headers: token ? { Authorization: `Bearer ${token}` } : {},
                          });
                          if (!res.ok) return onToast('Unable to download funding proof file.', 'error');
                          const blob = await res.blob();
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement('a');
                          a.href = url;
                          a.download = f.proofFileName || 'funding-proof';
                          a.click();
                          URL.revokeObjectURL(url);
                        }}
                        className="mt-1 inline-flex cursor-pointer items-center gap-1 rounded-md bg-emerald-700 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-800"
                      >
                        Download Proof ({f.proofFileName || 'file'})
                      </button>
                    )}
                  </div>
                )}
                {f.status !== 'Approved' && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button type="button" onClick={() => reviewGrant(f.id, 'Approved')} className="cursor-pointer rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white">Approve Grant</button>
                    <button type="button" onClick={() => reviewGrant(f.id, 'Changes Requested')} className="cursor-pointer rounded-md border border-slate-300 px-3 py-1.5 text-xs font-semibold text-amber-800">Request Changes</button>
                    <button type="button" onClick={() => reviewGrant(f.id, 'Declined')} className="cursor-pointer rounded-md border border-slate-300 px-3 py-1.5 text-xs font-semibold text-rose-700">Decline</button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {tab === 'transactions' && (
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500">
                <tr>
                  <th className="px-5 py-3">Ref</th>
                  <th className="px-5 py-3">Item</th>
                  <th className="px-5 py-3">User</th>
                  <th className="px-5 py-3 text-right">Total</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Refund</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.transactions.map((t) => (
                  <tr key={t.id}>
                    <td className="px-5 py-3 font-mono text-xs">{t.reference}</td>
                    <td className="px-5 py-3">{t.itemTitle}</td>
                    <td className="px-5 py-3 text-xs text-slate-600">{t.userName}</td>
                    <td className="px-5 py-3 text-right font-semibold tabular-nums">{formatCurrency(t.totalAmount)}</td>
                    <td className="px-5 py-3 text-xs font-semibold">{t.status}</td>
                    <td className="px-5 py-3 text-right">
                      {t.status === 'Verified' && t.itemType !== 'refund' && t.itemType !== 'grant' && (
                        <button type="button" onClick={() => refundTxn(t.id)} className="cursor-pointer rounded-md border border-rose-200 bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100">
                          Refund
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'tickets' && (
          <div className="space-y-4">
            {data.tickets.map((t) => (
              <div key={t.id} className="rounded-2xl border border-slate-200 bg-white p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-xs text-slate-500">{t.type} · {t.name} ({t.email}) {t.relatedRef ? `· ${t.relatedRef}` : ''}</p>
                    <h3 className="mt-0.5 font-heading text-base font-semibold text-slate-900">{t.subject}</h3>
                  </div>
                  <span className="text-xs font-semibold text-teal-700">{t.status}</span>
                </div>
                <p className="mt-2 text-sm text-slate-600">{t.message}</p>
                {t.status !== 'Resolved' && (
                  <div className="mt-3 flex gap-2">
                    <input
                      value={ticketReply[t.id] || ''}
                      onChange={(e) => setTicketReply({ ...ticketReply, [t.id]: e.target.value })}
                      placeholder="Write support resolution..."
                      className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                    />
                    <button type="button" onClick={() => resolveTicket(t.id)} className="cursor-pointer rounded-md bg-slate-900 px-4 py-1.5 text-xs font-semibold text-white">Resolve</button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {tab === 'reviews' && (
          <div className="space-y-3">
            {data.reviews.map((r) => (
              <div key={r.id} className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{r.title} ({r.rating}/5) — {r.targetTitle}</p>
                  <p className="mt-1 text-sm text-slate-600">{r.comment}</p>
                  <p className="mt-1 text-xs text-slate-400">{r.authorName} · Status: {r.status}</p>
                </div>
                <button
                  type="button"
                  onClick={() => moderateReview(r.id, r.status === 'Published' ? 'Hidden' : 'Published')}
                  className="cursor-pointer rounded-md border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  {r.status === 'Published' ? 'Hide' : 'Publish'}
                </button>
              </div>
            ))}
          </div>
        )}

        {tab === 'content' && (
          <form onSubmit={saveContent} className="max-w-3xl space-y-4 rounded-2xl border border-slate-200 bg-white p-6">
            <div>
              <label className="block text-sm font-medium text-slate-700">Homepage Announcement Banner</label>
              <input value={contentForm.announcementBanner} onChange={(e) => setContentForm({ ...contentForm, announcementBanner: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">Hero Subheadline</label>
              <textarea rows={3} value={contentForm.heroSubheadline} onChange={(e) => setContentForm({ ...contentForm, heroSubheadline: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">Academic Integrity Notice</label>
              <textarea rows={2} value={contentForm.academicIntegrityNotice} onChange={(e) => setContentForm({ ...contentForm, academicIntegrityNotice: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </div>
            <button type="submit" className="cursor-pointer rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800">
              Save Content Notices
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
