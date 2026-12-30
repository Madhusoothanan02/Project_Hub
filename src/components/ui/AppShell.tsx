import { useState, type ReactNode } from 'react';
import {
  Bell,
  Briefcase,
  CheckCircle2,
  Compass,
  FolderKanban,
  HelpCircle,
  LayoutDashboard,
  Lightbulb,
  LogOut,
  Menu,
  ShieldCheck,
  ShoppingBag,
  Star,
  Upload,
  User,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { PAGE_THEMES } from '../../config/pages.ts';
import type { PageId, PublicUser } from '../../types.ts';
import { BrandMark } from './BrandMark.tsx';

interface AppShellProps {
  currentPage: PageId;
  user: PublicUser | null;
  unreadCount: number;
  toast: { message: string; type: 'success' | 'error' | 'info' } | null;
  guestGateNotice: string | null;
  onDismissGate: () => void;
  onDismissToast: () => void;
  onNavigate: (page: PageId) => void;
  onLogout: () => void;
  children: ReactNode;
}

const WORKSPACE_LINKS: Array<{ page: PageId; label: string; icon: typeof LayoutDashboard }> = [
  { page: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { page: 'buy-ideas', label: 'Buy Projects', icon: ShoppingBag },
  { page: 'sell-ideas', label: 'Sell Ideas', icon: Lightbulb },
  { page: 'get-ideas', label: 'Idea Bank', icon: Compass },
  { page: 'developers', label: 'Developers', icon: Users },
  { page: 'teams', label: 'Teams', icon: Users },
  { page: 'jobs', label: 'Jobs', icon: Briefcase },
  { page: 'funding', label: 'Funding', icon: ShieldCheck },
  { page: 'tracking', label: 'Tracking', icon: FolderKanban },
  { page: 'submission', label: 'Submit Files', icon: Upload },
  { page: 'wallet', label: 'Wallet', icon: Wallet },
  { page: 'reviews', label: 'Reviews', icon: Star },
  { page: 'messages', label: 'Inbox', icon: Bell },
  { page: 'profile', label: 'Profile', icon: User },
  { page: 'support', label: 'Support', icon: HelpCircle },
];

export function AppShell({
  currentPage,
  user,
  unreadCount,
  toast,
  guestGateNotice,
  onDismissGate,
  onDismissToast,
  onNavigate,
  onLogout,
  children,
}: AppShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isAuthMinimal = currentPage === 'home' || currentPage === 'login' || currentPage === 'register';
  const showWorkspaceBar = !isAuthMinimal;

  const navGo = (page: PageId) => {
    setMobileMenuOpen(false);
    onNavigate(page);
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      {/* Strictly 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-40 border-b border-slate-200/90 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Brand mark */}
          <BrandMark onClick={() => navGo('home')} />

          {/* Zone 2: 5 concise single-line nav links */}
          <nav className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex">
            <button
              type="button"
              onClick={() => navGo('buy-ideas')}
              className={`cursor-pointer whitespace-nowrap shrink-0 border-b-2 py-1 transition-colors ${
                currentPage === 'buy-ideas' || currentPage === 'project-detail'
                  ? 'border-blue-600 text-blue-700'
                  : 'border-transparent hover:border-slate-300 hover:text-slate-900'
              }`}
            >
              Marketplace
            </button>
            <button
              type="button"
              onClick={() => navGo('get-ideas')}
              className={`cursor-pointer whitespace-nowrap shrink-0 border-b-2 py-1 transition-colors ${
                currentPage === 'get-ideas' || currentPage === 'sell-ideas'
                  ? 'border-blue-600 text-blue-700'
                  : 'border-transparent hover:border-slate-300 hover:text-slate-900'
              }`}
            >
              Ideas
            </button>
            <button
              type="button"
              onClick={() => navGo('developers')}
              className={`cursor-pointer whitespace-nowrap shrink-0 border-b-2 py-1 transition-colors ${
                currentPage === 'developers' || currentPage === 'developer-profile' || currentPage === 'teams' || currentPage === 'jobs'
                  ? 'border-blue-600 text-blue-700'
                  : 'border-transparent hover:border-slate-300 hover:text-slate-900'
              }`}
            >
              Talent
            </button>
            <button
              type="button"
              onClick={() => navGo('funding')}
              className={`cursor-pointer whitespace-nowrap shrink-0 border-b-2 py-1 transition-colors ${
                currentPage === 'funding'
                  ? 'border-blue-600 text-blue-700'
                  : 'border-transparent hover:border-slate-300 hover:text-slate-900'
              }`}
            >
              Funding
            </button>
            <button
              type="button"
              onClick={() => navGo('support')}
              className={`cursor-pointer whitespace-nowrap shrink-0 border-b-2 py-1 transition-colors ${
                currentPage === 'support' || currentPage === 'terms'
                  ? 'border-blue-600 text-blue-700'
                  : 'border-transparent hover:border-slate-300 hover:text-slate-900'
              }`}
            >
              Support
            </button>
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex shrink-0 items-center gap-3">
            {user ? (
              <button
                type="button"
                onClick={() => navGo(user.roles.includes('admin') ? 'admin' : 'dashboard')}
                className="cursor-pointer rounded-lg bg-[#0B1B36] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-700 whitespace-nowrap shrink-0"
              >
                {user.roles.includes('admin') ? 'Admin Console' : 'Dashboard'}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => navGo('login')}
                className="cursor-pointer rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-700 whitespace-nowrap shrink-0"
              >
                Sign In
              </button>
            )}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle menu"
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-slate-200 text-slate-700 md:hidden"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Workspace sub-navigation ribbon below header on workspace pages */}
        {showWorkspaceBar && (
          <div className="border-t border-slate-100 bg-slate-50/90">
            <div className="mx-auto flex max-w-7xl items-center gap-1 overflow-x-auto px-4 py-2 sm:px-6 lg:px-8">
              {WORKSPACE_LINKS.map((item) => {
                const active = currentPage === item.page;
                const theme = PAGE_THEMES[item.page];
                return (
                  <button
                    key={item.page}
                    type="button"
                    onClick={() => navGo(item.page)}
                    className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                      active
                        ? `${theme.accentBg} ${theme.accentText} font-semibold`
                        : 'text-slate-600 hover:bg-white hover:text-slate-900'
                    }`}
                  >
                    <item.icon className="h-3.5 w-3.5" />
                    {item.label}
                    {item.page === 'messages' && unreadCount > 0 && (
                      <span className="ml-0.5 tabular-nums text-[11px] font-bold text-blue-600">
                        ({unreadCount})
                      </span>
                    )}
                  </button>
                );
              })}
              {user?.roles.includes('admin') && (
                <button
                  type="button"
                  onClick={() => navGo('admin')}
                  className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                    currentPage === 'admin'
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-800 hover:bg-slate-200'
                  }`}
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Admin
                </button>
              )}
              {user && (
                <button
                  type="button"
                  onClick={onLogout}
                  className="ml-auto inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium text-slate-500 transition-colors hover:bg-white hover:text-rose-600 whitespace-nowrap"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Log out
                </button>
              )}
            </div>
          </div>
        )}

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden">
            <div className="grid grid-cols-2 gap-2">
              {WORKSPACE_LINKS.map((item) => (
                <button
                  key={item.page}
                  type="button"
                  onClick={() => navGo(item.page)}
                  className={`flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg px-3 text-left text-sm font-medium ${
                    currentPage === item.page
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <item.icon className="h-4 w-4 shrink-0" />
                  {item.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => navGo('terms')}
                className="flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg px-3 text-left text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                Terms
              </button>
              {user ? (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onLogout();
                  }}
                  className="flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg px-3 text-left text-sm font-medium text-rose-600 hover:bg-rose-50"
                >
                  <LogOut className="h-4 w-4" />
                  Sign Out
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => navGo('register')}
                  className="flex min-h-[44px] cursor-pointer items-center justify-center rounded-lg bg-blue-600 px-3 text-sm font-semibold text-white"
                >
                  Register
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Guest access prompt */}
      {guestGateNotice && (
        <div className="border-b border-amber-200 bg-amber-50">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm text-amber-950 sm:px-6 lg:px-8">
            <span className="font-medium">{guestGateNotice}</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onDismissGate();
                  onNavigate('login');
                }}
                className="cursor-pointer rounded-md bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 whitespace-nowrap"
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => {
                  onDismissGate();
                  onNavigate('register');
                }}
                className="cursor-pointer rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap"
              >
                Register
              </button>
              <button
                type="button"
                onClick={onDismissGate}
                aria-label="Dismiss message"
                className="cursor-pointer p-1 text-amber-800 hover:text-amber-950"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* Toast Feedback */}
      {toast && (
        <div
          role="status"
          className={`fixed right-5 bottom-5 z-50 flex max-w-sm items-start gap-3 rounded-xl px-4 py-3 text-sm shadow-lg ${
            toast.type === 'error'
              ? 'bg-rose-700 text-white'
              : toast.type === 'info'
              ? 'bg-slate-900 text-white'
              : 'bg-emerald-700 text-white'
          }`}
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span className="leading-snug">{toast.message}</span>
          <button
            type="button"
            onClick={onDismissToast}
            aria-label="Close notification"
            className="ml-1 cursor-pointer opacity-80 hover:opacity-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Clean Footer */}
      <footer className="mt-16 border-t border-slate-200 bg-[#07142b] text-slate-300">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
            <div>
              <BrandMark inverted onClick={() => navGo('home')} />
              <p className="mt-4 text-sm leading-relaxed text-slate-300">
                Your Ideas. Our Support. Your Future. Bringing students, idea creators, developers, teams, and buyers together from concept to verified delivery.
              </p>
              <p className="mt-4 text-xs text-slate-400">
                Demo platform notice: Payments, wallet balances, and listed metrics are simulated for evaluation.
              </p>
            </div>

            <div>
              <h3 className="font-heading text-sm font-semibold text-white">Marketplace</h3>
              <ul className="mt-3 space-y-2 text-sm">
                <li><button type="button" onClick={() => navGo('buy-ideas')} className="cursor-pointer hover:text-white">Buy Ideas & Projects</button></li>
                <li><button type="button" onClick={() => navGo('sell-ideas')} className="cursor-pointer hover:text-white">Sell Your Idea</button></li>
                <li><button type="button" onClick={() => navGo('get-ideas')} className="cursor-pointer hover:text-white">Get Project Ideas</button></li>
                <li><button type="button" onClick={() => navGo('reviews')} className="cursor-pointer hover:text-white">Ratings & Reviews</button></li>
              </ul>
            </div>

            <div>
              <h3 className="font-heading text-sm font-semibold text-white">People & Funding</h3>
              <ul className="mt-3 space-y-2 text-sm">
                <li><button type="button" onClick={() => navGo('developers')} className="cursor-pointer hover:text-white">Find Developers</button></li>
                <li><button type="button" onClick={() => navGo('teams')} className="cursor-pointer hover:text-white">Find Team Members</button></li>
                <li><button type="button" onClick={() => navGo('jobs')} className="cursor-pointer hover:text-white">Job Opportunities</button></li>
                <li><button type="button" onClick={() => navGo('funding')} className="cursor-pointer hover:text-white">Grant Funding Support</button></li>
              </ul>
            </div>

            <div>
              <h3 className="font-heading text-sm font-semibold text-white">Account & Policies</h3>
              <ul className="mt-3 space-y-2 text-sm">
                <li><button type="button" onClick={() => navGo('tracking')} className="cursor-pointer hover:text-white">Project Tracking</button></li>
                <li><button type="button" onClick={() => navGo('wallet')} className="cursor-pointer hover:text-white">Simulated Wallet</button></li>
                <li><button type="button" onClick={() => navGo('terms')} className="cursor-pointer hover:text-white">Terms & Conditions</button></li>
                <li><button type="button" onClick={() => navGo('support')} className="cursor-pointer hover:text-white">Contact, Help & Disputes</button></li>
                <li><button type="button" onClick={() => navGo('admin')} className="cursor-pointer hover:text-white">Admin Console</button></li>
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-white/10 pt-6 text-xs text-slate-400 sm:flex-row sm:items-center">
            <p>© {new Date().getFullYear()} ProjectHub. All rights reserved.</p>
            <p>All project engagements must follow college academic integrity and written licensing rules.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
