import { useEffect, useState, type FormEvent } from 'react';
import { Bell, CheckCircle2, Mail, Send, ShieldCheck } from 'lucide-react';
import { formatCurrency } from '../config/pages.ts';
import { apiFetch } from '../lib/api.ts';
import type {
  IdeaSubmission,
  JobApplication,
  MessageItem,
  NotificationItem,
  PageId,
  PublicUser,
  ReviewItem,
  SupportTicket,
  ThankYouContext,
  TransactionRecord,
  UserActivityLog,
  UserRole,
} from '../types.ts';
import { PageHeader } from '../components/ui/PageHeader.tsx';

interface ProfilePageProps {
  user: PublicUser;
  onUserUpdated: (user: PublicUser) => void;
  onNavigate: (page: PageId) => void;
  onToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

export function ProfilePage({ user, onUserUpdated, onNavigate, onToast }: ProfilePageProps) {
  const [tab, setTab] = useState<'overview' | 'purchases' | 'sales' | 'applications' | 'ratings' | 'activity'>('overview');
  const [form, setForm] = useState<{
    name: string;
    mobile: string;
    college: string;
    department: string;
    bio: string;
    shareContact: boolean;
    roles: UserRole[];
  }>({
    name: user.name,
    mobile: user.mobile || '',
    college: user.college,
    department: user.department,
    bio: user.bio || '',
    shareContact: user.shareContact,
    roles: user.roles.filter((r) => r !== 'admin'),
  });
  const [txns, setTxns] = useState<TransactionRecord[]>([]);
  const [sales, setSales] = useState<IdeaSubmission[]>([]);
  const [apps, setApps] = useState<JobApplication[]>([]);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [activityLogs, setActivityLogs] = useState<UserActivityLog[]>([]);

  useEffect(() => {
    apiFetch<{ transactions: TransactionRecord[] }>('/api/wallet').then((r) => setTxns(r.transactions)).catch(() => {});
    apiFetch<{ submissions: IdeaSubmission[] }>('/api/sell-ideas').then((r) => setSales(r.submissions)).catch(() => {});
    apiFetch<{ applications: JobApplication[] }>('/api/applications').then((r) => setApps(r.applications)).catch(() => {});
    apiFetch<{ reviews: ReviewItem[] }>('/api/reviews').then((r) => setReviews(r.reviews.filter((rv) => rv.authorId === user.id))).catch(() => {});
    apiFetch<{ logs: UserActivityLog[] }>('/api/activity/me').then((r) => setActivityLogs(r.logs)).catch(() => {});
  }, [user.id]);

  const toggleRole = (role: UserRole) => {
    setForm((prev) => ({
      ...prev,
      roles: prev.roles.includes(role)
        ? prev.roles.length > 1 ? prev.roles.filter((r) => r !== role) : prev.roles
        : [...prev.roles, role],
    }));
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiFetch<{ user: PublicUser }>('/api/profile', {
        method: 'PATCH',
        body: JSON.stringify(form),
      });
      onUserUpdated(res.user);
      onToast('Profile and privacy settings saved.', 'success');
    } catch (err: any) {
      onToast(err.message, 'error');
    }
  };

