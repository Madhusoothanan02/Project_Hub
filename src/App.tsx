/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { PAGE_THEMES } from './config/pages.ts';
import { apiFetch, setAuthToken } from './lib/api.ts';
import type { CheckoutDraft, PageId, PublicUser, ThankYouContext } from './types.ts';
import { AppShell } from './components/ui/AppShell.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { LoginPage, RegisterPage } from './pages/AuthPages.tsx';
import { TermsPage } from './pages/TermsPage.tsx';
import { DashboardPage } from './pages/DashboardPage.tsx';
import { BuyIdeasPage, GetIdeasPage, ProjectDetailPage, SellIdeasPage } from './pages/IdeasPages.tsx';
import { DeveloperProfilePage, DevelopersPage, TeamsPage } from './pages/TalentPages.tsx';
import { FundingPage, JobApplicationPage, JobsPage } from './pages/WorkPages.tsx';
import { PaymentPage, ReviewsPage, SubmissionPage, TrackingPage, WalletPage } from './pages/MoneyDeliveryPages.tsx';
import { MessagesPage, ProfilePage, SupportPage, ThankYouPage } from './pages/AccountSupportPages.tsx';
import { AdminPage } from './pages/AdminPage.tsx';

const GUEST_MESSAGE = 'Please login or register to access this feature.';

