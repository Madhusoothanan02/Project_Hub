import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { CheckCircle2, CreditCard, ShieldCheck, Star, Upload, Wallet } from 'lucide-react';
import { formatCurrency, TRACKING_STAGES } from '../config/pages.ts';
import { apiFetch, fileToBase64 } from '../lib/api.ts';
import type {
  CheckoutDraft,
  PageId,
  ProjectListing,
  ProjectSubmissionItem,
  PublicUser,
  ReviewItem,
  ThankYouContext,
  TrackedProject,
  TrackingStage,
  TransactionRecord,
} from '../types.ts';
import { PageHeader } from '../components/ui/PageHeader.tsx';

interface PaymentPageProps {
  user: PublicUser;
  draft: CheckoutDraft | null;
  onNavigate: (page: PageId) => void;
  onThankYou: (ctx: ThankYouContext) => void;
  onUserRefresh: () => void;
  onToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

export function PaymentPage({
  user,
  draft,
  onNavigate,
  onThankYou,
  onUserRefresh,
  onToast,
}: PaymentPageProps) {
  const [method, setMethod] = useState<'UPI (Test Mode)' | 'Card (Test Mode)' | 'Simulated Wallet'>('UPI (Test Mode)');
  const [upiId, setUpiId] = useState('student@upi');
  const [cardNumber, setCardNumber] = useState('4242 4242 4242 4242');
  const [cardExpiry, setCardExpiry] = useState('12/29');
  const [cardCvvTemp, setCardCvvTemp] = useState(''); // Never sent or stored!
  const [processing, setProcessing] = useState(false);

  if (!draft) {
    return (
      <div className="animate-fade-in">
        <PageHeader
          pageId="payment"
          breadcrumbs={[{ label: 'Home', page: 'home' }, { label: 'Payment' }]}
          onNavigate={onNavigate}
          onBack={() => onNavigate('buy-ideas')}
        />
        <div className="mx-auto max-w-3xl px-4 py-16 text-center">
          <p className="font-heading text-xl font-bold text-slate-900">No item selected for checkout</p>
          <p className="mt-2 text-sm text-slate-600">Select a project listing, idea blueprint, or developer retainer first.</p>
          <button type="button" onClick={() => onNavigate('buy-ideas')} className="mt-5 cursor-pointer rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white">
            Browse Marketplace
          </button>
        </div>
      </div>
    );
  }

  const platformFee = draft.baseAmount > 0 ? Math.round(draft.baseAmount * 0.05) : 0;
  const totalAmount = draft.baseAmount + platformFee;

  const handlePay = async (e: FormEvent) => {
    e.preventDefault();
    setProcessing(true);
    try {
      // Strictly never transmit CVV, PIN, or banking passwords to the server.
      setCardCvvTemp('');
      const res = await apiFetch<{ transaction: TransactionRecord }>('/api/payments/checkout', {
        method: 'POST',
        body: JSON.stringify({
          itemType: draft.itemType,
          itemId: draft.itemId,
          method,
          upiId,
          cardNumber: cardNumber.replace(/\s+/g, ''),
        }),
      });
      onUserRefresh();
      onThankYou({
        title: 'Payment Verified (Test Mode)',
        subtitle: `Receipt recorded for ${draft.title}. ${
          draft.itemType === 'idea-access'
            ? 'Your full blueprint is now unlocked.'
            : 'Project tracking has been initialized automatically.'
        }`,
        reference: res.transaction.reference,
        amount: totalAmount,
        nextPage: draft.itemType === 'idea-access' ? 'get-ideas' : 'tracking',
        nextLabel: draft.itemType === 'idea-access' ? 'Open Unlocked Blueprint' : 'Track Project Progress',
        secondaryPage: 'wallet',
        secondaryLabel: 'View Wallet Receipt',
      });
    } catch (err: any) {
      onToast(err.message, 'error');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="animate-fade-in">
      <PageHeader
        pageId="payment"
        breadcrumbs={[{ label: 'Home', page: 'home' }, { label: 'Payment (Test Mode)' }]}
        onNavigate={onNavigate}
        onBack={() => onNavigate('buy-ideas')}
      />

      <div className="mx-auto grid max-w-5xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-12 lg:px-8">
        <form onSubmit={handlePay} className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 lg:col-span-7">
          <div className="rounded-lg border border-blue-200 bg-blue-50 p-3.5 text-xs leading-relaxed text-blue-950">
            <strong>Test Mode Gateway:</strong> Simulated checkout only. ProjectHub never stores card CVVs, PINs, or banking passwords.
          </div>

          <div className="grid gap-2.5 sm:grid-cols-3">
            {[
              { id: 'UPI (Test Mode)' as const, label: 'UPI', icon: ShieldCheck },
              { id: 'Card (Test Mode)' as const, label: 'Test Card', icon: CreditCard },
              { id: 'Simulated Wallet' as const, label: 'Wallet', icon: Wallet },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMethod(m.id)}
                className={`flex cursor-pointer items-center justify-center gap-2 rounded-lg border px-3 py-3 text-xs font-semibold transition-colors ${
                  method === m.id
                    ? 'border-blue-600 bg-blue-50 text-blue-800'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <m.icon className="h-4 w-4" />
                {m.label}
              </button>
            ))}
          </div>

          {method === 'UPI (Test Mode)' && (
            <div>
              <label className="block text-sm font-medium text-slate-700">Test UPI ID</label>
              <input
                required
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                placeholder="name@upi"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
              />
            </div>
          )}

          {method === 'Card (Test Mode)' && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700">Test Card Number (only last 4 digits recorded)</label>
                <input
                  required
                  value={cardNumber}
                  onChange={(e) => setCardNumber(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 font-mono text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700">Expiry (MM/YY)</label>
                  <input value={cardExpiry} onChange={(e) => setCardExpiry(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Test CVV (discarded immediately)</label>
                  <input
                    type="password"
                    maxLength={4}
                    placeholder="•••"
                    value={cardCvvTemp}
                    onChange={(e) => setCardCvvTemp(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
                  />
                </div>
              </div>
            </div>
          )}

          {method === 'Simulated Wallet' && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
              Available simulated balance:{' '}
              <strong className="tabular-nums text-[#0b1b36]">{formatCurrency(user.walletBalance)}</strong>
            </div>
          )}

          <button
            type="submit"
            disabled={processing}
            className="w-full cursor-pointer rounded-lg bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {processing ? 'Verifying Transaction...' : `Confirm Test Payment · ${formatCurrency(totalAmount)}`}
          </button>
        </form>

        <aside className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5">
          <h2 className="font-heading text-lg font-bold text-slate-900">Order Summary</h2>
          <p className="mt-2 font-medium text-slate-900">{draft.title}</p>
          {draft.licence && <p className="mt-0.5 text-xs text-slate-500">Licence: {draft.licence}</p>}

          <dl className="mt-5 space-y-3 border-t border-slate-100 pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-slate-600">Item price</dt>
              <dd className="tabular-nums font-medium text-slate-900">{formatCurrency(draft.baseAmount)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-600">Platform fee (5%)</dt>
              <dd className="tabular-nums font-medium text-slate-900">{formatCurrency(platformFee)}</dd>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-3 text-base font-bold">
              <dt className="text-slate-900">Total payable</dt>
              <dd className="tabular-nums text-[#0b1b36]">{formatCurrency(totalAmount)}</dd>
            </div>
          </dl>
        </aside>
      </div>
    </div>
  );
}

interface WalletPageProps {
  onNavigate: (page: PageId) => void;
  onUserRefresh: () => void;
  onToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

export function WalletPage({ onNavigate, onUserRefresh, onToast }: WalletPageProps) {
  const [balance, setBalance] = useState(0);
  const [pending, setPending] = useState(0);
  const [txns, setTxns] = useState<TransactionRecord[]>([]);
  const [notice, setNotice] = useState('');
  const [withdrawAmt, setWithdrawAmt] = useState('1000');

  const load = () => {
    apiFetch<{ walletBalance: number; pendingBalance: number; transactions: TransactionRecord[]; simulatedNotice: string }>(
      '/api/wallet',
    )
      .then((res) => {
        setBalance(res.walletBalance);
        setPending(res.pendingBalance);
        setTxns(res.transactions);
        setNotice(res.simulatedNotice);
      })
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const requestPayout = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/wallet/payout', {
        method: 'POST',
        body: JSON.stringify({ amount: Number(withdrawAmt), destination: 'Demo Bank Account' }),
      });
      load();
      onUserRefresh();
      onToast('Simulated withdrawal logged.', 'success');
    } catch (err: any) {
      onToast(err.message, 'error');
    }
  };

  return (
    <div className="animate-fade-in">
      <PageHeader
        pageId="wallet"
        breadcrumbs={[{ label: 'Home', page: 'home' }, { label: 'Dashboard', page: 'dashboard' }, { label: 'Wallet' }]}
        onNavigate={onNavigate}
        onBack={() => onNavigate('dashboard')}
      />

      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-950">
          {notice || 'Simulated wallet for demonstration. Real money requires an authorised financial provider.'}
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          <div className="rounded-2xl bg-gradient-to-br from-[#0b1b36] to-[#1d4ed8] p-6 text-white">
            <p className="text-xs text-blue-200">Available Balance (Simulated)</p>
            <p className="mt-2 font-heading text-3xl font-bold tabular-nums">{formatCurrency(balance)}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <p className="text-xs text-slate-500">Pending Delivery Release</p>
            <p className="mt-2 font-heading text-3xl font-bold tabular-nums text-amber-700">{formatCurrency(pending)}</p>
          </div>
          <form onSubmit={requestPayout} className="rounded-2xl border border-slate-200 bg-white p-6">
            <label className="text-xs font-semibold text-slate-700">Simulate Withdrawal (₹)</label>
            <div className="mt-2 flex gap-2">
              <input
                type="number"
                min={100}
                value={withdrawAmt}
                onChange={(e) => setWithdrawAmt(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums"
              />
              <button type="submit" className="cursor-pointer rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap">
                Request
              </button>
            </div>
          </form>
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="border-b border-slate-200 px-6 py-4">
            <h2 className="font-heading text-lg font-bold text-slate-900">Transaction & Refund History</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500">
                <tr>
                  <th className="px-6 py-3 font-medium">Reference</th>
                  <th className="px-6 py-3 font-medium">Description</th>
                  <th className="px-6 py-3 font-medium">Method</th>
                  <th className="px-6 py-3 font-medium">Status</th>
                  <th className="px-6 py-3 text-right font-medium">Amount</th>
                  <th className="px-6 py-3 font-medium">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {txns.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50">
                    <td className="px-6 py-3 font-mono text-xs text-slate-700">{t.reference}</td>
                    <td className="px-6 py-3 font-medium text-slate-900">{t.itemTitle}</td>
                    <td className="px-6 py-3 text-xs text-slate-600">{t.method} · {t.maskedInstrument}</td>
                    <td className={`px-6 py-3 text-xs font-semibold ${t.status === 'Refunded' ? 'text-rose-700' : t.status === 'Pending' ? 'text-amber-700' : 'text-emerald-700'}`}>
                      {t.status}
                    </td>
                    <td className="px-6 py-3 text-right font-semibold tabular-nums text-slate-900">
                      {formatCurrency(t.totalAmount)}
                    </td>
                    <td className="px-6 py-3 text-xs tabular-nums text-slate-500">{t.createdAt}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

interface TrackingPageProps {
  onNavigate: (page: PageId) => void;
  onToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

export function TrackingPage({ onNavigate, onToast }: TrackingPageProps) {
  const [projects, setProjects] = useState<TrackedProject[]>([]);
  const [stageNote, setStageNote] = useState<Record<string, string>>({});

  const load = () => {
    apiFetch<{ projects: TrackedProject[] }>('/api/tracking')
      .then((res) => setProjects(res.projects))
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const updateStage = async (id: string, stage: TrackingStage) => {
    try {
      await apiFetch(`/api/tracking/${id}/update`, {
        method: 'POST',
        body: JSON.stringify({ stage, note: stageNote[id] || `Moved project to ${stage}.` }),
      });
      setStageNote({ ...stageNote, [id]: '' });
      load();
      onToast(`Project updated to ${stage}.`, 'success');
    } catch (err: any) {
      onToast(err.message, 'error');
    }
  };

  return (
    <div className="animate-fade-in">
      <PageHeader
        pageId="tracking"
        breadcrumbs={[{ label: 'Home', page: 'home' }, { label: 'Project Tracking' }]}
        onNavigate={onNavigate}
        onBack={() => onNavigate('dashboard')}
        action={
          <button type="button" onClick={() => onNavigate('submission')} className="cursor-pointer rounded-lg bg-white px-4 py-2 text-xs font-semibold text-[#0b1b36] hover:bg-sky-50">
            Submit Deliverables
          </button>
        }
      />

      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        {projects.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-600">
            No tracked projects yet. Purchase a project or hire a developer to start milestone tracking.
          </div>
        ) : (
          projects.map((p) => {
            const currentIdx = TRACKING_STAGES.indexOf(p.stage);
            return (
              <div key={p.id} className="rounded-2xl border border-slate-200 bg-white p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="text-xs text-slate-500">{p.reference} · {p.category} · Due {p.dueDate}</p>
                    <h2 className="mt-0.5 font-heading text-xl font-bold text-slate-900">{p.title}</h2>
                    <p className="text-xs text-slate-600">
                      Buyer: {p.buyerName} · Developer: {p.developerName || 'Unassigned'}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-slate-500">Current stage</p>
                    <p className="font-heading text-base font-bold text-blue-700">{p.stage} ({p.progressPercent}%)</p>
                  </div>
                </div>

                {/* 8-Stage Pipeline */}
                <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-8">
                  {TRACKING_STAGES.map((stage, idx) => {
                    const done = idx <= currentIdx;
                    const active = idx === currentIdx;
                    return (
                      <div
                        key={stage}
                        className={`rounded-lg border px-2 py-2.5 text-center text-[11px] font-medium ${
                          active
                            ? 'border-blue-600 bg-blue-600 text-white font-semibold'
                            : done
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                            : 'border-slate-200 bg-slate-50 text-slate-500'
                        }`}
                      >
                        {stage}
                      </div>
                    );
                  })}
                </div>

                {/* Update controls */}
                <div className="mt-6 flex flex-col gap-3 rounded-xl bg-slate-50 p-4 sm:flex-row sm:items-center">
                  <input
                    value={stageNote[p.id] || ''}
                    onChange={(e) => setStageNote({ ...stageNote, [p.id]: e.target.value })}
                    placeholder="Add progress note for the next stage..."
                    className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  />
                  <select
                    value={p.stage}
                    onChange={(e) => updateStage(p.id, e.target.value as TrackingStage)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium"
                  >
                    {TRACKING_STAGES.map((st) => <option key={st} value={st}>Move to: {st}</option>)}
                  </select>
                </div>

                <div className="mt-5 divide-y divide-slate-100 border-t border-slate-100 pt-3">
                  {p.updates.slice().reverse().map((u) => (
                    <div key={u.id} className="flex flex-wrap items-baseline justify-between gap-2 py-2.5 text-xs">
                      <p className="text-slate-700">
                        <strong className="text-slate-900">{u.stage}:</strong> {u.note} <span className="text-slate-400">({u.author})</span>
                      </p>
                      <span className="tabular-nums text-slate-400">{u.createdAt}</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

interface ReviewsPageProps {
  user: PublicUser | null;
  onNavigate: (page: PageId) => void;
  onToast: (message: string, type?: 'success' | 'error' | 'info') => void;
  onRequireAuth: () => void;
}

export function ReviewsPage({ user, onNavigate, onToast, onRequireAuth }: ReviewsPageProps) {
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [projects, setProjects] = useState<ProjectListing[]>([]);
  const [targetId, setTargetId] = useState('platform');
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');

  const load = () => {
    apiFetch<{ reviews: ReviewItem[] }>('/api/reviews').then((r) => setReviews(r.reviews)).catch(() => {});
    apiFetch<{ projects: ProjectListing[] }>('/api/projects').then((r) => setProjects(r.projects)).catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return onRequireAuth();
    const prj = projects.find((p) => p.id === targetId);
    try {
      await apiFetch('/api/reviews', {
        method: 'POST',
        body: JSON.stringify({
          targetType: prj ? 'project' : 'platform',
          targetId,
          targetTitle: prj ? prj.title : 'ProjectHub Platform',
          rating,
          title,
          comment,
        }),
      });
      setTitle('');
      setComment('');
      setRating(5);
      load();
      onToast('Review published.', 'success');
    } catch (err: any) {
      onToast(err.message, 'error');
    }
  };

  return (
    <div className="animate-fade-in">
      <PageHeader
        pageId="reviews"
        breadcrumbs={[{ label: 'Home', page: 'home' }, { label: 'Ratings & Reviews' }]}
        onNavigate={onNavigate}
        onBack={() => onNavigate('dashboard')}
      />

      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-8 sm:px-6 lg:grid-cols-12 lg:px-8">
        <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5">
          <h2 className="font-heading text-lg font-bold text-slate-900">Write a Review</h2>
          <div>
            <label className="block text-sm font-medium text-slate-700">What are you reviewing?</label>
            <select value={targetId} onChange={(e) => setTargetId(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
              <option value="platform">ProjectHub Platform</option>
              {projects.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700">Star Rating</label>
            <div className="mt-1.5 flex gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} type="button" onClick={() => setRating(n)} className="cursor-pointer p-1">
                  <Star className={`h-6 w-6 ${n <= rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`} />
                </button>
              ))}
            </div>
          </div>
          <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Short headline" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          <textarea required rows={4} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Share specific feedback on quality, docs, or delivery..." className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          <button type="submit" className="w-full cursor-pointer rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">
            Publish Review
          </button>
          <p className="text-xs text-slate-500">Reviews are subject to administrator moderation rules.</p>
        </form>

        <div className="space-y-4 lg:col-span-7">
          {reviews.map((r) => (
            <div key={r.id} className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-xs text-slate-500">{r.targetTitle} · {r.createdAt}</p>
                  <h3 className="mt-0.5 font-heading text-base font-semibold text-slate-900">{r.title}</h3>
                </div>
                <div className="flex items-center gap-0.5 text-amber-400">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star key={n} className={`h-4 w-4 ${n <= r.rating ? 'fill-amber-400' : 'text-slate-200'}`} />
                  ))}
                </div>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-slate-700">{r.comment}</p>
              <p className="mt-2 text-xs text-slate-400">By {r.authorName} ({r.authorRole})</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

interface SubmissionPageProps {
  onNavigate: (page: PageId) => void;
  onToast: (message: string, type?: 'success' | 'error' | 'info') => void;
  onThankYou: (ctx: ThankYouContext) => void;
}

export function SubmissionPage({ onNavigate, onToast, onThankYou }: SubmissionPageProps) {
  const [tracked, setTracked] = useState<TrackedProject[]>([]);
  const [submissions, setSubmissions] = useState<ProjectSubmissionItem[]>([]);
  const [trackedProjectId, setTrackedProjectId] = useState('');
  const [sourceCodeRef, setSourceCodeRef] = useState('');
  const [reportFileName, setReportFileName] = useState('Final_Project_Report.pdf');
  const [documentationFileName, setDocumentationFileName] = useState('Setup_And_API_Docs.pdf');
  const [screenshotFileNames, setScreenshotFileNames] = useState('');
  const [demoVideoUrl, setDemoVideoUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [uploadedFileIds, setUploadedFileIds] = useState<string[]>([]);
  const [uploadedNames, setUploadedNames] = useState<string[]>([]);

  const load = () => {
    apiFetch<{ projects: TrackedProject[] }>('/api/tracking').then((r) => {
      setTracked(r.projects);
      if (r.projects.length > 0 && !trackedProjectId) setTrackedProjectId(r.projects[0].id);
    }).catch(() => {});
    apiFetch<{ submissions: ProjectSubmissionItem[] }>('/api/submissions').then((r) => setSubmissions(r.submissions)).catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const handleFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const base64Data = await fileToBase64(file);
      const res = await apiFetch<{ file: { id: string; originalName: string } }>('/api/uploads', {
        method: 'POST',
        body: JSON.stringify({
          fileName: file.name,
          mimeType: file.type || 'application/octet-stream',
          purpose: 'submission',
          base64Data,
        }),
      });
      setUploadedFileIds((prev) => [...prev, res.file.id]);
      setUploadedNames((prev) => [...prev, res.file.originalName]);
      onToast(`Protected file uploaded: ${res.file.originalName}`, 'success');
    } catch (err: any) {
      onToast(err.message, 'error');
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiFetch<{ submission: ProjectSubmissionItem }>('/api/submissions', {
        method: 'POST',
        body: JSON.stringify({
          trackedProjectId,
          sourceCodeRef,
          reportFileName,
          documentationFileName,
          screenshotFileNames: screenshotFileNames.split(',').map((s) => s.trim()).filter(Boolean),
          demoVideoUrl,
          notes,
          uploadedFileIds,
        }),
      });
      setSourceCodeRef('');
      setDemoVideoUrl('');
      setNotes('');
      setUploadedFileIds([]);
      setUploadedNames([]);
      load();
      onThankYou({
        title: 'Project Deliverables Submitted',
        subtitle: `Final files for ${res.submission.projectTitle} are protected and ready for final review.`,
        reference: res.submission.id.toUpperCase(),
        nextPage: 'tracking',
        nextLabel: 'View Project Tracking',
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
        pageId="submission"
        breadcrumbs={[{ label: 'Home', page: 'home' }, { label: 'Project Submission' }]}
        onNavigate={onNavigate}
        onBack={() => onNavigate('tracking')}
      />

      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-8 sm:px-6 lg:grid-cols-12 lg:px-8">
        <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-6">
          <h2 className="font-heading text-lg font-bold text-slate-900">Upload Final Delivery Pack</h2>
          <div>
            <label className="block text-sm font-medium text-slate-700">Linked Tracked Project</label>
            <select value={trackedProjectId} onChange={(e) => setTrackedProjectId(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
              {tracked.map((t) => <option key={t.id} value={t.id}>{t.title} ({t.reference})</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700">Source Code Archive / Repository Reference</label>
            <input required value={sourceCodeRef} onChange={(e) => setSourceCodeRef(e.target.value)} placeholder="e.g., github.com/team/project or bundle.zip" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">Project Report Name</label>
              <input value={reportFileName} onChange={(e) => setReportFileName(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Documentation Name</label>
              <input value={documentationFileName} onChange={(e) => setDocumentationFileName(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </div>
          </div>
          <input value={screenshotFileNames} onChange={(e) => setScreenshotFileNames(e.target.value)} placeholder="Screenshot filenames (comma separated)" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          <input type="url" value={demoVideoUrl} onChange={(e) => setDemoVideoUrl(e.target.value)} placeholder="Demo video URL (https://...)" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />

          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-teal-300 bg-teal-50/50 px-4 py-4 text-xs font-semibold text-teal-900 hover:bg-teal-50">
            <Upload className="h-4 w-4" />
            Attach protected file (PDF, ZIP, PNG, JPG, TXT, max 2 MB)
            <input type="file" onChange={handleFile} className="hidden" />
          </label>
          {uploadedNames.length > 0 && (
            <p className="text-xs text-emerald-700">Attached: {uploadedNames.join(', ')}</p>
          )}

          <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Handover instructions and setup notes..." className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          <button type="submit" className="w-full cursor-pointer rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-700">
            Submit Final Deliverables
          </button>
        </form>

        <div className="space-y-4 lg:col-span-6">
          <h2 className="font-heading text-lg font-bold text-slate-900">Submitted Delivery Packs</h2>
          {submissions.map((s) => (
            <div key={s.id} className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-heading text-base font-semibold text-slate-900">{s.projectTitle}</h3>
                  <p className="text-xs text-slate-500">By {s.submittedByName} · {s.createdAt}</p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700">
                  <CheckCircle2 className="h-3.5 w-3.5" /> {s.status}
                </span>
              </div>
              <dl className="mt-3 space-y-1 text-xs text-slate-600">
                <div><strong>Source:</strong> {s.sourceCodeRef}</div>
                <div><strong>Report:</strong> {s.reportFileName} · <strong>Docs:</strong> {s.documentationFileName}</div>
                {s.screenshotFileNames.length > 0 && <div><strong>Screenshots:</strong> {s.screenshotFileNames.join(', ')}</div>}
                <div><strong>Demo:</strong> {s.demoVideoUrl}</div>
              </dl>
              {s.notes && <p className="mt-2 rounded-lg bg-slate-50 p-3 text-xs text-slate-700">{s.notes}</p>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
