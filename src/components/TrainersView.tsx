import React, { useCallback, useEffect, useState } from 'react';
import { Pencil, Trash2, User, UserPlus, X } from 'lucide-react';
import { api } from '../api';
import type { MemberRecord, TrainerRecord } from '../types';

interface TrainersViewProps {
  openCreateModalSignal: number;
  onMutated: () => void;
}

export const TrainersView: React.FC<TrainersViewProps> = ({ openCreateModalSignal, onMutated }) => {
  const [trainers, setTrainers] = useState<TrainerRecord[]>([]);
  const [members, setMembers] = useState<MemberRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [assignMemberId, setAssignMemberId] = useState<number>(0);
  const [assignTrainerId, setAssignTrainerId] = useState<number>(0);
  const [assignGoal, setAssignGoal] = useState('Strength & Conditioning');
  const [assignMsg, setAssignMsg] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TrainerRecord | null>(null);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [specialty, setSpecialty] = useState('Strength & Conditioning');
  const [certification, setCertification] = useState('CSCS');
  const [experienceYears, setExperienceYears] = useState(4);
  const [monthlySalary, setMonthlySalary] = useState(40000);
  const [status, setStatus] = useState<'Active' | 'On Leave' | 'Inactive'>('Active');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [tRes, mRes] = await Promise.all([api.getTrainers(), api.getMembers()]);
      setTrainers(tRes.trainers);
      setMembers(mRes.members);
      if (mRes.members.length > 0 && assignMemberId === 0) setAssignMemberId(mRes.members[0].member_id);
      if (tRes.trainers.length > 0 && assignTrainerId === 0) setAssignTrainerId(tRes.trainers[0].trainer_id);
    } finally {
      setLoading(false);
    }
  }, [assignMemberId, assignTrainerId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (openCreateModalSignal > 0) {
      setEditing(null);
      setFullName('');
      setEmail('');
      setPhone('');
      setModalOpen(true);
    }
  }, [openCreateModalSignal]);

  const handleSaveTrainer = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      full_name: fullName,
      email,
      phone,
      specialty,
      certification,
      experience_years: Number(experienceYears),
      monthly_salary: Number(monthlySalary),
      status,
    };
    if (editing) await api.updateTrainer(editing.trainer_id, payload);
    else await api.createTrainer(payload);
    setModalOpen(false);
    await loadData();
    onMutated();
  };

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.assignTrainer({ member_id: assignMemberId, trainer_id: assignTrainerId, goal_notes: assignGoal });
    setAssignMsg('Trainer assignment saved in Trainer_Assignments.');
    await loadData();
    onMutated();
  };

  return (
    <div className="space-y-6">
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[0, 1, 2, 3].map((i) => <div key={i} className="h-64 rounded-xl bg-slate-200 dark:bg-[#141821] animate-pulse" />)}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {trainers.map((t) => (
            <div key={t.trainer_id} className="rounded-xl bg-white dark:bg-[#141821] border border-slate-200 dark:border-[#232B3B] overflow-hidden flex flex-col justify-between">
              <div>
                {t.avatar_url ? (
                  <img src={t.avatar_url} alt={t.full_name} referrerPolicy="no-referrer" className="w-full h-44 object-cover" />
                ) : (
                  <div className="w-full h-44 bg-slate-100 dark:bg-[#1C222E] flex items-center justify-center"><User className="w-8 h-8 text-slate-400" /></div>
                )}
                <div className="p-4">
                  <h3 className="font-display text-base font-bold">{t.full_name}</h3>
                  <p className="text-xs text-orange-500 font-medium">{t.specialty}</p>
                  <div className="mt-3 space-y-1.5 text-xs border-t border-slate-200 dark:border-[#232B3B] pt-3">
                    <div className="flex justify-between"><span className="text-slate-500">Cert</span><span className="font-mono">{t.certification}</span></div>
                    <div className="flex justify-between"><span className="text-slate-500">Experience</span><span className="font-mono">{t.experience_years} yrs</span></div>
                    <div className="flex justify-between"><span className="text-slate-500">Active Clients</span><span className="font-mono text-orange-500">{t.active_clients}</span></div>
                    <div className="flex justify-between"><span className="text-slate-500">Salary</span><span className="font-mono">₹{t.monthly_salary.toLocaleString('en-IN')}</span></div>
                  </div>
                </div>
              </div>
              <div className="px-4 py-3 border-t border-slate-200 dark:border-[#232B3B] flex items-center justify-between text-xs">
                <span className="text-slate-500 truncate">{t.phone}</span>
                <div className="flex gap-1.5">
                  <button
                    onClick={() => {
                      setEditing(t);
                      setFullName(t.full_name);
                      setEmail(t.email);
                      setPhone(t.phone);
                      setSpecialty(t.specialty);
                      setCertification(t.certification);
                      setExperienceYears(t.experience_years);
                      setMonthlySalary(t.monthly_salary);
                      setStatus(t.status);
                      setModalOpen(true);
                    }}
                    className="p-1.5 rounded-md border border-slate-200 dark:border-[#232B3B] cursor-pointer"
                  ><Pencil className="w-3.5 h-3.5" /></button>
                  <button
                    onClick={async () => {
                      await api.deleteTrainer(t.trainer_id);
                      await loadData();
                      onMutated();
                    }}
                    className="p-1.5 rounded-md border border-slate-200 dark:border-[#232B3B] text-red-500 cursor-pointer"
                  ><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Assign Trainer to Member */}
      <div className="rounded-xl bg-white dark:bg-[#141821] border border-slate-200 dark:border-[#232B3B] p-6">
        <h3 className="font-display text-lg font-bold mb-3">Assign Trainer to Member</h3>
        <form onSubmit={handleAssign} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-4">
            <label className="block text-xs text-slate-500 mb-1">Member</label>
            <select value={assignMemberId} onChange={(e) => setAssignMemberId(Number(e.target.value))} className="w-full rounded-lg bg-slate-50 dark:bg-[#0B0D12] border border-slate-300 dark:border-[#232B3B] px-3 py-2 text-sm">
              {members.map((m) => <option key={m.member_id} value={m.member_id}>{m.member_code} — {m.full_name}</option>)}
            </select>
          </div>
          <div className="md:col-span-3">
            <label className="block text-xs text-slate-500 mb-1">Trainer</label>
            <select value={assignTrainerId} onChange={(e) => setAssignTrainerId(Number(e.target.value))} className="w-full rounded-lg bg-slate-50 dark:bg-[#0B0D12] border border-slate-300 dark:border-[#232B3B] px-3 py-2 text-sm">
              {trainers.map((t) => <option key={t.trainer_id} value={t.trainer_id}>{t.full_name}</option>)}
            </select>
          </div>
          <div className="md:col-span-3">
            <label className="block text-xs text-slate-500 mb-1">Goal Notes</label>
            <input value={assignGoal} onChange={(e) => setAssignGoal(e.target.value)} className="w-full rounded-lg bg-slate-50 dark:bg-[#0B0D12] border border-slate-300 dark:border-[#232B3B] px-3 py-2 text-sm" />
          </div>
          <div className="md:col-span-2">
            <button type="submit" className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-gradient-to-r from-orange-500 to-red-500 text-white text-xs font-semibold py-2.5 px-4 cursor-pointer">
              <UserPlus className="w-3.5 h-3.5" /> Assign
            </button>
          </div>
        </form>
        {assignMsg && <div className="mt-3 text-xs text-emerald-500">{assignMsg}</div>}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#141821] border border-slate-200 dark:border-[#232B3B] p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-display text-lg font-bold">{editing ? 'Edit Trainer' : 'Add Trainer'}</h3>
              <button onClick={() => setModalOpen(false)} className="p-1.5 text-slate-400 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={handleSaveTrainer} className="space-y-3">
              <input required placeholder="Full Name" value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full rounded-lg bg-slate-50 dark:bg-[#0B0D12] border border-slate-300 dark:border-[#232B3B] px-3 py-2 text-sm" />
              <input type="email" required placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-lg bg-slate-50 dark:bg-[#0B0D12] border border-slate-300 dark:border-[#232B3B] px-3 py-2 text-sm" />
              <input required placeholder="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full rounded-lg bg-slate-50 dark:bg-[#0B0D12] border border-slate-300 dark:border-[#232B3B] px-3 py-2 text-sm" />
              <input required placeholder="Specialization" value={specialty} onChange={(e) => setSpecialty(e.target.value)} className="w-full rounded-lg bg-slate-50 dark:bg-[#0B0D12] border border-slate-300 dark:border-[#232B3B] px-3 py-2 text-sm" />
              <div className="grid grid-cols-3 gap-2">
                <input required placeholder="Cert" value={certification} onChange={(e) => setCertification(e.target.value)} className="rounded-lg bg-slate-50 dark:bg-[#0B0D12] border border-slate-300 dark:border-[#232B3B] px-3 py-2 text-sm" />
                <input type="number" required value={experienceYears} onChange={(e) => setExperienceYears(Number(e.target.value))} className="rounded-lg bg-slate-50 dark:bg-[#0B0D12] border border-slate-300 dark:border-[#232B3B] px-3 py-2 text-sm" />
                <input type="number" required value={monthlySalary} onChange={(e) => setMonthlySalary(Number(e.target.value))} className="rounded-lg bg-slate-50 dark:bg-[#0B0D12] border border-slate-300 dark:border-[#232B3B] px-3 py-2 text-sm" />
              </div>
              <button type="submit" className="w-full rounded-lg bg-gradient-to-r from-orange-500 to-red-500 text-white text-sm font-semibold py-2.5 cursor-pointer">Save Trainer</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
