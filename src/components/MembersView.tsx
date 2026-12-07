import React, { useCallback, useEffect, useState } from 'react';
import { Eye, Pencil, RefreshCw, Search, Trash2, X } from 'lucide-react';
import { api } from '../api';
import type { MemberProfileData, MemberRecord, PlanRecord, TrainerRecord } from '../types';

interface MembersViewProps {
  openCreateModalSignal: number;
  onMutated: () => void;
}

export const MembersView: React.FC<MembersViewProps> = ({ openCreateModalSignal, onMutated }) => {
  const [members, setMembers] = useState<MemberRecord[]>([]);
  const [plans, setPlans] = useState<PlanRecord[]>([]);
  const [trainers, setTrainers] = useState<TrainerRecord[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalMode, setModalMode] = useState<'create' | 'edit' | 'renew' | null>(null);
  const [selectedMember, setSelectedMember] = useState<MemberRecord | null>(null);
  const [profileData, setProfileData] = useState<MemberProfileData | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('Bengaluru');
  const [gender, setGender] = useState<'Male' | 'Female' | 'Other'>('Male');
  const [age, setAge] = useState(25);
  const [fitnessGoal, setFitnessGoal] = useState('Strength & Conditioning');
  const [planId, setPlanId] = useState(1);
  const [trainerId, setTrainerId] = useState('');
  const [status, setStatus] = useState<'Active' | 'Expired' | 'Pending'>('Active');
  const [paymentMethod, setPaymentMethod] = useState('UPI');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [mRes, pRes, tRes] = await Promise.all([
        api.getMembers(search, statusFilter),
        api.getPlans(),
        api.getTrainers(),
      ]);
      setMembers(mRes.members);
      setPlans(pRes.plans);
      setTrainers(tRes.trainers);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (openCreateModalSignal > 0) openCreateModal();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openCreateModalSignal]);

  const openCreateModal = () => {
    setSelectedMember(null);
    setFullName('');
    setEmail('');
    setPhone('');
    setAddress('Bengaluru');
    setGender('Male');
    setAge(25);
    setFitnessGoal('Strength & Conditioning');
    setPlanId(plans[0]?.plan_id || 1);
    setTrainerId(trainers[0] ? String(trainers[0].trainer_id) : '');
    setStatus('Active');
    setPaymentMethod('UPI');
    setFormError(null);
    setModalMode('create');
  };

  const openEditModal = (m: MemberRecord) => {
    setSelectedMember(m);
    setFullName(m.full_name);
    setEmail(m.email);
    setPhone(m.phone);
    setAddress(m.address);
    setGender(m.gender);
    setAge(m.age);
    setFitnessGoal(m.fitness_goal);
    setPlanId(m.plan_id);
    setTrainerId(m.trainer_id ? String(m.trainer_id) : '');
    setStatus(m.status);
    setFormError(null);
    setModalMode('edit');
  };

  const openRenewModal = (m: MemberRecord) => {
    setSelectedMember(m);
    setPlanId(m.plan_id);
    setPaymentMethod('UPI');
    setFormError(null);
    setModalMode('renew');
  };

  const openProfile = async (id: number) => {
    const res = await api.getMemberProfile(id);
    setProfileData(res);
  };

  const handleDelete = async (id: number) => {
    await api.deleteMember(id);
    await loadData();
    onMutated();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSaving(true);
    try {
      if (modalMode === 'create') {
        await api.createMember({
          full_name: fullName,
          email,
          phone,
          address,
          gender,
          age: Number(age),
          fitness_goal: fitnessGoal,
          plan_id: Number(planId),
          trainer_id: trainerId ? Number(trainerId) : null,
          payment_method: paymentMethod,
        });
      } else if (modalMode === 'edit' && selectedMember) {
        await api.updateMember(selectedMember.member_id, {
          full_name: fullName,
          email,
          phone,
          address,
          gender,
          age: Number(age),
          fitness_goal: fitnessGoal,
          plan_id: Number(planId),
          trainer_id: trainerId ? Number(trainerId) : null,
          status,
        });
      } else if (modalMode === 'renew' && selectedMember) {
        await api.renewPlan({
          member_id: selectedMember.member_id,
          plan_id: Number(planId),
          payment_method: paymentMethod,
          notes: `Renewal for ${selectedMember.member_code}`,
        });
      }
      setModalMode(null);
      await loadData();
      onMutated();
    } catch (err) {
      setFormError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl bg-white dark:bg-[#141821] border border-slate-200 dark:border-[#232B3B] p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, code, email, phone..."
              className="w-full rounded-lg bg-slate-50 dark:bg-[#0B0D12] border border-slate-300 dark:border-[#232B3B] pl-10 pr-3.5 py-2 text-sm focus:outline-none focus:border-orange-500"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-[#0B0D12] border border-slate-200 dark:border-[#232B3B] rounded-lg">
            {(['all', 'Active', 'Expired'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setStatusFilter(tab)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  statusFilter === tab
                    ? 'bg-gradient-to-r from-orange-500 to-red-500 text-white font-semibold'
                    : 'text-slate-500 dark:text-[#94A3B8] hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab === 'all' ? 'All Members' : tab}
              </button>
            ))}
          </div>
        </div>

        {error && <div className="mb-4 text-xs text-red-500">{error}</div>}

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-[#232B3B] text-xs font-semibold text-slate-500 dark:text-[#94A3B8]">
                <th className="py-2.5 pr-3">Code</th>
                <th className="py-2.5 px-3">Member</th>
                <th className="py-2.5 px-3">Plan</th>
                <th className="py-2.5 px-3">Trainer</th>
                <th className="py-2.5 px-3">Expiry</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 pl-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70 dark:divide-[#232B3B]/70">
              {loading ? (
                <tr><td colSpan={7} className="py-8 text-center text-xs text-slate-500">Loading members...</td></tr>
              ) : members.length === 0 ? (
                <tr><td colSpan={7} className="py-8 text-center text-xs text-slate-500">No members found.</td></tr>
              ) : (
                members.map((m) => (
                  <tr key={m.member_id}>
                    <td className="py-3 pr-3 font-mono text-xs text-slate-500">{m.member_code}</td>
                    <td className="py-3 px-3">
                      <div className="font-medium">{m.full_name}</div>
                      <div className="text-xs text-slate-500 dark:text-[#94A3B8]">{m.phone} · {m.address}</div>
                    </td>
                    <td className="py-3 px-3">
                      <div>{m.plan_name}</div>
                      <div className="text-xs font-mono text-orange-500">₹{m.plan_price.toLocaleString('en-IN')}</div>
                    </td>
                    <td className="py-3 px-3">{m.trainer_name}</td>
                    <td className="py-3 px-3 font-mono text-xs">{m.expiry_date}</td>
                    <td className={`py-3 px-3 text-xs font-semibold ${m.status === 'Active' ? 'text-emerald-500' : 'text-red-500'}`}>{m.status}</td>
                    <td className="py-3 pl-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button onClick={() => openProfile(m.member_id)} title="View Profile" className="p-1.5 rounded-md border border-slate-200 dark:border-[#232B3B] hover:text-orange-500 cursor-pointer"><Eye className="w-3.5 h-3.5" /></button>
                        <button onClick={() => openRenewModal(m)} title="Renew Plan" className="p-1.5 rounded-md border border-slate-200 dark:border-[#232B3B] hover:text-orange-500 cursor-pointer"><RefreshCw className="w-3.5 h-3.5" /></button>
                        <button onClick={() => openEditModal(m)} title="Edit" className="p-1.5 rounded-md border border-slate-200 dark:border-[#232B3B] hover:text-orange-500 cursor-pointer"><Pencil className="w-3.5 h-3.5" /></button>
                        <button onClick={() => handleDelete(m.member_id)} title="Delete" className="p-1.5 rounded-md border border-slate-200 dark:border-[#232B3B] hover:text-red-500 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Individual Member Profile Modal */}
      {profileData && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-white dark:bg-[#141821] border border-slate-200 dark:border-[#232B3B] p-6 max-h-[90vh] overflow-y-auto space-y-5">
            <div className="flex items-start justify-between">
              <div>
                <div className="text-xs font-mono text-orange-500">{profileData.member.member_code}</div>
                <h3 className="font-display text-xl font-bold">{profileData.member.full_name}</h3>
                <p className="text-xs text-slate-500 dark:text-[#94A3B8]">
                  {profileData.member.age} yrs · {profileData.member.gender} · {profileData.member.phone} · {profileData.member.address}
                </p>
              </div>
              <button onClick={() => setProfileData(null)} className="p-1.5 text-slate-400 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>

            <div>
              <h4 className="font-display text-sm font-semibold mb-2">Membership History</h4>
              <div className="space-y-1.5 text-xs">
                {profileData.memberships.map((ms) => (
                  <div key={ms.membership_id} className="flex justify-between py-1.5 border-b border-slate-200 dark:border-[#232B3B]">
                    <span>{ms.plan_name} (₹{ms.price})</span>
                    <span className="font-mono">{ms.start_date} → {ms.expiry_date} · {ms.status}</span>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h4 className="font-display text-sm font-semibold mb-2">Payment History</h4>
              <div className="space-y-1.5 text-xs">
                {profileData.payments.map((p) => (
                  <div key={p.payment_id} className="flex justify-between py-1.5 border-b border-slate-200 dark:border-[#232B3B]">
                    <span className="font-mono">{p.invoice_no} · {p.payment_method}</span>
                    <span className="font-mono font-semibold text-emerald-500">₹{p.amount} ({p.payment_date})</span>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h4 className="font-display text-sm font-semibold mb-2">Recent Attendance ({profileData.attendance.length} visits)</h4>
              <div className="space-y-1.5 text-xs">
                {profileData.attendance.map((a) => (
                  <div key={a.attendance_id} className="flex justify-between py-1.5 border-b border-slate-200 dark:border-[#232B3B]">
                    <span className="font-mono">{a.attendance_date}</span>
                    <span>{a.workout_zone} · {a.check_in_time.slice(11, 16)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create / Edit / Renew Modal */}
      {modalMode && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#141821] border border-slate-200 dark:border-[#232B3B] p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-lg font-bold">
                {modalMode === 'create' ? 'Register New Member' : modalMode === 'edit' ? 'Update Member' : 'Renew Membership'}
              </h3>
              <button onClick={() => setModalMode(null)} className="p-1.5 text-slate-400 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3.5">
              {modalMode !== 'renew' && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <input required placeholder="Full Name" value={fullName} onChange={(e) => setFullName(e.target.value)} className="rounded-lg bg-slate-50 dark:bg-[#0B0D12] border border-slate-300 dark:border-[#232B3B] px-3 py-2 text-sm" />
                    <input type="email" required placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} className="rounded-lg bg-slate-50 dark:bg-[#0B0D12] border border-slate-300 dark:border-[#232B3B] px-3 py-2 text-sm" />
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <input required placeholder="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} className="rounded-lg bg-slate-50 dark:bg-[#0B0D12] border border-slate-300 dark:border-[#232B3B] px-3 py-2 text-sm" />
                    <select value={gender} onChange={(e) => setGender(e.target.value as 'Male' | 'Female' | 'Other')} className="rounded-lg bg-slate-50 dark:bg-[#0B0D12] border border-slate-300 dark:border-[#232B3B] px-3 py-2 text-sm"><option>Male</option><option>Female</option><option>Other</option></select>
                    <input type="number" min={14} max={100} required value={age} onChange={(e) => setAge(Number(e.target.value))} className="rounded-lg bg-slate-50 dark:bg-[#0B0D12] border border-slate-300 dark:border-[#232B3B] px-3 py-2 text-sm" />
                  </div>
                  <input required placeholder="Address" value={address} onChange={(e) => setAddress(e.target.value)} className="w-full rounded-lg bg-slate-50 dark:bg-[#0B0D12] border border-slate-300 dark:border-[#232B3B] px-3 py-2 text-sm" />
                  <select value={trainerId} onChange={(e) => setTrainerId(e.target.value)} className="w-full rounded-lg bg-slate-50 dark:bg-[#0B0D12] border border-slate-300 dark:border-[#232B3B] px-3 py-2 text-sm">
                    <option value="">No Trainer Assigned</option>
                    {trainers.map((t) => <option key={t.trainer_id} value={t.trainer_id}>{t.full_name} ({t.specialty})</option>)}
                  </select>
                </>
              )}
              <div className="grid grid-cols-2 gap-3">
                <select value={planId} onChange={(e) => setPlanId(Number(e.target.value))} className="rounded-lg bg-slate-50 dark:bg-[#0B0D12] border border-slate-300 dark:border-[#232B3B] px-3 py-2 text-sm">
                  {plans.map((p) => <option key={p.plan_id} value={p.plan_id}>{p.plan_name} (₹{p.price})</option>)}
                </select>
                {modalMode === 'edit' ? (
                  <select value={status} onChange={(e) => setStatus(e.target.value as 'Active' | 'Expired' | 'Pending')} className="rounded-lg bg-slate-50 dark:bg-[#0B0D12] border border-slate-300 dark:border-[#232B3B] px-3 py-2 text-sm"><option>Active</option><option>Expired</option><option>Pending</option></select>
                ) : (
                  <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} className="rounded-lg bg-slate-50 dark:bg-[#0B0D12] border border-slate-300 dark:border-[#232B3B] px-3 py-2 text-sm"><option>UPI</option><option>Card</option><option>Cash</option><option>NetBanking</option></select>
                )}
              </div>
              {formError && <div className="text-xs text-red-500">{formError}</div>}
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalMode(null)} className="px-4 py-2 rounded-lg border border-slate-300 dark:border-[#232B3B] text-xs cursor-pointer">Cancel</button>
                <button type="submit" disabled={saving} className="px-5 py-2 rounded-lg bg-gradient-to-r from-orange-500 to-red-500 text-white text-xs font-semibold cursor-pointer">{saving ? 'Saving...' : 'Confirm'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
