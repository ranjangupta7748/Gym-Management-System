import React, { useEffect, useState } from 'react';
import { api } from '../api';
import type { DietPlanRecord, MemberRecord } from '../types';

export const DietsView: React.FC = () => {
  const [diets, setDiets] = useState<DietPlanRecord[]>([]);
  const [members, setMembers] = useState<MemberRecord[]>([]);
  const [memberId, setMemberId] = useState(0);
  const [planTitle, setPlanTitle] = useState('Lean Muscle Nutrition');
  const [mealSlot, setMealSlot] = useState('Breakfast');
  const [calories, setCalories] = useState(550);
  const [proteinGrams, setProteinGrams] = useState(40);
  const [foodItems, setFoodItems] = useState('');

  const loadAll = async () => {
    const [dRes, mRes] = await Promise.all([api.getDiets(), api.getMembers()]);
    setDiets(dRes.diets);
    setMembers(mRes.members);
    if (mRes.members.length > 0 && memberId === 0) setMemberId(mRes.members[0].member_id);
  };

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.createDiet({
      member_id: memberId,
      plan_title: planTitle,
      meal_slot: mealSlot,
      calories: Number(calories),
      protein_grams: Number(proteinGrams),
      food_items: foodItems,
    });
    setFoodItems('');
    await loadAll();
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl bg-white dark:bg-[#141821] border border-slate-200 dark:border-[#232B3B] p-6">
        <h3 className="font-display text-lg font-bold mb-4">Add Daily Diet Plan</h3>
        <form onSubmit={handleAdd} className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-3">
            <select value={memberId} onChange={(e) => setMemberId(Number(e.target.value))} className="w-full rounded-lg bg-slate-50 dark:bg-[#0B0D12] border border-slate-300 dark:border-[#232B3B] px-3 py-2 text-sm">
              {members.map((m) => <option key={m.member_id} value={m.member_id}>{m.member_code} — {m.full_name}</option>)}
            </select>
          </div>
          <div className="md:col-span-3">
            <input required value={planTitle} onChange={(e) => setPlanTitle(e.target.value)} placeholder="Diet Plan Title" className="w-full rounded-lg bg-slate-50 dark:bg-[#0B0D12] border border-slate-300 dark:border-[#232B3B] px-3 py-2 text-sm" />
          </div>
          <div className="md:col-span-2">
            <select value={mealSlot} onChange={(e) => setMealSlot(e.target.value)} className="w-full rounded-lg bg-slate-50 dark:bg-[#0B0D12] border border-slate-300 dark:border-[#232B3B] px-3 py-2 text-sm">
              {['Breakfast','Lunch','Pre-Workout','Post-Workout','Dinner'].map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div className="md:col-span-2">
            <input type="number" min={50} required value={calories} onChange={(e) => setCalories(Number(e.target.value))} placeholder="Calories" className="w-full rounded-lg bg-slate-50 dark:bg-[#0B0D12] border border-slate-300 dark:border-[#232B3B] px-3 py-2 text-sm" />
          </div>
          <div className="md:col-span-2">
            <input type="number" min={0} required value={proteinGrams} onChange={(e) => setProteinGrams(Number(e.target.value))} placeholder="Protein (g)" className="w-full rounded-lg bg-slate-50 dark:bg-[#0B0D12] border border-slate-300 dark:border-[#232B3B] px-3 py-2 text-sm" />
          </div>
          <div className="md:col-span-10">
            <input required value={foodItems} onChange={(e) => setFoodItems(e.target.value)} placeholder="Meal foods and portions..." className="w-full rounded-lg bg-slate-50 dark:bg-[#0B0D12] border border-slate-300 dark:border-[#232B3B] px-3 py-2 text-sm" />
          </div>
          <div className="md:col-span-2">
            <button type="submit" className="w-full rounded-lg bg-gradient-to-r from-orange-500 to-red-500 text-white text-sm font-semibold py-2 cursor-pointer">Add Meal</button>
          </div>
        </form>
      </div>

      <div className="rounded-xl bg-white dark:bg-[#141821] border border-slate-200 dark:border-[#232B3B] p-6 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 dark:border-[#232B3B] text-xs text-slate-500">
              <th className="py-2.5">Member</th><th className="py-2.5">Plan</th><th className="py-2.5">Meal</th><th className="py-2.5">Food Items</th><th className="py-2.5 text-right">Calories</th><th className="py-2.5 text-right">Protein</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200/70 dark:divide-[#232B3B]/70">
            {diets.map((d) => (
              <tr key={d.diet_id}>
                <td className="py-3 font-medium">{d.member_name} <span className="font-mono text-xs text-slate-500">({d.member_code})</span></td>
                <td className="py-3">{d.plan_title}</td>
                <td className="py-3 text-orange-500 font-medium">{d.meal_slot}</td>
                <td className="py-3 text-slate-600 dark:text-[#CBD5E1]">{d.food_items}</td>
                <td className="py-3 text-right font-mono">{d.calories} kcal</td>
                <td className="py-3 text-right font-mono font-semibold text-emerald-500">{d.protein_grams} g</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
