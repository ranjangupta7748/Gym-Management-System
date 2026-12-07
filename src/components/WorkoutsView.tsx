import React, { useEffect, useState } from 'react';
import { Calculator } from 'lucide-react';
import { api } from '../api';
import type { MemberRecord, TrainerRecord, WorkoutPlanRecord } from '../types';

export const WorkoutsView: React.FC = () => {
  const [workouts, setWorkouts] = useState<WorkoutPlanRecord[]>([]);
  const [members, setMembers] = useState<MemberRecord[]>([]);
  const [trainers, setTrainers] = useState<TrainerRecord[]>([]);

  // BMI Calculator State
  const [weightKg, setWeightKg] = useState('72');
  const [heightCm, setHeightCm] = useState('175');

  // New Workout Form
  const [memberId, setMemberId] = useState(0);
  const [trainerId, setTrainerId] = useState('');
  const [planTitle, setPlanTitle] = useState('');
  const [dayOfWeek, setDayOfWeek] = useState('Monday');
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [exercises, setExercises] = useState('');

  const loadAll = async () => {
    const [wRes, mRes, tRes] = await Promise.all([api.getWorkouts(), api.getMembers(), api.getTrainers()]);
    setWorkouts(wRes.workouts);
    setMembers(mRes.members);
    setTrainers(tRes.trainers);
    if (mRes.members.length > 0 && memberId === 0) setMemberId(mRes.members[0].member_id);
  };

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const w = parseFloat(weightKg);
  const h = parseFloat(heightCm) / 100;
  const bmi = w > 0 && h > 0 ? +(w / (h * h)).toFixed(1) : null;
  const bmiCategory =
    bmi === null ? '' : bmi < 18.5 ? 'Underweight' : bmi < 25 ? 'Normal Weight' : bmi < 30 ? 'Overweight' : 'Obese';

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.createWorkout({
      member_id: memberId,
      trainer_id: trainerId ? Number(trainerId) : null,
      plan_title: planTitle,
      day_of_week: dayOfWeek,
      duration_minutes: Number(durationMinutes),
      exercises,
      image_url:
        dayOfWeek === 'Tuesday' || dayOfWeek === 'Saturday'
          ? '/src/assets/images/fitzone_workout_cardio_1796663402565.jpg'
          : '/src/assets/images/fitzone_workout_strength_1796663403023.jpg',
    });
    setPlanTitle('');
    setExercises('');
    await loadAll();
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* BMI Calculator */}
        <div className="lg:col-span-5 rounded-xl bg-white dark:bg-[#141821] border border-slate-200 dark:border-[#232B3B] p-6">
          <div className="flex items-center gap-2 mb-4">
            <Calculator className="w-5 h-5 text-orange-500" />
            <h3 className="font-display text-lg font-bold">BMI Calculator</h3>
          </div>
          <div className="space-y-3">
            <div>
              <label className="block text-xs text-slate-500 mb-1">Weight (kg)</label>
              <input type="number" value={weightKg} onChange={(e) => setWeightKg(e.target.value)} className="w-full rounded-lg bg-slate-50 dark:bg-[#0B0D12] border border-slate-300 dark:border-[#232B3B] px-3 py-2 text-sm font-mono" />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">Height (cm)</label>
              <input type="number" value={heightCm} onChange={(e) => setHeightCm(e.target.value)} className="w-full rounded-lg bg-slate-50 dark:bg-[#0B0D12] border border-slate-300 dark:border-[#232B3B] px-3 py-2 text-sm font-mono" />
            </div>
            {bmi !== null && (
              <div className="mt-4 pt-4 border-t border-slate-200 dark:border-[#232B3B] flex items-center justify-between">
                <div>
                  <div className="text-xs text-slate-500">Body Mass Index</div>
                  <div className="font-display text-3xl font-bold text-orange-500 tabular-nums">{bmi}</div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-slate-500">Classification</div>
                  <div className="font-semibold text-sm">{bmiCategory}</div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Weekly Workout Planner Form */}
        <div className="lg:col-span-7 rounded-xl bg-white dark:bg-[#141821] border border-slate-200 dark:border-[#232B3B] p-6">
          <h3 className="font-display text-lg font-bold mb-4">Create Weekly Workout Schedule</h3>
          <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <select value={memberId} onChange={(e) => setMemberId(Number(e.target.value))} className="rounded-lg bg-slate-50 dark:bg-[#0B0D12] border border-slate-300 dark:border-[#232B3B] px-3 py-2 text-sm">
              {members.map((m) => <option key={m.member_id} value={m.member_id}>{m.member_code} — {m.full_name}</option>)}
            </select>
            <select value={trainerId} onChange={(e) => setTrainerId(e.target.value)} className="rounded-lg bg-slate-50 dark:bg-[#0B0D12] border border-slate-300 dark:border-[#232B3B] px-3 py-2 text-sm">
              <option value="">Self-Guided</option>
              {trainers.map((t) => <option key={t.trainer_id} value={t.trainer_id}>{t.full_name}</option>)}
            </select>
            <input required placeholder="Workout Title (e.g. Push Day Hypertrophy)" value={planTitle} onChange={(e) => setPlanTitle(e.target.value)} className="rounded-lg bg-slate-50 dark:bg-[#0B0D12] border border-slate-300 dark:border-[#232B3B] px-3 py-2 text-sm" />
            <div className="grid grid-cols-2 gap-2">
              <select value={dayOfWeek} onChange={(e) => setDayOfWeek(e.target.value)} className="rounded-lg bg-slate-50 dark:bg-[#0B0D12] border border-slate-300 dark:border-[#232B3B] px-3 py-2 text-sm">
                {['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'].map((d) => <option key={d}>{d}</option>)}
              </select>
              <input type="number" min={15} max={240} value={durationMinutes} onChange={(e) => setDurationMinutes(Number(e.target.value))} className="rounded-lg bg-slate-50 dark:bg-[#0B0D12] border border-slate-300 dark:border-[#232B3B] px-3 py-2 text-sm" />
            </div>
            <textarea required rows={2} placeholder="Exercises, sets & reps..." value={exercises} onChange={(e) => setExercises(e.target.value)} className="sm:col-span-2 rounded-lg bg-slate-50 dark:bg-[#0B0D12] border border-slate-300 dark:border-[#232B3B] px-3 py-2 text-sm" />
            <button type="submit" className="sm:col-span-2 rounded-lg bg-gradient-to-r from-orange-500 to-red-500 text-white text-sm font-semibold py-2.5 cursor-pointer">Save Workout Schedule</button>
          </form>
        </div>
      </div>

      {/* Workout Cards with Photography */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {workouts.map((wk) => (
          <div key={wk.workout_id} className="rounded-xl bg-white dark:bg-[#141821] border border-slate-200 dark:border-[#232B3B] overflow-hidden">
            {wk.image_url && (
              <img src={wk.image_url} alt={wk.plan_title} referrerPolicy="no-referrer" className="w-full h-44 object-cover" />
            )}
            <div className="p-5">
              <div className="text-xs font-mono text-orange-500">{wk.day_of_week} · {wk.duration_minutes} min</div>
              <h4 className="font-display text-lg font-bold mt-1">{wk.plan_title}</h4>
              <div className="text-xs text-slate-500 dark:text-[#94A3B8] mt-0.5">
                {wk.member_name} ({wk.member_code}) · Coach: {wk.trainer_name}
              </div>
              <p className="text-xs text-slate-600 dark:text-[#CBD5E1] mt-3 leading-relaxed">{wk.exercises}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
