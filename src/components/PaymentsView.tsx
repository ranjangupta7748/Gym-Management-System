import React, { useCallback, useEffect, useState } from 'react';
import { Search, X } from 'lucide-react';
import { api } from '../api';
import type { MemberRecord, PaymentRecord, PlanRecord } from '../types';

interface PaymentsViewProps {
  openCreateModalSignal: number;
  onMutated: () => void;
}

export const PaymentsView: React.FC<PaymentsViewProps> = ({ openCreateModalSignal, onMutated }) => {
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [summary, setSummary] = useState({ monthly: 0, yearly: 0, total: 0 });
  const [members, setMembers] = useState<MemberRecord[]>([]);
  const [plans, setPlans] = useState<PlanRecord[]>([]);
  const [search, setSearch] = useState('');
  const [methodFilter, setMethodFilter] = useState('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [memberId, setMemberId] = useState(0);
  const [planId, setPlanId] = useState(0);
  const [amount, setAmount] = useState(1000);
  const [paymentMethod, setPaymentMethod] = useState<'UPI' | 'Card' | 'Cash' | 'NetBanking'>('UPI');
  const [notes, setNotes] = useState('Front desk payment');
  const [formError, setFormError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    const [payRes, mRes, pRes] = await Promise.all([api.getPayments(), api.getMembers(), api.getPlans()]);
    setPayments(payRes.payments);
    setSummary(payRes.summary);
    setMembers(mRes.members);
    setPlans(pRes.plans);
    if (mRes.members.length > 0 && memberId === 0) setMemberId(mRes.members[0].member_id);
    if (pRes.plans.length > 0 && planId === 0) {
      setPlanId(pRes.plans[0].plan_id);
      setAmount(pRes.plans[0].price);
    }
  }, [memberId, planId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (openCreateModalSignal > 0) setModalOpen(true);
  }, [openCreateModalSignal]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    try {
      await api.createPayment({
        member_id: memberId,
        plan_id: planId,
        amount: Number(amount),
        payment_method: paymentMethod,
        notes,
      });
      setModalOpen(false);
      await loadData();
      onMutated();
    } catch (err) {
      setFormError((err as Error).message);
    }
  };

  const filtered = payments.filter((p) => {
    const matchMethod = methodFilter === 'all' || p.payment_method === methodFilter;
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      p.invoice_no.toLowerCase().includes(q) ||
      p.member_name.toLowerCase().includes(q) ||
      p.member_code.toLowerCase().includes(q);
    return matchMethod && matchSearch;
  });

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-xl bg-white dark:bg-[#141821] border border-slate-200 dark:border-[#232B3B] p-5">
          <div className="text-xs text-slate-500 dark:text-[#94A3B8]">Monthly Revenue</div>
          <div className="mt-1 font-display text-2xl font-bold text-orange-500 tabular-nums">₹{summary.monthly.toLocaleString('en-IN')}</div>
        </div>
        <div className="rounded-xl bg-white dark:bg-[#141821] border border-slate-200 dark:border-[#232B3B] p-5">
          <div className="text-xs text-slate-500 dark:text-[#94A3B8]">Yearly Revenue</div>
          <div className="mt-1 font-display text-2xl font-bold tabular-nums">₹{summary.yearly.toLocaleString('en-IN')}</div>
        </div>
        <div className="rounded-xl bg-white dark:bg-[#141821] border border-slate-200 dark:border-[#232B3B] p-5">
          <div className="text-xs text-slate-500 dark:text-[#94A3B8]">Total Revenue</div>
          <div className="mt-1 font-display text-2xl font-bold text-emerald-500 tabular-nums">₹{summary.total.toLocaleString('en-IN')}</div>
        </div>
      </div>

      <div className="rounded-xl bg-white dark:bg-[#141821] border border-slate-200 dark:border-[#232B3B] p-5">
        <div className="flex flex-col sm:flex-row justify-between gap-3 mb-4">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Transaction ID or member..."
              className="w-full rounded-lg bg-slate-50 dark:bg-[#0B0D12] border border-slate-300 dark:border-[#232B3B] pl-9 pr-3 py-2 text-sm"
            />
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-[#0B0D12] border border-slate-200 dark:border-[#232B3B] rounded-lg">
            {(['all', 'UPI', 'Card', 'Cash', 'NetBanking'] as const).map((m) => (
              <button
                key={m}
                onClick={() => setMethodFilter(m)}
                className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${
                  methodFilter === m ? 'bg-gradient-to-r from-orange-500 to-red-500 text-white' : 'text-slate-500'
                }`}
              >
                {m === 'all' ? 'All' : m}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-[#232B3B] text-xs text-slate-500">
                <th className="py-2.5">Transaction ID</th><th className="py-2.5">Member</th><th className="py-2.5">Plan</th><th className="py-2.5">Method</th><th className="py-2.5">Date</th><th className="py-2.5">Status</th><th className="py-2.5 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70 dark:divide-[#232B3B]/70">
              {filtered.map((p) => (
                <tr key={p.payment_id}>
                  <td className="py-3 font-mono text-xs text-orange-500">{p.invoice_no}</td>
                  <td className="py-3 font-medium">{p.member_name} <span className="text-xs text-slate-500 font-mono">({p.member_code})</span></td>
                  <td className="py-3">{p.plan_name}</td>
                  <td className="py-3">{p.payment_method}</td>
                  <td className="py-3 font-mono text-xs">{p.payment_date}</td>
                  <td className="py-3 text-xs font-semibold text-emerald-500">{p.payment_status}</td>
                  <td className="py-3 text-right font-mono font-semibold tabular-nums">₹{p.amount.toLocaleString('en-IN')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#141821] border border-slate-200 dark:border-[#232B3B] p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-display text-lg font-bold">Record Payment (SQL Transaction)</h3>
              <button onClick={() => setModalOpen(false)} className="p-1 text-slate-400 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3">
              <select value={memberId} onChange={(e) => setMemberId(Number(e.target.value))} className="w-full rounded-lg bg-slate-50 dark:bg-[#0B0D12] border border-slate-300 dark:border-[#232B3B] px-3 py-2 text-sm">
                {members.map((m) => <option key={m.member_id} value={m.member_id}>{m.member_code} — {m.full_name}</option>)}
              </select>
              <select
                value={planId}
                onChange={(e) => {
                  const id = Number(e.target.value);
                  setPlanId(id);
                  const found = plans.find((x) => x.plan_id === id);
                  if (found) setAmount(found.price);
                }}
                className="w-full rounded-lg bg-slate-50 dark:bg-[#0B0D12] border border-slate-300 dark:border-[#232B3B] px-3 py-2 text-sm"
              >
                {plans.map((p) => <option key={p.plan_id} value={p.plan_id}>{p.plan_name} (₹{p.price})</option>)}
              </select>
              <div className="grid grid-cols-2 gap-3">
                <input type="number" min={1} value={amount} onChange={(e) => setAmount(Number(e.target.value))} className="rounded-lg bg-slate-50 dark:bg-[#0B0D12] border border-slate-300 dark:border-[#232B3B] px-3 py-2 text-sm" />
                <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value as 'UPI' | 'Card' | 'Cash' | 'NetBanking')} className="rounded-lg bg-slate-50 dark:bg-[#0B0D12] border border-slate-300 dark:border-[#232B3B] px-3 py-2 text-sm"><option>UPI</option><option>Card</option><option>Cash</option><option>NetBanking</option></select>
              </div>
              <input value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full rounded-lg bg-slate-50 dark:bg-[#0B0D12] border border-slate-300 dark:border-[#232B3B] px-3 py-2 text-sm" />
              {formError && <div className="text-xs text-red-500">{formError}</div>}
              <button type="submit" className="w-full rounded-lg bg-gradient-to-r from-orange-500 to-red-500 text-white text-sm font-semibold py-2.5 cursor-pointer">Commit Payment</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
