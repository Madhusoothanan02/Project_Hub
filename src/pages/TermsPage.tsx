import { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { apiFetch } from '../lib/api.ts';
import type { PageId, PublicUser } from '../types.ts';
import { PageHeader } from '../components/ui/PageHeader.tsx';

interface TermsPageProps {
  user: PublicUser | null;
  onUserUpdated: (user: PublicUser) => void;
  onNavigate: (page: PageId) => void;
  onBack: () => void;
  onToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

const SECTIONS = [
  {
    title: '01. Platform Rules & Eligibility',
    body: 'Members must provide accurate academic or professional details, maintain one identity per account, and respect courteous communication across messaging, reviews, and team collaborations.',
  },
  {
    title: '02. Ownership & Intellectual Property',
    body: 'Idea creators and project sellers confirm they hold lawful ownership of everything they submit. Every transfer or licensing arrangement is documented in writing with explicit rights scope (Academic Personal, Research & Team, Commercial Single-Use, or Full Ownership Transfer).',
  },
  {
    title: '03. Purchases & Project Deliverables',
    body: 'Listed projects include itemized deliverables, technology stack notes, and estimated budgets. Buyers must inspect project specifications and licence permissions before completing checkout.',
  },
  {
    title: '04. Developer & Freelancer Duties',
    body: 'Developers agree to provide honest timelines, keep tracking milestones current, supply clean documentation, and submit reproducible final archives without infringing third-party licences.',
  },
  {
    title: '05. Payments, Platform Fees & Simulated Wallet',
    body: 'Every transaction links to a unique verified reference ID. ProjectHub charges a 5% platform service fee on marketplace orders. In this prototype, UPI/Card checkout runs in test mode and wallets are simulated. Card PINs, CVVs, and banking passwords are never stored.',
  },
  {
    title: '06. Funding Support (Grants & Sponsorships)',
    body: 'Funding Support begins strictly as reviewed educational grants and hardware sponsorships. ProjectHub does not issue loans or interest-bearing credit products without required legal and regulatory approval.',
  },
  {
    title: '07. Privacy & File Protection',
    body: 'Private contact details (email and mobile number) are hidden by default and shared only with explicit user permission or order ownership. Uploaded resumes and final project submissions are gated by authentication and ownership verification.',
  },
  {
    title: '08. Refunds, Cancellation & Disputes',
    body: 'Buyers may file a complaint or refund request via Contact & Support referencing their transaction ID. Verified disputes are reviewed by the administrator team and credited back to the buyer’s simulated wallet where approved.',
  },
  {
    title: '09. Academic Integrity',
    body: 'All ideas, templates, and developer assistance obtained through ProjectHub must follow your college or university’s academic integrity policies. Cite external modules accurately and document your own extensions honestly.',
  },
];

export function TermsPage({ user, onUserUpdated, onNavigate, onBack, onToast }: TermsPageProps) {
  const [submitting, setSubmitting] = useState(false);

  const accept = async () => {
    setSubmitting(true);
    try {
      const res = await apiFetch<{ user: PublicUser }>('/api/auth/accept-terms', { method: 'POST' });
      onUserUpdated(res.user);
      onToast('Terms and Conditions accepted.', 'success');
      onNavigate('dashboard');
    } catch (err: any) {
      onToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="animate-fade-in">
      <PageHeader
        pageId="terms"
        breadcrumbs={[{ label: 'Home', page: 'home' }, { label: 'Terms & Conditions' }]}
        onNavigate={onNavigate}
        onBack={onBack}
      />

      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-10">
          <div className="divide-y divide-slate-200">
            {SECTIONS.map((sec) => (
              <div key={sec.title} className="py-5 first:pt-0 last:pb-0">
                <h2 className="font-heading text-lg font-semibold text-[#0b1b36]">{sec.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-700">{sec.body}</p>
              </div>
            ))}
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-6">
            {user ? (
              user.termsAccepted ? (
                <p className="inline-flex items-center gap-2 text-sm font-medium text-emerald-700">
                  <CheckCircle2 className="h-4 w-4" />
                  You have accepted the current Terms & Conditions.
                </p>
              ) : (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={accept}
                  className="cursor-pointer rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
                >
                  {submitting ? 'Saving...' : 'Accept Terms & Continue'}
                </button>
              )
            ) : (
              <button
                type="button"
                onClick={() => onNavigate('register')}
                className="cursor-pointer rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
              >
                Register & Accept Terms
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('support')}
              className="cursor-pointer text-sm font-medium text-slate-600 hover:text-blue-700"
            >
              Questions about policies? Contact Support
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
