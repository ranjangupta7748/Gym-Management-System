import React, { useEffect, useState } from 'react';
import {
  Apple,
  BarChart3,
  CalendarCheck2,
  CreditCard,
  Dumbbell,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Plus,
  Search,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { api, setAuthToken } from './api';
import { AttendanceView } from './components/AttendanceView';
import { DashboardView } from './components/DashboardView';
import { DietsView } from './components/DietsView';
import { LandingView } from './components/LandingView';
import { LoginView } from './components/LoginView';
import { MembersView } from './components/MembersView';
import { PaymentsView } from './components/PaymentsView';
import { PlansView } from './components/PlansView';
import { ReportsView } from './components/ReportsView';
import { TrainersView } from './components/TrainersView';
import { WorkoutsView } from './components/WorkoutsView';
import type { AdminUser, GlobalSearchResults, NavSection } from './types';

const NAV_ITEMS: { id: NavSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'members', label: 'Members', icon: Users },
  { id: 'trainers', label: 'Trainers', icon: Dumbbell },
  { id: 'plans', label: 'Memberships', icon: CreditCard },
  { id: 'payments', label: 'Payments', icon: CreditCard },
  { id: 'attendance', label: 'Attendance', icon: CalendarCheck2 },
  { id: 'workouts', label: 'Workouts & BMI', icon: Dumbbell },
  { id: 'diets', label: 'Diet Planner', icon: Apple },
  { id: 'reports', label: 'Reports & DBMS', icon: BarChart3 },
];

const SECTION_META: Record<NavSection, { title: string; ctaLabel: string | null }> = {
  dashboard: { title: 'Dashboard', ctaLabel: 'Register Member' },
  members: { title: 'Member Management', ctaLabel: 'Register Member' },
  trainers: { title: 'Trainer Management', ctaLabel: 'Add Trainer' },
  plans: { title: 'Membership Plans & Renewal', ctaLabel: null },
  payments: { title: 'Payment Management', ctaLabel: 'Record Payment' },
  attendance: { title: 'Attendance Management', ctaLabel: null },
  workouts: { title: 'Workout Planner & BMI', ctaLabel: null },
  diets: { title: 'Daily Diet Planner', ctaLabel: null },
  reports: { title: 'Reports & DBMS Explorer', ctaLabel: null },
};