export default function App() {
  const [currentPage, setCurrentPage] = useState<PageId>('home');
  const [user, setUser] = useState<PublicUser | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [selectedProjectId, setSelectedProjectId] = useState('prj-medscan');
  const [selectedDeveloperId, setSelectedDeveloperId] = useState('dev-rohan');
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [globalSearch, setGlobalSearch] = useState('');
  const [checkoutDraft, setCheckoutDraft] = useState<CheckoutDraft | null>(null);
  const [thankYouContext, setThankYouContext] = useState<ThankYouContext | null>(null);
  const [guestGateNotice, setGuestGateNotice] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);
  const toastTimer = useRef<number | null>(null);

  const showToast = useCallback((message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ message, type });
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 4000);
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const res = await apiFetch<{ user: PublicUser }>('/api/auth/me');
      setUser(res.user);
      const msgs = await apiFetch<{ notifications: Array<{ read: boolean }> }>('/api/messages');
      setUnreadCount(msgs.notifications.filter((n) => !n.read).length);
    } catch {
      // ignore if signed out
    }
  }, []);

  const navigate = useCallback(
    (page: PageId) => {
      const meta = PAGE_THEMES[page];
      if (meta?.requiresAdmin && (!user || !user.roles.includes('admin'))) {
        setGuestGateNotice('Administrator sign-in is required to open the Admin Console.');
        setCurrentPage('login');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      if (meta?.requiresAuth && !user) {
        setGuestGateNotice(GUEST_MESSAGE);
        setCurrentPage('login');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      setGuestGateNotice(null);
      setCurrentPage(page);
      window.history.pushState({ page }, '', `#${page}`);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      if (user && page !== 'project-detail') {
        apiFetch('/api/activity/track', {
          method: 'POST',
          body: JSON.stringify({
            action: `Opened ${meta?.title || page}`,
            category: page === 'wallet' || page === 'payment' ? 'Payment' : page === 'tracking' ? 'Tracking' : page === 'funding' ? 'Funding' : page === 'support' ? 'Support' : page === 'admin' ? 'Admin' : 'Project',
            page,
            details: `Navigated to ${meta?.title || page}.`,
          }),
        }).catch(() => {});
      }
    },
    [user],
  );

  useEffect(() => {
    const onPop = (e: PopStateEvent) => {
      const next = e.state?.page as PageId | undefined;
      if (next && PAGE_THEMES[next]) {
        setCurrentPage(next);
      }
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const handleAuthSuccess = useCallback(
    (token: string, nextUser: PublicUser, goTo?: PageId) => {
      setAuthToken(token);
      setUser(nextUser);
      setGuestGateNotice(null);
      apiFetch<{ notifications: Array<{ read: boolean }> }>('/api/messages')
        .then((res) => setUnreadCount(res.notifications.filter((n) => !n.read).length))
        .catch(() => setUnreadCount(0));
      if (goTo) {
        setCurrentPage(goTo);
        window.history.pushState({ page: goTo }, '', `#${goTo}`);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    [],
  );

  const handleLogout = useCallback(async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // clear locally anyway
    }
    setAuthToken(null);
    setUser(null);
    setUnreadCount(0);
    setCheckoutDraft(null);
    setCurrentPage('home');
    window.history.pushState({ page: 'home' }, '', '#home');
    showToast('You have signed out.', 'info');
  }, [showToast]);

  const handleStartCheckout = useCallback(
    (draft: CheckoutDraft) => {
      if (!user) {
        setGuestGateNotice(GUEST_MESSAGE);
        setCurrentPage('login');
        return;
      }
      setCheckoutDraft(draft);
      navigate('payment');
    },
    [user, navigate],
  );

  const handleThankYou = useCallback((ctx: ThankYouContext) => {
    setThankYouContext(ctx);
    setCurrentPage('thank-you');
    window.history.pushState({ page: 'thank-you' }, '', '#thank-you');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const renderPage = () => {
    switch (currentPage) {
      case 'home':
        return (
          <HomePage
            onNavigate={navigate}
            onSelectProject={(id) => {
              setSelectedProjectId(id);
              navigate('project-detail');
            }}
          />
        );
      case 'login':
        return (
          <LoginPage
            onAuthSuccess={handleAuthSuccess}
            onNavigate={navigate}
            onToast={showToast}
          />
        );
      case 'register':
        return (
          <RegisterPage
            onAuthSuccess={handleAuthSuccess}
            onNavigate={navigate}
            onToast={showToast}
          />
        );
      case 'terms':
        return (
          <TermsPage
            user={user}
            onUserUpdated={setUser}
            onNavigate={navigate}
            onBack={() => navigate(user ? 'dashboard' : 'home')}
            onToast={showToast}
          />
        );
      case 'dashboard':
        return user ? (
          <DashboardPage
            user={user}
            onNavigate={navigate}
            onSelectProject={(id) => {
              setSelectedProjectId(id);
              navigate('project-detail');
            }}
            onGlobalSearch={setGlobalSearch}
          />
        ) : null;
      case 'buy-ideas':
        return (
          <BuyIdeasPage
            initialSearch={globalSearch}
            onNavigate={navigate}
            onSelectProject={(id) => {
              setSelectedProjectId(id);
              navigate('project-detail');
            }}
          />
        );
      case 'project-detail':
        return (
          <ProjectDetailPage
            projectId={selectedProjectId}
            user={user}
            onNavigate={navigate}
            onStartCheckout={handleStartCheckout}
            onToast={showToast}
          />
        );
      case 'sell-ideas':
        return (
          <SellIdeasPage
            onNavigate={navigate}
            onSelectProject={(id) => {
              setSelectedProjectId(id);
              navigate('project-detail');
            }}
            onToast={showToast}
            onThankYou={handleThankYou}
            onUserRefresh={refreshUser}
          />
        );
      case 'get-ideas':
        return (
          <GetIdeasPage
            user={user}
            onNavigate={navigate}
            onStartCheckout={handleStartCheckout}
          />
        );
      case 'developers':
        return (
          <DevelopersPage
            onNavigate={navigate}
            onSelectDeveloper={(id) => {
              setSelectedDeveloperId(id);
              navigate('developer-profile');
            }}
          />
        );
      case 'developer-profile':
        return (
          <DeveloperProfilePage
            developerId={selectedDeveloperId}
            onNavigate={navigate}
            onStartCheckout={handleStartCheckout}
            onToast={showToast}
          />
        );
      case 'teams':
        return (
          <TeamsPage
            user={user}
            onNavigate={navigate}
            onToast={showToast}
            onRequireAuth={() => {
              setGuestGateNotice(GUEST_MESSAGE);
              setCurrentPage('login');
            }}
          />
        );
      case 'jobs':
        return (
          <JobsPage
            user={user}
            onNavigate={navigate}
            onApplyJob={(jobId) => {
              if (!user) {
                setGuestGateNotice(GUEST_MESSAGE);
                setCurrentPage('login');
                return;
              }
              setSelectedJobId(jobId);
              navigate('job-application');
            }}
            onToast={showToast}
            onRequireAuth={() => {
              setGuestGateNotice(GUEST_MESSAGE);
              setCurrentPage('login');
            }}
          />
        );
      case 'job-application':
        return (
          <JobApplicationPage
            selectedJobId={selectedJobId}
            onNavigate={navigate}
            onToast={showToast}
          />
        );
      case 'funding':
        return (
          <FundingPage
            onNavigate={navigate}
            onToast={showToast}
            onThankYou={handleThankYou}
          />
        );
      case 'payment':
        return user ? (
          <PaymentPage
            user={user}
            draft={checkoutDraft}
            onNavigate={navigate}
            onThankYou={handleThankYou}
            onUserRefresh={refreshUser}
            onToast={showToast}
          />
        ) : null;
      case 'wallet':
        return (
          <WalletPage
            onNavigate={navigate}
            onUserRefresh={refreshUser}
            onToast={showToast}
          />
        );
      case 'tracking':
        return <TrackingPage onNavigate={navigate} onToast={showToast} />;
      case 'reviews':
        return (
          <ReviewsPage
            user={user}
            onNavigate={navigate}
            onToast={showToast}
            onRequireAuth={() => {
              setGuestGateNotice(GUEST_MESSAGE);
              setCurrentPage('login');
            }}
          />
        );
      case 'submission':
        return (
          <SubmissionPage
            onNavigate={navigate}
            onToast={showToast}
            onThankYou={handleThankYou}
          />
        );
      case 'profile':
        return user ? (
          <ProfilePage
            user={user}
            onUserUpdated={setUser}
            onNavigate={navigate}
            onToast={showToast}
          />
        ) : null;
      case 'admin':
        return <AdminPage onNavigate={navigate} onToast={showToast} />;
      case 'messages':
        return (
          <MessagesPage
            onNavigate={navigate}
            onRefreshCount={setUnreadCount}
            onToast={showToast}
          />
        );
      case 'support':
        return <SupportPage user={user} onNavigate={navigate} onToast={showToast} />;
      case 'thank-you':
        return <ThankYouPage context={thankYouContext} onNavigate={navigate} />;
      default:
        return (
          <HomePage
            onNavigate={navigate}
            onSelectProject={(id) => {
              setSelectedProjectId(id);
              navigate('project-detail');
            }}
          />
        );
    }
  };

  return (
    <AppShell
      currentPage={currentPage}
      user={user}
      unreadCount={unreadCount}
      toast={toast}
      guestGateNotice={guestGateNotice}
      onDismissGate={() => setGuestGateNotice(null)}
      onDismissToast={() => setToast(null)}
      onNavigate={navigate}
      onLogout={handleLogout}
    >
      {renderPage()}
    </AppShell>
  );
}
