import { useCallback, useEffect, useState } from 'react';
import type { ErpRoute, ToastMessage } from './types/erp';
import { applyFreshStartBaselineOnce, getUserRole, hydrateFromSupabase, routeFromLocation, setUserRole } from './lib/erpStore';
import { FeedbackHost } from './components/FeedbackHost';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { BookingsPage } from './pages/BookingsPage';
import { CustomersPage } from './pages/CustomersPage';
import { ExpensesPage } from './pages/ExpensesPage';
import { MonthlyReportPage } from './pages/MonthlyReportPage';
import { ProfilesPage } from './pages/ProfilesPage';
import { CustomerProfilePage } from './pages/CustomerProfilePage';
import { EmployeePage } from './pages/EmployeePage';
import { EmployeePanelPage } from './pages/EmployeePanelPage';
import { EmployeeControlPage } from './pages/EmployeeControlPage';
import { InvoicePage } from './pages/InvoicePage';
import { BackupPage } from './pages/BackupPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { SettingsPage } from './pages/SettingsPage';
import { CalendarPage } from './pages/CalendarPage';

interface ConfirmState {
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
}

export default function App() {
  const [route, setRoute] = useState<ErpRoute>(() => {
    applyFreshStartBaselineOnce();
    return routeFromLocation();
  });
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [confirmState, setConfirmState] = useState<ConfirmState | null>(null);
  const [syncTick, setSyncTick] = useState(0);

  const onNotify = useCallback(
    (type: ToastMessage['type'], text: string) => {
      const id = `t_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev, { id, type, text }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    []
  );

  const onDismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const navigate = useCallback((nextRoute: ErpRoute) => {
    const role = getUserRole();
    if (nextRoute !== 'index.html' && !role) {
      window.history.pushState({}, '', '/index.html');
      setRoute('index.html');
      return;
    }
    const targetUrl = nextRoute === 'index.html' ? '/' : `/${nextRoute}`;
    if (window.location.pathname !== targetUrl) {
      window.history.pushState({}, '', targetUrl);
    }
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const logout = useCallback(() => {
    setUserRole(null);
    window.history.pushState({}, '', '/index.html');
    setRoute('index.html');
    onNotify('info', 'Logged out of Deepika Studio ERP');
  }, [onNotify]);

  useEffect(() => {
    const onPopState = () => {
      setRoute(routeFromLocation());
    };
    window.addEventListener('popstate', onPopState);
    void hydrateFromSupabase().then((hydrated) => {
      if (hydrated) setSyncTick((t) => t + 1);
    });
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Access control check for protected routes
  useEffect(() => {
    const role = getUserRole();
    if (route !== 'index.html' && !role) {
      setRoute('index.html');
    } else if (role === 'Employee' && route !== 'employee-panel.html' && route !== 'index.html') {
      // Employee login restricts to Employee Panel ERP
      setRoute('employee-panel.html');
    }
  }, [route]);

  const renderPage = () => {
    switch (route) {
      case 'index.html':
        return <LoginPage onNavigate={navigate} onNotify={onNotify} />;
      case 'dashboard.html':
        return <DashboardPage onNavigate={navigate} onLogout={logout} />;
      case 'bookings.html':
        return (
          <BookingsPage
            onNavigate={navigate}
            onLogout={logout}
            onNotify={onNotify}
            onConfirm={setConfirmState}
          />
        );
      case 'customers.html':
        return (
          <CustomersPage
            onNavigate={navigate}
            onLogout={logout}
            onNotify={onNotify}
            onConfirm={setConfirmState}
          />
        );
      case 'expenses.html':
        return (
          <ExpensesPage
            onNavigate={navigate}
            onLogout={logout}
            onNotify={onNotify}
          />
        );
      case 'monthly-report.html':
        return (
          <MonthlyReportPage
            onNavigate={navigate}
            onLogout={logout}
            onNotify={onNotify}
          />
        );
      case 'profiles.html':
        return (
          <ProfilesPage
            onNavigate={navigate}
            onLogout={logout}
            onNotify={onNotify}
            onConfirm={setConfirmState}
          />
        );
      case 'customer-profile.html':
        return (
          <CustomerProfilePage
            onNavigate={navigate}
            onLogout={logout}
            onNotify={onNotify}
          />
        );
      case 'employee.html':
        return (
          <EmployeePage
            onNavigate={navigate}
            onLogout={logout}
            onNotify={onNotify}
          />
        );
      case 'employee-panel.html':
        return (
          <EmployeePanelPage
            onNavigate={navigate}
            onLogout={logout}
            onNotify={onNotify}
          />
        );
      case 'employee-control.html':
        return (
          <EmployeeControlPage
            onNavigate={navigate}
            onLogout={logout}
            onNotify={onNotify}
          />
        );
      case 'invoice.html':
        return (
          <InvoicePage
            onNavigate={navigate}
            onLogout={logout}
            onNotify={onNotify}
          />
        );
      case 'backup.html':
        return (
          <BackupPage
            onNavigate={navigate}
            onLogout={logout}
            onNotify={onNotify}
            onConfirm={setConfirmState}
          />
        );
      case 'notifications.html':
        return <NotificationsPage onNavigate={navigate} onLogout={logout} />;
      case 'settings.html':
        return (
          <SettingsPage
            onNavigate={navigate}
            onLogout={logout}
            onNotify={onNotify}
            onConfirm={setConfirmState}
          />
        );
      case 'calendar.html':
        return (
          <CalendarPage
            onNavigate={navigate}
            onLogout={logout}
            onNotify={onNotify}
          />
        );
      default:
        return <LoginPage onNavigate={navigate} onNotify={onNotify} />;
    }
  };

  return (
    <div key={syncTick}>
      {renderPage()}
      <FeedbackHost
        toasts={toasts}
        onDismissToast={onDismissToast}
        confirmState={confirmState}
        onCloseConfirm={() => setConfirmState(null)}
      />
    </div>
  );
}
