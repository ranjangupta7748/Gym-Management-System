import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { api } from '../api';
import type { MemberRecord, PlanRecord } from '../types';

interface PlansViewProps {
  onMutated: () => void;
}

export const PlansView: React.FC<PlansViewProps> = ({ onMutated }) => {
  const [plans, setPlans] = useState<PlanRecord[]>([]);
  const [members, setMembers] = useState<MemberRecord[]>([]);
  const [selectedMemberId, setSelectedMemberId] = useState(0);
  const [selectedPlanId, setSelectedPlanId] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [notes, setNotes] = useState('Membership renewal at front desk');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    const [pRes, mRes] = await Promise.all([api.getPlans(), api.getMembers()]);
    setPlans(pRes.plans);
    setMembers(mRes.members);
    if (mRes.members.length > 0 && selectedMemberId === 0) setSelectedMemberId(mRes.members[0].member_id);
    if (pRes.plans.length > 0 && selectedPlanId === 0) setSelectedPlanId(pRes.plans[0].plan_id);
  }, [selectedMemberId, selectedPlanId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleRenew = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setError(null);
    try {
      const res = await api.renewPlan({
        member_id: selectedMemberId,
        plan_id: selectedPlanId,
        payment_method: paymentMethod,
        notes,
      });
      setFeedback(`Membership renewed (${res.invoice_no}). New expiry date: ${res.new_expiry}.`);
      await loadData();
      onMutated();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {plans.map((p) => (
          <div key={p.plan_id} className="rounded-xl bg-white dark:bg-[#141821] border border-slate-200 dark:border-[#232B3B] overflow-hidden flex flex-col justify-between">
            <div>
              {p.image_url && (
                <img src={p.image_url} alt={p.plan_name} referrerPolicy="no-referrer" className="w-full h-32 object-cover" />
              )}
              <div className="p-4">
                <div className="text-xs font-mono text-orange-500">{p.duration_days} Days · {p.includes_pt ? 'Coaching Included' : 'Gym Floor'}</div>
                <h3 className="font-display text-lg font-bold mt-1">{p.plan_name}</h3>
                <div className="mt-2 font-display text-2xl font-bold tabular-nums">₹{p.price.toLocaleString('en-IN')}</div>
                <p className="mt-2 text-xs text-slate-500 dark:text-[#94A3B8]">{p.description}</p>
              </div>
            </div>
            <div className="px-4 py-3 border-t border-slate-200 dark:border-[#232B3B] flex justify-between text-xs font-mono">
              <span>{p.active_subscribers ?? 0} active</span>
              <span className="text-orange-500">₹{(p.total_revenue ?? 0).toLocaleString('en-IN')}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-xl bg-white dark:bg-[#141821] border border-slate-200 dark:border-[#232B3B] p-6">
        <h3 className="font-display text-lg font-bold mb-1">Assign / Renew Membership</h3>
        <p className="text-xs text-slate-500 dark:text-[#94A3B8] mb-4">
          Automatically calculates new expiry date, creates a Memberships record, and triggers payment verification.
        </p>
        <form onSubmit={handleRenew} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-4">
            <label className="block text-xs text-slate-500 mb-1">Member</label>
            <select value={selectedMemberId} onChange={(e) => setSelectedMemberId(Number(e.target.value))} className="w-full rounded-lg bg-slate-50 dark:bg-[#0B0D12] border border-slate-300 dark:border-[#232B3B] px-3 py-2 text-sm">
              {members.map((m) => <option key={m.member_id} value={m.member_id}>{m.member_code} — {m.full_name} ({m.status})</option>)}
            </select>
          </div>
          <div className="md:col-span-3">
            <label className="block text-xs text-slate-500 mb-1">Plan</label>
            <select value={selectedPlanId} onChange={(e) => setSelectedPlanId(Number(e.target.value))} className="w-full rounded-lg bg-slate-50 dark:bg-[#0B0D12] border border-slate-300 dark:border-[#232B3B] px-3 py-2 text-sm">
              {plans.map((p) => <option key={p.plan_id} value={p.plan_id}>{p.plan_name} (₹{p.price})</option>)}
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs text-slate-500 mb-1">Method</label>
            <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} className="w-full rounded-lg bg-slate-50 dark:bg-[#0B0D12] border border-slate-300 dark:border-[#232B3B] px-3 py-2 text-sm"><option>UPI</option><option>Card</option><option>Cash</option><option>NetBanking</option></select>
          </div>
          <div className="md:col-span-3">
            <button type="submit" className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-orange-500 to-red-500 text-white text-sm font-semibold py-2.5 px-4 cursor-pointer">
              <RefreshCw className="w-4 h-4" /> Renew Membership
            </button>
          </div>
          <div className="md:col-span-12">
            <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Notes..." className="w-full rounded-lg bg-slate-50 dark:bg-[#0B0D12] border border-slate-300 dark:border-[#232B3B] px-3 py-2 text-sm" />
          </div>
        </form>
        {feedback && <div className="mt-3 text-xs text-emerald-500">{feedback}</div>}
        {error && <div className="mt-3 text-xs text-red-500">{error}</div>}
      </div>
    </div>
  );
};
