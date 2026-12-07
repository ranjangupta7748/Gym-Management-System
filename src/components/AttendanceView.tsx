import React, { useCallback, useEffect, useState } from 'react';
import { LogIn, LogOut, Search } from 'lucide-react';
import { api } from '../api';
import type { AttendanceRecord, MemberRecord } from '../types';

interface AttendanceViewProps {
  onMutated: () => void;
}

export const AttendanceView: React.FC<AttendanceViewProps> = ({ onMutated }) => {
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [memberSearch, setMemberSearch] = useState('');
  const [logs, setLogs] = useState<AttendanceRecord[]>([]);
  const [members, setMembers] = useState<MemberRecord[]>([]);
  const [selectedMemberId, setSelectedMemberId] = useState(0);
  const [workoutZone, setWorkoutZone] = useState('Strength Floor');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    const [attRes, memRes] = await Promise.all([api.getAttendance(date, memberSearch), api.getMembers()]);
    setLogs(attRes.attendance);
    setMembers(memRes.members);
    if (memRes.members.length > 0 && selectedMemberId === 0) setSelectedMemberId(memRes.members[0].member_id);
  }, [date, memberSearch, selectedMemberId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCheckIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setError(null);
    try {
      const res = await api.markAttendance({ member_id: selectedMemberId, workout_zone: workoutZone });
      setFeedback(res.action === 'checked_in' ? 'Attendance marked for today.' : 'Member checked out.');
      await loadData();
      onMutated();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl bg-white dark:bg-[#141821] border border-slate-200 dark:border-[#232B3B] p-6">
        <h3 className="font-display text-lg font-bold mb-1">Mark Daily Attendance</h3>
        <p className="text-xs text-slate-500 dark:text-[#94A3B8] mb-4">
          SQL Trigger guards prevent duplicate daily attendance and block expired memberships automatically.
        </p>
        <form onSubmit={handleCheckIn} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-5">
            <select value={selectedMemberId} onChange={(e) => setSelectedMemberId(Number(e.target.value))} className="w-full rounded-lg bg-slate-50 dark:bg-[#0B0D12] border border-slate-300 dark:border-[#232B3B] px-3 py-2.5 text-sm">
              {members.map((m) => <option key={m.member_id} value={m.member_id}>{m.member_code} — {m.full_name} ({m.status})</option>)}
            </select>
          </div>
          <div className="md:col-span-4">
            <select value={workoutZone} onChange={(e) => setWorkoutZone(e.target.value)} className="w-full rounded-lg bg-slate-50 dark:bg-[#0B0D12] border border-slate-300 dark:border-[#232B3B] px-3 py-2.5 text-sm">
              <option>Strength Floor</option>
              <option>Power Racks</option>
              <option>Turf &amp; Conditioning</option>
              <option>HIIT Studio</option>
              <option>Olympic Platforms</option>
            </select>
          </div>
          <div className="md:col-span-3">
            <button type="submit" className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-orange-500 to-red-500 text-white text-sm font-semibold py-2.5 px-4 cursor-pointer">
              <LogIn className="w-4 h-4" /> Mark Check-In / Out
            </button>
          </div>
        </form>
        {feedback && <div className="mt-3 text-xs text-emerald-500">{feedback}</div>}
        {error && <div className="mt-3 text-xs text-red-500">{error}</div>}
      </div>

      <div className="rounded-xl bg-white dark:bg-[#141821] border border-slate-200 dark:border-[#232B3B] p-6">
        <div className="flex flex-col sm:flex-row justify-between gap-3 mb-4">
          <div className="relative max-w-xs w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="search"
              value={memberSearch}
              onChange={(e) => setMemberSearch(e.target.value)}
              placeholder="Search by Member ID (FZ-1001)..."
              className="w-full rounded-lg bg-slate-50 dark:bg-[#0B0D12] border border-slate-300 dark:border-[#232B3B] pl-9 pr-3 py-2 text-xs"
            />
          </div>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="rounded-lg bg-slate-50 dark:bg-[#0B0D12] border border-slate-300 dark:border-[#232B3B] px-3 py-2 text-xs font-mono" />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-[#232B3B] text-xs text-slate-500">
                <th className="py-2.5">Member ID</th><th className="py-2.5">Name</th><th className="py-2.5">Date</th><th className="py-2.5">Zone</th><th className="py-2.5">Check In</th><th className="py-2.5">Check Out</th><th className="py-2.5 text-right">Duration</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70 dark:divide-[#232B3B]/70">
              {logs.map((row) => (
                <tr key={row.attendance_id}>
                  <td className="py-3 font-mono text-xs">{row.member_code}</td>
                  <td className="py-3 font-medium">{row.member_name}</td>
                  <td className="py-3 font-mono text-xs">{row.attendance_date}</td>
                  <td className="py-3">{row.workout_zone}</td>
                  <td className="py-3 font-mono text-xs">{row.check_in_time.slice(11, 19)}</td>
                  <td className="py-3 font-mono text-xs">
                    {row.check_out_time ? row.check_out_time.slice(11, 19) : (
                      <button
                        onClick={async () => {
                          await api.markAttendance({ member_id: row.member_id, workout_zone: row.workout_zone });
                          await loadData();
                          onMutated();
                        }}
                        className="text-orange-500 inline-flex items-center gap-1 font-sans cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" /> Check Out
                      </button>
                    )}
                  </td>
                  <td className="py-3 text-right font-mono text-xs">{Math.max(0, row.duration_minutes)} min</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
