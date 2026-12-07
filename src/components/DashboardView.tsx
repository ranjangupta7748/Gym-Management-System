import React, { useEffect, useRef, useState } from 'react';
import { Chart, registerables } from 'chart.js';
import { ArrowUpRight, Bell, CheckCircle2 } from 'lucide-react';
import { api } from '../api';
import type { DashboardData, NavSection } from '../types';

Chart.register(...registerables);

interface DashboardViewProps {
  onNavigate: (section: NavSection) => void;
  refreshKey: number;
  isDark: boolean;
}

export const DashboardView: React.FC<DashboardViewProps> = ({ onNavigate, refreshKey, isDark }) => {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const revRef = useRef<HTMLCanvasElement | null>(null);
  const regRef = useRef<HTMLCanvasElement | null>(null);
  const attRef = useRef<HTMLCanvasElement | null>(null);
  const statusRef = useRef<HTMLCanvasElement | null>(null);

  const loadDashboard = () => {
    setLoading(true);
    api
      .getDashboard()
      .then((res) => {
        setData(res);
        setError(null);
      })
      .catch((err) => setError((err as Error).message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadDashboard();
  }, [refreshKey]);

  useEffect(() => {
    if (!data) return;
    const textColor = isDark ? '#94A3B8' : '#475569';
    const gridColor = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.08)';
    const charts: Chart[] = [];

    if (revRef.current) {
      charts.push(
        new Chart(revRef.current, {
          type: 'bar',
          data: {
            labels: data.revenueSeries.map((r) => r.billing_month),
            datasets: [
              {
                label: 'Monthly Revenue (₹)',
                data: data.revenueSeries.map((r) => r.total_revenue),
                backgroundColor: '#F97316',
                borderRadius: 6,
              },
            ],
          },
          options: {
            responsive: true,
            plugins: { legend: { labels: { color: textColor } } },
            scales: {
              x: { ticks: { color: textColor }, grid: { color: gridColor } },
              y: { ticks: { color: textColor }, grid: { color: gridColor } },
            },
          },
        })
      );
    }

    if (regRef.current) {
      charts.push(
        new Chart(regRef.current, {
          type: 'line',
          data: {
            labels: data.registrationSeries.map((r) => r.join_month),
            datasets: [
              {
                label: 'New Registrations',
                data: data.registrationSeries.map((r) => r.member_count),
                borderColor: '#EF4444',
                backgroundColor: 'rgba(239,68,68,0.18)',
                fill: true,
                tension: 0.35,
              },
            ],
          },
          options: {
            responsive: true,
            plugins: { legend: { labels: { color: textColor } } },
            scales: {
              x: { ticks: { color: textColor }, grid: { color: gridColor } },
              y: { ticks: { color: textColor, stepSize: 1 }, grid: { color: gridColor } },
            },
          },
        })
      );
    }

    if (attRef.current) {
      charts.push(
        new Chart(attRef.current, {
          type: 'bar',
          data: {
            labels: data.attendanceSeries.map((a) => a.attendance_date),
            datasets: [
              {
                label: 'Daily Attendance Visits',
                data: data.attendanceSeries.map((a) => a.visit_count),
                backgroundColor: '#FB923C',
                borderRadius: 6,
              },
            ],
          },
          options: {
            responsive: true,
            plugins: { legend: { labels: { color: textColor } } },
            scales: {
              x: { ticks: { color: textColor }, grid: { color: gridColor } },
              y: { ticks: { color: textColor, stepSize: 1 }, grid: { color: gridColor } },
            },
          },
        })
      );
    }

    if (statusRef.current) {
      charts.push(
        new Chart(statusRef.current, {
          type: 'doughnut',
          data: {
            labels: ['Active Members', 'Expired Members'],
            datasets: [
              {
                data: [data.kpis.active_members, data.kpis.expired_members],
                backgroundColor: ['#16A34A', '#EF4444'],
                borderWidth: 0,
              },
            ],
          },
          options: {
            responsive: true,
            plugins: { legend: { position: 'bottom', labels: { color: textColor } } },
          },
        })
      );
    }

    return () => {
      charts.forEach((c) => c.destroy());
    };
  }, [data, isDark]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-36 rounded-2xl bg-slate-200 dark:bg-[#141821] animate-pulse" />
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-24 rounded-xl bg-slate-200 dark:bg-[#141821] animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-xl bg-red-500/10 border border-red-500/30 p-6 text-sm text-red-500 dark:text-red-300">
        {error || 'Unable to load dashboard analytics.'}
      </div>
    );
  }

  const { kpis, recentMembers, recentPayments, expiringSoon, recentAttendance, notifications } = data;

  return (
    <div className="space-y-6">
      {/* Dashboard Banner Photo */}
      <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-[#232B3B] bg-[#141821] min-h-[156px] flex items-center">
        <img
          src="/src/assets/images/fitzone_dashboard_banner_1796663401250.jpg"
          alt="FITZONE gym equipment banner"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0B0D12] via-[#0B0D12]/80 to-transparent" />
        <div className="relative z-10 p-6 sm:p-8 max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-orange-400">
            FITZONE Command Center
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
            Live Club Operations &amp; Database Telemetry
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 mt-1.5">
            All metrics, expirations, and Chart.js visualizations reflect live SQL records.
          </p>
        </div>
      </div>

      {/* 6 KPI Statistics Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        <div className="rounded-xl bg-white dark:bg-[#141821] border border-slate-200 dark:border-[#232B3B] p-4">
          <div className="text-xs text-slate-500 dark:text-[#94A3B8]">Total Members</div>
          <div className="mt-2 font-display text-2xl font-bold tabular-nums">{kpis.total_members}</div>
        </div>
        <div className="rounded-xl bg-white dark:bg-[#141821] border border-slate-200 dark:border-[#232B3B] p-4">
          <div className="text-xs text-slate-500 dark:text-[#94A3B8]">Active Members</div>
          <div className="mt-2 font-display text-2xl font-bold text-emerald-500 tabular-nums">{kpis.active_members}</div>
        </div>
        <div className="rounded-xl bg-white dark:bg-[#141821] border border-slate-200 dark:border-[#232B3B] p-4">
          <div className="text-xs text-slate-500 dark:text-[#94A3B8]">Expired Members</div>
          <div className="mt-2 font-display text-2xl font-bold text-red-500 tabular-nums">{kpis.expired_members}</div>
        </div>
        <div className="rounded-xl bg-white dark:bg-[#141821] border border-slate-200 dark:border-[#232B3B] p-4">
          <div className="text-xs text-slate-500 dark:text-[#94A3B8]">Total Trainers</div>
          <div className="mt-2 font-display text-2xl font-bold tabular-nums">{kpis.active_trainers}</div>
        </div>
        <div className="rounded-xl bg-white dark:bg-[#141821] border border-slate-200 dark:border-[#232B3B] p-4">
          <div className="text-xs text-slate-500 dark:text-[#94A3B8]">Today&apos;s Attendance</div>
          <div className="mt-2 font-display text-2xl font-bold tabular-nums">{kpis.today_checkins}</div>
        </div>
        <div className="rounded-xl bg-white dark:bg-[#141821] border border-slate-200 dark:border-[#232B3B] p-4">
          <div className="text-xs text-slate-500 dark:text-[#94A3B8]">Monthly Revenue</div>
          <div className="mt-2 font-display text-2xl font-bold text-orange-500 tabular-nums">
            ₹{kpis.monthly_revenue.toLocaleString('en-IN')}
          </div>
        </div>
      </div>

      {/* 4 Chart.js Analytics Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl bg-white dark:bg-[#141821] border border-slate-200 dark:border-[#232B3B] p-5">
          <h3 className="font-display text-base font-semibold mb-3">Monthly Revenue Chart</h3>
          <canvas ref={revRef} height={140} />
        </div>
        <div className="rounded-xl bg-white dark:bg-[#141821] border border-slate-200 dark:border-[#232B3B] p-5">
          <h3 className="font-display text-base font-semibold mb-3">Monthly Membership Registrations</h3>
          <canvas ref={regRef} height={140} />
        </div>
        <div className="rounded-xl bg-white dark:bg-[#141821] border border-slate-200 dark:border-[#232B3B] p-5">
          <h3 className="font-display text-base font-semibold mb-3">Attendance Statistics</h3>
          <canvas ref={attRef} height={140} />
        </div>
        <div className="rounded-xl bg-white dark:bg-[#141821] border border-slate-200 dark:border-[#232B3B] p-5">
          <h3 className="font-display text-base font-semibold mb-3">Active vs Expired Members</h3>
          <div className="max-w-[260px] mx-auto">
            <canvas ref={statusRef} />
          </div>
        </div>
      </div>

      {/* 4 Recent Sections + Notification Center */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl bg-white dark:bg-[#141821] border border-slate-200 dark:border-[#232B3B] p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-display text-base font-semibold">Recent Members</h3>
            <button onClick={() => onNavigate('members')} className="text-xs text-orange-500 inline-flex items-center gap-1 cursor-pointer">
              Manage <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <table className="w-full text-left text-xs">
            <thead><tr className="border-b border-slate-200 dark:border-[#232B3B] text-slate-500"><th className="py-2">Code</th><th className="py-2">Name</th><th className="py-2">Joined</th><th className="py-2 text-right">Status</th></tr></thead>
            <tbody className="divide-y divide-slate-200/70 dark:divide-[#232B3B]/70">
              {recentMembers.map((m) => (
                <tr key={m.member_id}>
                  <td className="py-2.5 font-mono">{m.member_code}</td>
                  <td className="py-2.5 font-medium">{m.full_name}</td>
                  <td className="py-2.5 font-mono text-slate-500">{m.join_date}</td>
                  <td className={`py-2.5 text-right font-semibold ${m.status === 'Active' ? 'text-emerald-500' : 'text-red-500'}`}>{m.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="rounded-xl bg-white dark:bg-[#141821] border border-slate-200 dark:border-[#232B3B] p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-display text-base font-semibold">Recent Payments</h3>
            <button onClick={() => onNavigate('payments')} className="text-xs text-orange-500 inline-flex items-center gap-1 cursor-pointer">
              Ledger <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <table className="w-full text-left text-xs">
            <thead><tr className="border-b border-slate-200 dark:border-[#232B3B] text-slate-500"><th className="py-2">Txn ID</th><th className="py-2">Member</th><th className="py-2">Method</th><th className="py-2 text-right">Amount</th></tr></thead>
            <tbody className="divide-y divide-slate-200/70 dark:divide-[#232B3B]/70">
              {recentPayments.map((p) => (
                <tr key={p.invoice_no}>
                  <td className="py-2.5 font-mono text-orange-500">{p.invoice_no}</td>
                  <td className="py-2.5 font-medium">{p.member_name}</td>
                  <td className="py-2.5">{p.payment_method}</td>
                  <td className="py-2.5 text-right font-mono font-semibold">₹{p.amount.toLocaleString('en-IN')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="rounded-xl bg-white dark:bg-[#141821] border border-slate-200 dark:border-[#232B3B] p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-display text-base font-semibold">Upcoming Membership Expirations</h3>
            <button onClick={() => onNavigate('plans')} className="text-xs text-orange-500 inline-flex items-center gap-1 cursor-pointer">
              Renew <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <table className="w-full text-left text-xs">
            <thead><tr className="border-b border-slate-200 dark:border-[#232B3B] text-slate-500"><th className="py-2">Code</th><th className="py-2">Member</th><th className="py-2">Plan</th><th className="py-2 text-right">Days Left</th></tr></thead>
            <tbody className="divide-y divide-slate-200/70 dark:divide-[#232B3B]/70">
              {expiringSoon.length === 0 ? (
                <tr><td colSpan={4} className="py-4 text-slate-500">No upcoming expirations within 14 days.</td></tr>
              ) : (
                expiringSoon.map((ex) => (
                  <tr key={ex.member_id}>
                    <td className="py-2.5 font-mono">{ex.member_code}</td>
                    <td className="py-2.5 font-medium">{ex.full_name}</td>
                    <td className="py-2.5">{ex.plan_name}</td>
                    <td className="py-2.5 text-right font-mono text-amber-500 font-semibold">{ex.days_remaining}d</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="rounded-xl bg-white dark:bg-[#141821] border border-slate-200 dark:border-[#232B3B] p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-display text-base font-semibold inline-flex items-center gap-2">
              <Bell className="w-4 h-4 text-orange-500" /> Notification Center &amp; Recent Visits
            </h3>
            <button onClick={() => onNavigate('attendance')} className="text-xs text-orange-500 inline-flex items-center gap-1 cursor-pointer">
              Attendance <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="divide-y divide-slate-200/70 dark:divide-[#232B3B]/70 text-xs">
            {notifications.slice(0, 3).map((n) => (
              <div key={n.notification_id} className="py-2 flex items-start justify-between gap-3">
                <div>
                  <div className="font-semibold text-orange-500">{n.title}</div>
                  <div className="text-slate-500 dark:text-[#94A3B8]">{n.message}</div>
                </div>
                {!n.is_read && (
                  <button
                    onClick={async () => {
                      await api.markNotificationRead(n.notification_id);
                      loadDashboard();
                    }}
                    title="Mark read"
                    className="text-slate-400 hover:text-emerald-500 cursor-pointer shrink-0"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
            {recentAttendance.slice(0, 2).map((a, i) => (
              <div key={i} className="py-2 flex items-center justify-between text-slate-500 dark:text-[#94A3B8]">
                <span>{a.member_name} ({a.workout_zone})</span>
                <span className="font-mono">{a.check_in_time.slice(11, 16)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