export default function App() {
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [showLogin, setShowLogin] = useState(false);
  const [section, setSection] = useState<NavSection>('dashboard');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [isDark, setIsDark] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  const [globalQuery, setGlobalQuery] = useState('');
  const [globalResults, setGlobalResults] = useState<GlobalSearchResults | null>(null);

  const [memberModalSignal, setMemberModalSignal] = useState(0);
  const [trainerModalSignal, setTrainerModalSignal] = useState(0);
  const [paymentModalSignal, setPaymentModalSignal] = useState(0);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) root.classList.add('dark');
    else root.classList.remove('dark');
  }, [isDark]);

  useEffect(() => {
    if (!admin || !globalQuery.trim()) {
      setGlobalResults(null);
      return;
    }
    const timer = setTimeout(() => {
      api.searchGlobal(globalQuery).then(setGlobalResults).catch(() => {});
    }, 180);
    return () => clearTimeout(timer);
  }, [globalQuery, admin]);

  const triggerRefresh = () => setRefreshKey((k) => k + 1);

  const handleLogout = () => {
    setAuthToken(null);
    setAdmin(null);
    setShowLogin(false);
    setSection('dashboard');
  };

  const handleTopbarAction = () => {
    if (section === 'dashboard') {
      setSection('members');
      setTimeout(() => setMemberModalSignal((s) => s + 1), 0);
    } else if (section === 'members') {
      setMemberModalSignal((s) => s + 1);
    } else if (section === 'trainers') {
      setTrainerModalSignal((s) => s + 1);
    } else if (section === 'payments') {
      setPaymentModalSignal((s) => s + 1);
    }
  };

  if (!admin && !showLogin) {
    return <LandingView onOpenLogin={() => setShowLogin(true)} />;
  }

  if (!admin && showLogin) {
    return (
      <LoginView
        onSuccess={(user) => {
          setAdmin(user);
          setShowLogin(false);
        }}
        onBackToSite={() => setShowLogin(false)}
      />
    );
  }

  const meta = SECTION_META[section];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0B0D12] text-slate-900 dark:text-[#F8FAFC] flex transition-colors">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col bg-white dark:bg-[#141821] border-r border-slate-200 dark:border-[#232B3B] shrink-0 no-print">
        <div className="h-16 px-6 flex items-center justify-between border-b border-slate-200 dark:border-[#232B3B]">
          <span className="font-display text-xl font-bold tracking-[0.06em]">
            <span className="text-orange-500">FIT</span>ZONE
          </span>
          <button
            onClick={() => {
              setAdmin(null);
              setShowLogin(false);
            }}
            title="View Public Website"
            className="text-slate-400 hover:text-orange-500 cursor-pointer"
          >
            <ExternalLink className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setSection(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-orange-500 to-red-500 text-white font-semibold'
                    : 'text-slate-600 dark:text-[#94A3B8] hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#1C222E]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 dark:border-[#232B3B] flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-sm font-semibold truncate">{admin?.full_name}</div>
            <div className="text-xs text-slate-500 dark:text-[#94A3B8] truncate">{admin?.role}</div>
          </div>
          <button
            onClick={handleLogout}
            title="Logout"
            className="p-2 rounded-lg border border-slate-200 dark:border-[#232B3B] text-slate-500 hover:text-red-500 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div className="fixed inset-0 bg-black/70" onClick={() => setMobileNavOpen(false)} />
          <aside className="relative z-10 w-64 bg-white dark:bg-[#141821] border-r border-slate-200 dark:border-[#232B3B] flex flex-col">
            <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200 dark:border-[#232B3B]">
              <span className="font-display text-xl font-bold"><span className="text-orange-500">FIT</span>ZONE</span>
              <button onClick={() => setMobileNavOpen(false)} className="p-1 text-slate-400 cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = section === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setSection(item.id);
                      setMobileNavOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium cursor-pointer ${
                      active ? 'bg-gradient-to-r from-orange-500 to-red-500 text-white' : 'text-slate-600 dark:text-[#94A3B8]'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 px-4 sm:px-8 border-b border-slate-200 dark:border-[#232B3B] bg-white dark:bg-[#0B0D12] flex items-center justify-between gap-4 shrink-0 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button onClick={() => setMobileNavOpen(true)} className="lg:hidden p-2 rounded-lg border border-slate-200 dark:border-[#232B3B] cursor-pointer">
              <Menu className="w-4 h-4" />
            </button>
            <h1 className="font-display font-bold text-base sm:text-lg truncate">{meta.title}</h1>
          </div>

          {/* Global Search + Theme Switch + Primary CTA */}
          <div className="flex items-center gap-3">
            <div className="relative hidden md:block w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="search"
                value={globalQuery}
                onChange={(e) => setGlobalQuery(e.target.value)}
                placeholder="Global search..."
                className="w-full rounded-lg bg-slate-100 dark:bg-[#141821] border border-slate-200 dark:border-[#232B3B] pl-9 pr-3 py-1.5 text-xs focus:outline-none focus:border-orange-500"
              />
              {globalResults && (
                <div className="absolute right-0 mt-2 w-80 rounded-xl bg-white dark:bg-[#141821] border border-slate-200 dark:border-[#232B3B] shadow-2xl p-3 z-50 text-xs space-y-2">
                  <div className="flex justify-between items-center font-semibold text-slate-500">
                    <span>Search Results</span>
                    <button onClick={() => setGlobalQuery('')} className="cursor-pointer"><X className="w-3.5 h-3.5" /></button>
                  </div>
                  {globalResults.members.map((m) => (
                    <button key={m.member_id} onClick={() => { setSection('members'); setGlobalQuery(''); }} className="w-full text-left py-1 hover:text-orange-500 block cursor-pointer">
                      Member: <strong>{m.full_name}</strong> ({m.member_code})
                    </button>
                  ))}
                  {globalResults.trainers.map((t) => (
                    <button key={t.trainer_id} onClick={() => { setSection('trainers'); setGlobalQuery(''); }} className="w-full text-left py-1 hover:text-orange-500 block cursor-pointer">
                      Trainer: <strong>{t.full_name}</strong> ({t.specialty})
                    </button>
                  ))}
                  {globalResults.payments.map((p) => (
                    <button key={p.payment_id} onClick={() => { setSection('payments'); setGlobalQuery(''); }} className="w-full text-left py-1 hover:text-orange-500 block cursor-pointer">
                      Txn: <strong className="font-mono">{p.invoice_no}</strong> — ₹{p.amount}
                    </button>
                  ))}
                  {globalResults.members.length === 0 && globalResults.trainers.length === 0 && globalResults.payments.length === 0 && (
                    <div className="text-slate-500 py-1">No matching records.</div>
                  )}
                </div>
              )}
            </div>

            <button
              onClick={() => setIsDark((d) => !d)}
              title="Toggle Dark / Light Theme"
              className="p-2 rounded-lg border border-slate-200 dark:border-[#232B3B] text-slate-600 dark:text-[#CBD5E1] hover:text-orange-500 cursor-pointer shrink-0"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {meta.ctaLabel && (
              <button
                onClick={handleTopbarAction}
                className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-orange-500 to-red-500 text-white font-semibold text-xs py-2 px-3.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{meta.ctaLabel}</span>
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-[1360px] w-full mx-auto">
          {section === 'dashboard' && <DashboardView onNavigate={setSection} refreshKey={refreshKey} isDark={isDark} />}
          {section === 'members' && <MembersView openCreateModalSignal={memberModalSignal} onMutated={triggerRefresh} />}
          {section === 'trainers' && <TrainersView openCreateModalSignal={trainerModalSignal} onMutated={triggerRefresh} />}
          {section === 'plans' && <PlansView onMutated={triggerRefresh} />}
          {section === 'payments' && <PaymentsView openCreateModalSignal={paymentModalSignal} onMutated={triggerRefresh} />}
          {section === 'attendance' && <AttendanceView onMutated={triggerRefresh} />}
          {section === 'workouts' && <WorkoutsView />}
          {section === 'diets' && <DietsView />}
          {section === 'reports' && <ReportsView />}
        </main>
      </div>
    </div>
  );
}
