import type {
  AdminUser,
  AttendanceRecord,
  DashboardData,
  DietPlanRecord,
  GlobalSearchResults,
  LandingData,
  MemberProfileData,
  MemberRecord,
  PaymentRecord,
  PlanRecord,
  ReportsData,
  TrainerRecord,
  WorkoutPlanRecord,
} from './types';

let authToken: string | null = null;

export function setAuthToken(token: string | null): void {
  authToken = token;
}

async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };

  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  const res = await fetch(path, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  getLandingData: () => apiRequest<LandingData>('/api/public/landing'),
  getAuthStatus: () => apiRequest<{ needsSetup: boolean; envOverrideActive: boolean }>('/api/auth/status'),
  setupAdmin: (payload: { username: string; full_name: string; email: string; password: string }) =>
    apiRequest<{ token: string; admin: AdminUser }>('/api/auth/setup', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  login: (username: string, password: string) =>
    apiRequest<{ token: string; admin: AdminUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),
  getDashboard: () => apiRequest<DashboardData>('/api/dashboard'),
  searchGlobal: (q: string) => apiRequest<GlobalSearchResults>(`/api/search?q=${encodeURIComponent(q)}`),
  getMembers: (search = '', status = 'all') =>
    apiRequest<{ members: MemberRecord[] }>(
      `/api/members?search=${encodeURIComponent(search)}&status=${encodeURIComponent(status)}`
    ),
  getMemberProfile: (id: number) => apiRequest<MemberProfileData>(`/api/members/${id}/profile`),
  createMember: (payload: Record<string, unknown>) =>
    apiRequest<{ member_id: number; member_code: string; invoice_no: string }>('/api/members', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateMember: (id: number, payload: Record<string, unknown>) =>
    apiRequest<{ message: string }>(`/api/members/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deleteMember: (id: number) => apiRequest<{ message: string }>(`/api/members/${id}`, { method: 'DELETE' }),
  getTrainers: () => apiRequest<{ trainers: TrainerRecord[] }>('/api/trainers'),
  createTrainer: (payload: Record<string, unknown>) =>
    apiRequest<{ trainer_id: number }>('/api/trainers', { method: 'POST', body: JSON.stringify(payload) }),
  updateTrainer: (id: number, payload: Record<string, unknown>) =>
    apiRequest<{ message: string }>(`/api/trainers/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  assignTrainer: (payload: { member_id: number; trainer_id: number; goal_notes: string }) =>
    apiRequest<{ message: string }>('/api/trainers/assign', { method: 'POST', body: JSON.stringify(payload) }),
  deleteTrainer: (id: number) => apiRequest<{ message: string }>(`/api/trainers/${id}`, { method: 'DELETE' }),
  getPlans: () => apiRequest<{ plans: PlanRecord[] }>('/api/plans'),
  renewPlan: (payload: { member_id: number; plan_id: number; payment_method: string; notes?: string }) =>
    apiRequest<{ invoice_no: string; new_expiry: string }>('/api/plans/renew', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getPayments: () =>
    apiRequest<{ payments: PaymentRecord[]; summary: { monthly: number; yearly: number; total: number } }>(
      '/api/payments'
    ),
  createPayment: (payload: Record<string, unknown>) =>
    apiRequest<{ invoice_no: string }>('/api/payments', { method: 'POST', body: JSON.stringify(payload) }),
  getAttendance: (date: string, memberCode = '') =>
    apiRequest<{ attendance: AttendanceRecord[]; date: string }>(
      `/api/attendance?date=${encodeURIComponent(date)}&member_code=${encodeURIComponent(memberCode)}`
    ),
  markAttendance: (payload: { member_id: number; workout_zone: string }) =>
    apiRequest<{ action: string; attendance_id: number }>('/api/attendance', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getWorkouts: () => apiRequest<{ workouts: WorkoutPlanRecord[] }>('/api/workouts'),
  createWorkout: (payload: Record<string, unknown>) =>
    apiRequest<{ workout_id: number }>('/api/workouts', { method: 'POST', body: JSON.stringify(payload) }),
  getDiets: () => apiRequest<{ diets: DietPlanRecord[] }>('/api/diets'),
  createDiet: (payload: Record<string, unknown>) =>
    apiRequest<{ diet_id: number }>('/api/diets', { method: 'POST', body: JSON.stringify(payload) }),
  markNotificationRead: (id: number) =>
    apiRequest<{ ok: boolean }>(`/api/notifications/${id}/read`, { method: 'POST' }),
  getReports: () => apiRequest<ReportsData>('/api/reports'),
};