  return (
    <div className="animate-fade-in">
      <PageHeader
        pageId="profile"
        title={user.name}
        subtitle={`${user.college} · ${user.department} · Joined ${user.joinedAt}`}
        breadcrumbs={[{ label: 'Home', page: 'home' }, { label: 'My Profile' }]}
        onNavigate={onNavigate}
        onBack={() => onNavigate('dashboard')}
      />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-wrap gap-1 rounded-xl bg-slate-200/70 p-1">
          {[
            { id: 'overview', label: 'Account & Privacy' },
            { id: 'purchases', label: 'Purchases & Payments' },
            { id: 'sales', label: 'Idea Sales' },
            { id: 'applications', label: 'Applications' },
            { id: 'ratings', label: 'My Ratings' },
            { id: 'activity', label: `Activity Tracking (${activityLogs.length})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as any)}
              className={`cursor-pointer rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                tab === t.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === 'overview' && (
          <form onSubmit={handleSave} className="max-w-3xl space-y-5 rounded-2xl border border-slate-200 bg-white p-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-slate-700">Full Name</label>
                <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700">Mobile</label>
                <input value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700">College</label>
                <input value={form.college} onChange={(e) => setForm({ ...form, college: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700">Department</label>
                <input value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">Bio</label>
              <textarea rows={3} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </div>

            {!user.roles.includes('admin') && (
              <div>
                <p className="text-sm font-medium text-slate-700">Active Roles</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {(['student', 'creator', 'developer', 'buyer'] as UserRole[]).map((role) => (
                    <button
                      key={role}
                      type="button"
                      onClick={() => toggleRole(role)}
                      className={`cursor-pointer rounded-md border px-3 py-1.5 text-xs font-semibold capitalize ${
                        form.roles.includes(role)
                          ? 'border-blue-600 bg-blue-50 text-blue-800'
                          : 'border-slate-200 text-slate-600'
                      }`}
                    >
                      {role}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={form.shareContact}
                onChange={(e) => setForm({ ...form, shareContact: e.target.checked })}
                className="mt-0.5 h-4 w-4"
              />
              <span>
                <strong className="block text-slate-900">Allow collaborators to view my email and phone number</strong>
                Keep unchecked to hide private contact details until you explicitly approve a permission request.
              </span>
            </label>

            <button type="submit" className="cursor-pointer rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">
              Save Changes
            </button>
          </form>
        )}

        {tab === 'purchases' && (
          <div className="rounded-2xl border border-slate-200 bg-white divide-y divide-slate-100">
            {txns.length === 0 ? (
              <p className="p-8 text-sm text-slate-500">No payments yet.</p>
            ) : txns.map((t) => (
              <div key={t.id} className="flex flex-wrap items-center justify-between gap-3 p-5 text-sm">
                <div>
                  <p className="font-semibold text-slate-900">{t.itemTitle}</p>
                  <p className="text-xs text-slate-500">{t.reference} · {t.method} · {t.createdAt}</p>
                </div>
                <div className="text-right">
                  <p className="font-bold tabular-nums text-[#0b1b36]">{formatCurrency(t.totalAmount)}</p>
                  <p className="text-xs font-semibold text-emerald-700">{t.status}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 'sales' && (
          <div className="rounded-2xl border border-slate-200 bg-white divide-y divide-slate-100">
            {sales.length === 0 ? (
              <p className="p-8 text-sm text-slate-500">No idea submissions yet.</p>
            ) : sales.map((s) => (
              <div key={s.id} className="flex flex-wrap items-center justify-between gap-3 p-5 text-sm">
                <div>
                  <p className="font-semibold text-slate-900">{s.title}</p>
                  <p className="text-xs text-slate-500">{s.category} · {s.createdAt}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs font-semibold text-teal-700">{s.status}</p>
                  {s.adminOffer && <p className="text-xs tabular-nums text-slate-600">Offer: {formatCurrency(s.adminOffer)}</p>}
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 'applications' && (
          <div className="rounded-2xl border border-slate-200 bg-white divide-y divide-slate-100">
            {apps.length === 0 ? (
              <p className="p-8 text-sm text-slate-500">No job applications yet.</p>
            ) : apps.map((a) => (
              <div key={a.id} className="flex flex-wrap items-center justify-between gap-3 p-5 text-sm">
                <div>
                  <p className="font-semibold text-slate-900">{a.jobTitle}</p>
                  <p className="text-xs text-slate-500">Resume: {a.resumeFileName} · {a.createdAt}</p>
                </div>
                <span className="text-xs font-semibold text-fuchsia-700">{a.status}</span>
              </div>
            ))}
          </div>
        )}

        {tab === 'ratings' && (
          <div className="rounded-2xl border border-slate-200 bg-white divide-y divide-slate-100">
            {reviews.length === 0 ? (
              <p className="p-8 text-sm text-slate-500">You have not published any reviews yet.</p>
            ) : reviews.map((r) => (
              <div key={r.id} className="p-5">
                <p className="text-sm font-semibold text-slate-900">{r.title} ({r.rating}/5)</p>
                <p className="mt-1 text-sm text-slate-600">{r.comment}</p>
                <p className="mt-1 text-xs text-slate-400">{r.targetTitle} · {r.createdAt}</p>
              </div>
            ))}
          </div>
        )}

        {tab === 'activity' && (
          <div className="rounded-2xl border border-slate-200 bg-white divide-y divide-slate-100">
            {activityLogs.length === 0 ? (
              <p className="p-8 text-sm text-slate-500">No tracked activity yet.</p>
            ) : activityLogs.map((log) => (
              <div key={log.id} className="flex flex-wrap items-start justify-between gap-2 p-5 text-sm">
                <div>
                  <p className="font-semibold text-slate-900">
                    {log.action} <span className="text-xs font-normal text-blue-700">· {log.category}</span>
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600">{log.details}</p>
                  <p className="mt-0.5 text-[11px] text-slate-400">Page: {log.page}</p>
                </div>
                <span className="tabular-nums text-xs text-slate-400">{log.createdAt}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

interface MessagesPageProps {
  onNavigate: (page: PageId) => void;
  onRefreshCount: (unread: number) => void;
  onToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

export function MessagesPage({ onNavigate, onRefreshCount, onToast }: MessagesPageProps) {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [contacts, setContacts] = useState<Array<{ id: string; name: string; college: string; role: string }>>([]);
  const [toUserId, setToUserId] = useState('');
  const [body, setBody] = useState('');

  const load = () => {
    apiFetch<{
      notifications: NotificationItem[];
      messages: MessageItem[];
      contacts: Array<{ id: string; name: string; college: string; role: string }>;
    }>('/api/messages')
      .then((res) => {
        setNotifications(res.notifications);
        setMessages(res.messages);
        setContacts(res.contacts);
        if (!toUserId && res.contacts.length > 0) setToUserId(res.contacts[0].id);
        onRefreshCount(res.notifications.filter((n) => !n.read).length);
      })
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const markAllRead = async () => {
    await apiFetch('/api/notifications/read-all', { method: 'POST' });
    load();
    onToast('All notifications marked as read.', 'info');
  };

  const sendMessage = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/messages', {
        method: 'POST',
        body: JSON.stringify({ toUserId, body, threadTitle: 'Direct collaboration thread' }),
      });
      setBody('');
      load();
      onToast('Message sent.', 'success');
    } catch (err: any) {
      onToast(err.message, 'error');
    }
  };

  return (
    <div className="animate-fade-in">
      <PageHeader
        pageId="messages"
        breadcrumbs={[{ label: 'Home', page: 'home' }, { label: 'Notifications & Messages' }]}
        onNavigate={onNavigate}
        onBack={() => onNavigate('dashboard')}
        action={
          <button type="button" onClick={markAllRead} className="cursor-pointer rounded-lg border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold text-white hover:bg-white/20">
            Mark all read
          </button>
        }
      />

      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-8 sm:px-6 lg:grid-cols-12 lg:px-8">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5">
          <h2 className="flex items-center gap-2 font-heading text-lg font-bold text-slate-900">
            <Bell className="h-4 w-4 text-indigo-600" /> Notifications
          </h2>
          <div className="mt-4 divide-y divide-slate-100">
            {notifications.map((n) => (
              <div key={n.id} className="py-3.5 first:pt-0">
                <div className="flex items-center justify-between gap-2">
                  <p className={`text-sm ${n.read ? 'text-slate-700' : 'font-semibold text-slate-900'}`}>{n.title}</p>
                  <span className="text-[11px] tabular-nums text-slate-400">{n.createdAt}</span>
                </div>
                <p className="mt-1 text-xs text-slate-600">{n.body}</p>
                {n.linkPage && (
                  <button
                    type="button"
                    onClick={() => onNavigate(n.linkPage!)}
                    className="mt-1 cursor-pointer text-xs font-semibold text-indigo-700 hover:underline"
                  >
                    Open {n.linkPage}
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7">
          <h2 className="flex items-center gap-2 font-heading text-lg font-bold text-slate-900">
            <Mail className="h-4 w-4 text-blue-600" /> Direct Messages
          </h2>

          <div className="max-h-96 space-y-3 overflow-y-auto rounded-xl bg-slate-50 p-4">
            {messages.length === 0 ? (
              <p className="text-sm text-slate-500">No messages yet. Start a conversation below.</p>
            ) : messages.map((m) => (
              <div key={m.id} className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                  <span><strong className="text-slate-900">{m.fromUserName}</strong> → {m.toUserName}</span>
                  <span className="tabular-nums">{m.createdAt}</span>
                </div>
                <p className="mt-1.5 text-sm text-slate-700">{m.body}</p>
              </div>
            ))}
          </div>

          <form onSubmit={sendMessage} className="space-y-3 border-t border-slate-100 pt-4">
            <select value={toUserId} onChange={(e) => setToUserId(e.target.value)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
              {contacts.map((c) => <option key={c.id} value={c.id}>{c.name} · {c.college}</option>)}
            </select>
            <div className="flex gap-2">
              <input required value={body} onChange={(e) => setBody(e.target.value)} placeholder="Write a message..." className="flex-1 rounded-lg border border-slate-300 px-3.5 py-2 text-sm" />
              <button type="submit" className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 whitespace-nowrap">
                <Send className="h-3.5 w-3.5" /> Send
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

interface SupportPageProps {
  user: PublicUser | null;
  onNavigate: (page: PageId) => void;
  onToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

export function SupportPage({ user, onNavigate, onToast }: SupportPageProps) {
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [form, setForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    type: 'Help' as SupportTicket['type'],
    subject: '',
    relatedRef: '',
    message: '',
  });

  const load = () => {
    apiFetch<{ tickets: SupportTicket[] }>('/api/support')
      .then((res) => setTickets(res.tickets))
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, [user]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/support', { method: 'POST', body: JSON.stringify(form) });
      setForm({ ...form, subject: '', relatedRef: '', message: '' });
      load();
      onToast('Support request submitted.', 'success');
    } catch (err: any) {
      onToast(err.message, 'error');
    }
  };

  return (
    <div className="animate-fade-in">
      <PageHeader
        pageId="support"
        breadcrumbs={[{ label: 'Home', page: 'home' }, { label: 'Contact & Support' }]}
        onNavigate={onNavigate}
        onBack={() => onNavigate('home')}
      />

      <div className="mx-auto max-w-7xl space-y-10 px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid gap-6 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="font-heading text-base font-bold text-slate-900">About ProjectHub</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Built to give students and indie builders a single trusted hub for project ideas, licensing, teams, grants, and verified handovers.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="font-heading text-base font-bold text-slate-900">Refund & Dispute Desk</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              File a refund or complaint ticket below with your transaction reference (e.g., PH-TXN-...). Administrators review and issue wallet refunds directly.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="font-heading text-base font-bold text-slate-900">Policies & Privacy</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Read full written ownership, non-loan funding rules, academic integrity standards, and contact privacy protections.
            </p>
            <button type="button" onClick={() => onNavigate('terms')} className="mt-3 cursor-pointer text-xs font-semibold text-teal-700 hover:underline">
              Open Terms & Conditions
            </button>
          </div>
        </div>

        <div className="grid gap-8 lg:grid-cols-12">
          <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-6">
            <h2 className="font-heading text-lg font-bold text-slate-900">Send Help, Feedback, or Complaint</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Your name" className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="Your email" className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as any })} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
                <option value="Help">Help & General Question</option>
                <option value="Feedback">Feedback</option>
                <option value="Complaint">Complaint / Dispute</option>
                <option value="Refund Request">Refund Request</option>
              </select>
              <input value={form.relatedRef} onChange={(e) => setForm({ ...form, relatedRef: e.target.value })} placeholder="Order/Ref ID (optional)" className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono" />
            </div>
            <input required value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="Subject" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            <textarea required rows={4} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} placeholder="Describe your request clearly..." className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            <button type="submit" className="w-full cursor-pointer rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-700">
              Submit Request
            </button>
          </form>

          <div className="space-y-4 lg:col-span-6">
            <h2 className="font-heading text-lg font-bold text-slate-900">Your Tickets & Responses</h2>
            {tickets.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
                Sign in or submit a ticket to track support replies here.
              </div>
            ) : tickets.map((t) => (
              <div key={t.id} className="rounded-2xl border border-slate-200 bg-white p-5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs text-slate-500">{t.type} · {t.createdAt} {t.relatedRef ? `· ${t.relatedRef}` : ''}</p>
                    <h3 className="mt-0.5 font-heading text-base font-semibold text-slate-900">{t.subject}</h3>
                  </div>
                  <span className="text-xs font-semibold text-teal-700">{t.status}</span>
                </div>
                <p className="mt-2 text-sm text-slate-600">{t.message}</p>
                {t.adminReply && (
                  <p className="mt-3 rounded-lg bg-teal-50 p-3 text-xs text-teal-950">
                    <ShieldCheck className="mr-1 inline h-3.5 w-3.5" />
                    <strong>Support reply:</strong> {t.adminReply}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

interface ThankYouPageProps {
  context: ThankYouContext | null;
  onNavigate: (page: PageId) => void;
}

export function ThankYouPage({ context, onNavigate }: ThankYouPageProps) {
  return (
    <div className="animate-fade-in">
      <PageHeader
        pageId="thank-you"
        breadcrumbs={[{ label: 'Home', page: 'home' }, { label: 'Thank You' }]}
        onNavigate={onNavigate}
      />
      <div className="mx-auto max-w-2xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs sm:p-10">
          <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-600" />
          <h2 className="mt-4 font-heading text-2xl font-bold text-[#0b1b36]">
            {context?.title || 'Thank You for Using ProjectHub!'}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            {context?.subtitle || 'Your request has been safely recorded in your workspace.'}
          </p>

          {(context?.reference || context?.amount !== undefined) && (
            <div className="mx-auto mt-6 max-w-sm rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
              {context.reference && (
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Reference</span>
                  <span className="font-mono font-semibold text-slate-900">{context.reference}</span>
                </div>
              )}
              {context.amount !== undefined && (
                <div className="mt-2 flex justify-between gap-2">
                  <span className="text-slate-500">Amount</span>
                  <span className="font-bold tabular-nums text-emerald-700">{formatCurrency(context.amount)}</span>
                </div>
              )}
            </div>
          )}

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate(context?.nextPage || 'dashboard')}
              className="cursor-pointer rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
            >
              {context?.nextLabel || 'Go to Dashboard'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate(context?.secondaryPage || 'home')}
              className="cursor-pointer rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
            >
              {context?.secondaryLabel || 'Return Home'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
