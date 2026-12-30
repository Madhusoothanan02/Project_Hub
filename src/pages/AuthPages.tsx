import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, KeyRound, MailCheck, ShieldCheck } from 'lucide-react';
import { apiFetch } from '../lib/api.ts';
import type { PageId, PublicUser, UserRole } from '../types.ts';
import { PageHeader } from '../components/ui/PageHeader.tsx';

interface AuthSuccessProps {
  onAuthSuccess: (token: string, user: PublicUser, goTo?: PageId) => void;
  onNavigate: (page: PageId) => void;
  onToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

export function LoginPage({ onAuthSuccess, onNavigate, onToast }: AuthSuccessProps) {
  const [mode, setMode] = useState<'login' | 'forgot' | 'admin'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [resetEmail, setResetEmail] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [previewResetCode, setPreviewResetCode] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [adminStatus, setAdminStatus] = useState<{ configured: boolean; source: string } | null>(null);
  const [adminEmail, setAdminEmail] = useState('admin@projecthub.local');
  const [adminPass, setAdminPass] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<{ configured: boolean; source: string }>('/api/auth/admin-status')
      .then(setAdminStatus)
      .catch(() => {});
  }, []);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await apiFetch<{ token: string; user: PublicUser }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      onAuthSuccess(res.token, res.user, 'dashboard');
      onToast(`Welcome back, ${res.user.name}.`, 'success');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async (role: UserRole) => {
    setError(null);
    setLoading(true);
    try {
      const res = await apiFetch<{ token: string; user: PublicUser }>('/api/auth/demo', {
        method: 'POST',
        body: JSON.stringify({ role }),
      });
      onAuthSuccess(res.token, res.user, 'dashboard');
      onToast(`Signed into demo ${role} account (${res.user.name}).`, 'success');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRequestReset = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await apiFetch<{ sent: boolean; previewResetCode?: string }>('/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email: resetEmail }),
      });
      if (res.previewResetCode) {
        setPreviewResetCode(res.previewResetCode);
      }
      onToast('If that email exists, a reset code has been generated.', 'info');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmReset = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await apiFetch('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ email: resetEmail, code: resetCode, newPassword }),
      });
      onToast('Password updated. You can now sign in.', 'success');
      setEmail(resetEmail);
      setMode('login');
      setPreviewResetCode(null);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleAdminSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (adminStatus && !adminStatus.configured) {
        const res = await apiFetch<{ token: string; user: PublicUser }>('/api/auth/admin-setup', {
          method: 'POST',
          body: JSON.stringify({ email: adminEmail, password: adminPass }),
        });
        setAdminStatus({ configured: true, source: 'claimed' });
        onAuthSuccess(res.token, res.user, 'admin');
        onToast('Administrator account claimed and signed in.', 'success');
      } else {
        const res = await apiFetch<{ token: string; user: PublicUser }>('/api/auth/admin-login', {
          method: 'POST',
          body: JSON.stringify({ passcode: adminPass }),
        });
        onAuthSuccess(res.token, res.user, 'admin');
        onToast('Signed into protected Admin Console.', 'success');
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="animate-fade-in">
      <PageHeader
        pageId="login"
        breadcrumbs={[{ label: 'Home', page: 'home' }, { label: 'Sign In' }]}
        onNavigate={onNavigate}
        onBack={() => onNavigate('home')}
      />

      <div className="mx-auto grid max-w-5xl gap-8 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:px-8">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8 lg:col-span-7">
          <div className="mb-6 flex gap-1 rounded-lg bg-slate-100 p-1">
            {[
              { id: 'login', label: 'Member Login' },
              { id: 'forgot', label: 'Forgot Password' },
              { id: 'admin', label: 'Admin Access' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setMode(tab.id as 'login' | 'forgot' | 'admin');
                  setError(null);
                }}
                className={`flex-1 cursor-pointer rounded-md px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                  mode === tab.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {error && (
            <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
              {error}
            </div>
          )}

          {mode === 'login' && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700">Email Address</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@college.edu"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700">Password</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full cursor-pointer rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-60"
              >
                {loading ? 'Signing in...' : 'Sign In'}
              </button>
              <p className="text-center text-sm text-slate-600">
                New to ProjectHub?{' '}
                <button
                  type="button"
                  onClick={() => onNavigate('register')}
                  className="cursor-pointer font-semibold text-blue-700 hover:underline"
                >
                  Create an account
                </button>
              </p>
            </form>
          )}

          {mode === 'forgot' && (
            <div className="space-y-5">
              <form onSubmit={handleRequestReset} className="space-y-3">
                <label className="block text-sm font-medium text-slate-700">Registered Email</label>
                <input
                  type="email"
                  required
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  placeholder="you@college.edu"
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="cursor-pointer rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
                >
                  Send Reset Code
                </button>
              </form>

              {previewResetCode && (
                <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-xs text-blue-900">
                  Preview inbox reset code (simulated email): <strong className="font-mono text-sm">{previewResetCode}</strong>
                </div>
              )}

              <form onSubmit={handleConfirmReset} className="space-y-3 border-t border-slate-200 pt-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-700">6-digit code</label>
                    <input
                      type="text"
                      required
                      value={resetCode}
                      onChange={(e) => setResetCode(e.target.value)}
                      placeholder="123456"
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">New password</label>
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Min 8 characters"
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="cursor-pointer rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
                >
                  Update Password
                </button>
              </form>
            </div>
          )}

          {mode === 'admin' && (
            <form onSubmit={handleAdminSubmit} className="space-y-4">
              <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-slate-800" />
                <div className="text-xs leading-relaxed text-slate-700">
                  {adminStatus && !adminStatus.configured ? (
                    <>
                      <strong className="block text-slate-900">First-run Administrator Setup</strong>
                      No administrator passcode is set yet. Choose a password (8+ chars) to claim the protected Admin role once. Set <code>ADMIN_PASSCODE</code> in environment secrets before sharing publicly.
                    </>
                  ) : (
                    <>
                      <strong className="block text-slate-900">Protected Administrator Sign In</strong>
                      Separate access verified on the server for moderation, grant review, offers, and refunds.
                    </>
                  )}
                </div>
              </div>

              {adminStatus && !adminStatus.configured && (
                <div>
                  <label className="block text-sm font-medium text-slate-700">Admin Email</label>
                  <input
                    type="email"
                    required
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                  />
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-slate-700">
                  {adminStatus && !adminStatus.configured ? 'Create Admin Password' : 'Administrator Passcode'}
                </label>
                <input
                  type="password"
                  required
                  minLength={adminStatus && !adminStatus.configured ? 8 : 1}
                  value={adminPass}
                  onChange={(e) => setAdminPass(e.target.value)}
                  placeholder="Enter secure passcode"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
              >
                <KeyRound className="h-4 w-4" />
                {adminStatus && !adminStatus.configured ? 'Claim Admin Access' : 'Sign In as Administrator'}
              </button>
            </form>
          )}
        </div>

        {/* Demo Quick Switcher */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5">
          <h2 className="font-heading text-lg font-semibold text-slate-900">
            Explore with a demo account
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            Instant simulated sign-in to preview realistic student, creator, developer, and buyer workflows.
          </p>

          <div className="mt-5 space-y-3">
            {[
              { role: 'student' as UserRole, name: 'Aarav Nair', desc: 'Student & Buyer · Active IoT order, team invite, grant proposal' },
              { role: 'creator' as UserRole, name: 'Meera Krishnan', desc: 'Idea Creator · Pending ₹8,800 licensing offer & approved grant' },
              { role: 'developer' as UserRole, name: 'Rohan Deshmukh', desc: 'Developer · Active ML delivery, ₹46,200 simulated wallet' },
              { role: 'buyer' as UserRole, name: 'Priya Menon', desc: 'Project Buyer · Posted jobs & incubation prototype orders' },
            ].map((demo) => (
              <button
                key={demo.role}
                type="button"
                disabled={loading}
                onClick={() => handleDemoLogin(demo.role)}
                className="flex w-full cursor-pointer items-start justify-between rounded-xl border border-slate-200 p-3.5 text-left transition-colors hover:border-blue-300 hover:bg-blue-50/50"
              >
                <div>
                  <p className="font-heading text-sm font-semibold text-slate-900">{demo.name}</p>
                  <p className="mt-0.5 text-xs text-slate-600">{demo.desc}</p>
                </div>
                <span className="shrink-0 pl-2 text-xs font-semibold capitalize text-blue-700">
                  Use
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function RegisterPage({ onAuthSuccess, onNavigate, onToast }: AuthSuccessProps) {
  const [form, setForm] = useState({
    name: '',
    email: '',
    mobile: '',
    college: '',
    department: '',
    password: '',
  });
  const [roles, setRoles] = useState<UserRole[]>(['student']);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Verification step
  const [pendingSession, setPendingSession] = useState<{
    token: string;
    user: PublicUser;
    previewCode: string;
  } | null>(null);
  const [verifyCode, setVerifyCode] = useState('');

  const toggleRole = (role: UserRole) => {
    setRoles((prev) =>
      prev.includes(role)
        ? prev.length > 1
          ? prev.filter((r) => r !== role)
          : prev
        : [...prev, role],
    );
  };

  const handleRegister = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!termsAccepted) {
      setError('Please accept the Terms and Conditions and academic integrity pledge.');
      return;
    }
    setLoading(true);
    try {
      const res = await apiFetch<{ token: string; user: PublicUser; previewVerificationCode: string }>(
        '/api/auth/register',
        {
          method: 'POST',
          body: JSON.stringify({ ...form, roles, termsAccepted }),
        },
      );
      setPendingSession({
        token: res.token,
        user: res.user,
        previewCode: res.previewVerificationCode,
      });
      setVerifyCode(res.previewVerificationCode);
      onAuthSuccess(res.token, res.user); // Keep token in memory for verify-email step
      onToast('Account created. Please complete email verification below.', 'info');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (e: FormEvent) => {
    e.preventDefault();
    if (!pendingSession) return;
    setError(null);
    setLoading(true);
    try {
      const res = await apiFetch<{ user: PublicUser }>('/api/auth/verify-email', {
        method: 'POST',
        body: JSON.stringify({ code: verifyCode }),
      });
      onAuthSuccess(pendingSession.token, res.user, 'dashboard');
      onToast('Email verified! Welcome to ProjectHub.', 'success');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="animate-fade-in">
      <PageHeader
        pageId="register"
        breadcrumbs={[{ label: 'Home', page: 'home' }, { label: 'Register' }]}
        onNavigate={onNavigate}
        onBack={() => onNavigate('home')}
      />

      <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
          {error && (
            <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
              {error}
            </div>
          )}

          {pendingSession ? (
            <form onSubmit={handleVerify} className="space-y-5">
              <div className="flex items-start gap-3">
                <MailCheck className="mt-0.5 h-6 w-6 text-emerald-600" />
                <div>
                  <h2 className="font-heading text-xl font-bold text-slate-900">Verify your email</h2>
                  <p className="mt-1 text-sm text-slate-600">
                    Enter the 6-digit verification code sent to <strong>{pendingSession.user.email}</strong>.
                  </p>
                </div>
              </div>

              <div className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-xs text-blue-900">
                Preview verification inbox code (no external SMTP in demo):{' '}
                <strong className="font-mono text-sm">{pendingSession.previewCode}</strong>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700">Verification Code</label>
                <input
                  type="text"
                  required
                  value={verifyCode}
                  onChange={(e) => setVerifyCode(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 font-mono text-base tracking-widest"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                <CheckCircle2 className="h-4 w-4" />
                Verify & Go to Dashboard
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-slate-700">Full Name</label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g., Arjun Kulkarni"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700">Mobile Number</label>
                  <input
                    required
                    value={form.mobile}
                    onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                    placeholder="+91 98xxx xxxxx"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700">Email Address</label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="name@college.edu"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-slate-700">College / Organization</label>
                  <input
                    required
                    value={form.college}
                    onChange={(e) => setForm({ ...form, college: e.target.value })}
                    placeholder="e.g., NIT Trichy"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700">Department</label>
                  <input
                    required
                    value={form.department}
                    onChange={(e) => setForm({ ...form, department: e.target.value })}
                    placeholder="e.g., Computer Science"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700">Password</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="At least 8 characters"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <p className="text-sm font-medium text-slate-700">
                  Select your role(s) <span className="text-xs font-normal text-slate-500">(you may pick several)</span>
                </p>
                <div className="mt-2 grid grid-cols-2 gap-2.5">
                  {[
                    { id: 'student' as UserRole, label: 'Student' },
                    { id: 'creator' as UserRole, label: 'Idea Creator' },
                    { id: 'developer' as UserRole, label: 'Developer / Worker' },
                    { id: 'buyer' as UserRole, label: 'Project Buyer' },
                  ].map((r) => {
                    const active = roles.includes(r.id);
                    return (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => toggleRole(r.id)}
                        className={`cursor-pointer rounded-lg border px-3 py-2.5 text-left text-sm font-medium transition-colors ${
                          active
                            ? 'border-blue-600 bg-blue-50 text-blue-800'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {r.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-slate-600">
                <input
                  type="checkbox"
                  checked={termsAccepted}
                  onChange={(e) => setTermsAccepted(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600"
                />
                <span>
                  I accept the{' '}
                  <button
                    type="button"
                    onClick={() => onNavigate('terms')}
                    className="cursor-pointer font-semibold text-blue-700 underline"
                  >
                    Terms and Conditions
                  </button>
                  , privacy rules, and college academic integrity policy.
                </span>
              </label>

              <button
                type="submit"
                disabled={loading}
                className="w-full cursor-pointer rounded-lg bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-60"
              >
                {loading ? 'Creating account...' : 'Create Account & Verify Email'}
              </button>

              <p className="text-center text-sm text-slate-600">
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => onNavigate('login')}
                  className="cursor-pointer font-semibold text-blue-700 hover:underline"
                >
                  Sign in
                </button>
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
