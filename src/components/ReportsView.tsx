import React, { useEffect, useState } from 'react';
import { Printer } from 'lucide-react';
import { api } from '../api';
import type { ReportsData } from '../types';

export const ReportsView: React.FC = () => {
  const [data, setData] = useState<ReportsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getReports().then(setData).finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return <div className="h-64 rounded-xl bg-slate-200 dark:bg-[#141821] animate-pulse" />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 no-print">
        <div>
          <h2 className="font-display text-xl font-bold">PDF Reports &amp; DBMS Demonstration</h2>
          <p className="text-xs text-slate-500 dark:text-[#94A3B8]">
            Live execution of Aggregate Functions, Joins, Views, Triggers, and Nested Queries.
          </p>
        </div>
        <button
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-orange-500 to-red-500 text-white text-xs font-semibold px-4 py-2.5 cursor-pointer"
        >
          <Printer className="w-4 h-4" /> Export / Print PDF Report
        </button>
      </div>

      {/* 5 Aggregate Functions */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
        <div className="rounded-xl bg-white dark:bg-[#141821] border border-slate-200 dark:border-[#232B3B] p-4">
          <div className="text-xs font-mono text-slate-500">COUNT(*)</div>
          <div className="mt-1 font-display text-2xl font-bold tabular-nums">{data.aggregates.total_payments}</div>
        </div>
        <div className="rounded-xl bg-white dark:bg-[#141821] border border-slate-200 dark:border-[#232B3B] p-4">
          <div className="text-xs font-mono text-slate-500">SUM(amount)</div>
          <div className="mt-1 font-display text-2xl font-bold text-orange-500 tabular-nums">₹{data.aggregates.total_revenue.toLocaleString('en-IN')}</div>
        </div>
        <div className="rounded-xl bg-white dark:bg-[#141821] border border-slate-200 dark:border-[#232B3B] p-4">
          <div className="text-xs font-mono text-slate-500">AVG(amount)</div>
          <div className="mt-1 font-display text-2xl font-bold tabular-nums">₹{data.aggregates.avg_payment.toLocaleString('en-IN')}</div>
        </div>
        <div className="rounded-xl bg-white dark:bg-[#141821] border border-slate-200 dark:border-[#232B3B] p-4">
          <div className="text-xs font-mono text-slate-500">MAX(amount)</div>
          <div className="mt-1 font-display text-2xl font-bold text-emerald-500 tabular-nums">₹{data.aggregates.max_payment.toLocaleString('en-IN')}</div>
        </div>
        <div className="rounded-xl bg-white dark:bg-[#141821] border border-slate-200 dark:border-[#232B3B] p-4">
          <div className="text-xs font-mono text-slate-500">MIN(amount)</div>
          <div className="mt-1 font-display text-2xl font-bold tabular-nums">₹{data.aggregates.min_payment.toLocaleString('en-IN')}</div>
        </div>
      </div>

      {/* Nested Queries */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl bg-white dark:bg-[#141821] border border-slate-200 dark:border-[#232B3B] p-5">
          <h3 className="font-display text-base font-bold">Nested Query: Payments Above Average</h3>
          <p className="text-xs font-mono text-slate-500 mb-3">WHERE amount &gt; (SELECT AVG(amount) FROM Payments)</p>
          <table className="w-full text-left text-xs">
            <thead><tr className="border-b border-slate-200 dark:border-[#232B3B] text-slate-500"><th className="py-2">Code</th><th className="py-2">Member</th><th className="py-2">Plan</th><th className="py-2 text-right">Amount</th></tr></thead>
            <tbody className="divide-y divide-slate-200/70 dark:divide-[#232B3B]/70">
              {data.aboveAverageMembers.map((m, idx) => (
                <tr key={idx}><td className="py-2 font-mono">{m.member_code}</td><td className="py-2 font-medium">{m.full_name}</td><td className="py-2">{m.plan_name}</td><td className="py-2 text-right font-mono text-emerald-500">₹{m.amount}</td></tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="rounded-xl bg-white dark:bg-[#141821] border border-slate-200 dark:border-[#232B3B] p-5">
          <h3 className="font-display text-base font-bold">Nested Query: Members Never Attended</h3>
          <p className="text-xs font-mono text-slate-500 mb-3">WHERE member_id NOT IN (SELECT DISTINCT member_id FROM Attendance)</p>
          <table className="w-full text-left text-xs">
            <thead><tr className="border-b border-slate-200 dark:border-[#232B3B] text-slate-500"><th className="py-2">Code</th><th className="py-2">Member</th><th className="py-2">Phone</th><th className="py-2 text-right">Status</th></tr></thead>
            <tbody className="divide-y divide-slate-200/70 dark:divide-[#232B3B]/70">
              {data.neverAttendedMembers.map((m) => (
                <tr key={m.member_code}><td className="py-2 font-mono">{m.member_code}</td><td className="py-2 font-medium">{m.full_name}</td><td className="py-2 font-mono">{m.phone}</td><td className="py-2 text-right">{m.status}</td></tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="rounded-xl bg-white dark:bg-[#141821] border border-slate-200 dark:border-[#232B3B] p-5">
          <h3 className="font-display text-base font-bold">Nested Query: Highest Attendance Member(s)</h3>
          <p className="text-xs font-mono text-slate-500 mb-3">HAVING COUNT(*) = (SELECT MAX(vc) FROM ...)</p>
          <div className="divide-y divide-slate-200/70 dark:divide-[#232B3B]/70 text-xs">
            {data.highestAttendanceMembers.map((m) => (
              <div key={m.member_code} className="py-2 flex justify-between">
                <span><strong className="font-mono">{m.member_code}</strong> · {m.full_name}</span>
                <span className="font-mono text-orange-500 font-semibold">{m.visit_count} visits</span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl bg-white dark:bg-[#141821] border border-slate-200 dark:border-[#232B3B] p-5">
          <h3 className="font-display text-base font-bold">SQL Trigger Audit Logs</h3>
          <p className="text-xs font-mono text-slate-500 mb-3">Populated by AFTER INSERT / UPDATE / DELETE triggers</p>
          <div className="divide-y divide-slate-200/70 dark:divide-[#232B3B]/70 text-xs max-h-44 overflow-y-auto">
            {data.auditLogs.map((l) => (
              <div key={l.log_id} className="py-2">
                <div className="font-mono text-orange-500">{l.table_name} · {l.action_type}</div>
                <div className="text-slate-600 dark:text-[#CBD5E1]">{l.summary}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* MySQL Complete Script Viewer */}
      <div className="rounded-xl bg-white dark:bg-[#141821] border border-slate-200 dark:border-[#232B3B] p-5 no-print">
        <h3 className="font-display text-base font-bold mb-1">MySQL Script: gym_management/database/gym_management.sql</h3>
        <p className="text-xs text-slate-500 mb-3">Complete 12-table schema, triggers, views, stored procedures, transactions, and queries ready for phpMyAdmin import.</p>
        <pre className="rounded-lg bg-slate-900 text-slate-200 p-4 text-xs font-mono overflow-x-auto max-h-96 leading-relaxed">
          {data.mysqlScript}
        </pre>
      </div>
    </div>
  );
};
