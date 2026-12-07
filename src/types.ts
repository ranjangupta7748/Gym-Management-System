export interface AdminUser {
  admin_id: number;
  username: string;
  full_name: string;
  role: string;
}

export interface LandingData {
  plans: PlanRecord[];
  trainers: {
    trainer_id: number;
    full_name: string;
    specialty: string;
    certification: string;
    experience_years: number;
    avatar_url: string | null;
  }[];
}

export interface DashboardKPIs {
  total_members: number;
  active_members: number;
  expired_members: number;
  active_trainers: number;
  today_checkins: number;
  monthly_revenue: number;
}

export interface NotificationItem {
  notification_id: number;
  member_id: number | null;
  title: string;
  message: string;
  type: 'Expiry' | 'Payment' | 'Reminder' | 'System';
  is_read: number;
  created_at: string;
}

export interface AuditLogItem {
  log_id: number;
  table_name: string;
  action_type: 'INSERT' | 'UPDATE' | 'DELETE';
  record_id: number;
  summary: string;
  performed_at: string;
}

export interface DashboardData {
  kpis: DashboardKPIs;
  revenueSeries: { billing_month: string; transaction_count: number; total_revenue: number; avg_ticket_size: number }[];
  registrationSeries: { join_month: string; member_count: number }[];
  attendanceSeries: { attendance_date: string; visit_count: number }[];
  planBreakdown: { plan_name: string; member_count: number; projected_value: number }[];
  recentMembers: { member_id: number; member_code: string; full_name: string; join_date: string; status: string }[];
  recentPayments: { invoice_no: string; amount: number; payment_method: string; payment_date: string; member_name: string }[];
  expiringSoon: { member_id: number; member_code: string; full_name: string; plan_name: string; expiry_date: string; days_remaining: number }[];
  recentAttendance: { member_code: string; member_name: string; attendance_date: string; check_in_time: string; workout_zone: string }[];
  notifications: NotificationItem[];
  auditTrail: AuditLogItem[];
}

export interface MemberRecord {
  member_id: number;
  member_code: string;
  full_name: string;
  age: number;
  gender: 'Male' | 'Female' | 'Other';
  phone: string;
  email: string;
  address: string;
  fitness_goal: string;
  status: 'Active' | 'Expired' | 'Pending';
  join_date: string;
  expiry_date: string;
  days_remaining: number;
  plan_id: number;
  plan_name: string;
  plan_price: number;
  duration_days: number;
  trainer_id: number | null;
  trainer_name: string;
}

export interface MemberProfileData {
  member: MemberRecord;
  memberships: {
    membership_id: number;
    plan_name: string;
    price: number;
    start_date: string;
    expiry_date: string;
    status: string;
  }[];
  payments: {
    payment_id: number;
    invoice_no: string;
    plan_name: string;
    amount: number;
    payment_method: string;
    payment_date: string;
    payment_status: string;
  }[];
  attendance: {
    attendance_id: number;
    attendance_date: string;
    check_in_time: string;
    check_out_time: string | null;
    workout_zone: string;
  }[];
}

export interface TrainerRecord {
  trainer_id: number;
  full_name: string;
  email: string;
  phone: string;
  specialty: string;
  certification: string;
  experience_years: number;
  monthly_salary: number;
  status: 'Active' | 'On Leave' | 'Inactive';
  hire_date: string;
  avatar_url: string | null;
  assigned_members: number;
  active_clients: number;
  attributed_revenue: number;
}

export interface PlanRecord {
  plan_id: number;
  plan_name: string;
  description: string;
  duration_months: number;
  duration_days: number;
  price: number;
  includes_pt: number;
  image_url: string | null;
  is_active: number;
  active_subscribers?: number;
  total_revenue?: number;
}

export interface PaymentRecord {
  payment_id: number;
  invoice_no: string;
  amount: number;
  payment_method: 'UPI' | 'Card' | 'Cash' | 'NetBanking';
  payment_date: string;
  payment_status: 'Completed' | 'Pending' | 'Refunded';
  notes: string | null;
  member_id: number;
  member_code: string;
  member_name: string;
  plan_id: number;
  plan_name: string;
}

export interface AttendanceRecord {
  attendance_id: number;
  attendance_date: string;
  check_in_time: string;
  check_out_time: string | null;
  workout_zone: string;
  duration_minutes: number;
  member_id: number;
  member_code: string;
  member_name: string;
  plan_name: string;
}

export interface WorkoutPlanRecord {
  workout_id: number;
  member_id: number;
  member_name: string;
  member_code: string;
  trainer_id: number | null;
  trainer_name: string;
  plan_title: string;
  day_of_week: string;
  exercises: string;
  duration_minutes: number;
  image_url: string | null;
}

export interface DietPlanRecord {
  diet_id: number;
  member_id: number;
  member_name: string;
  member_code: string;
  plan_title: string;
  meal_slot: string;
  food_items: string;
  calories: number;
  protein_grams: number;
}

export interface GlobalSearchResults {
  members: { member_id: number; member_code: string; full_name: string; phone: string; status: string }[];
  trainers: { trainer_id: number; full_name: string; specialty: string; phone: string }[];
  payments: { payment_id: number; invoice_no: string; amount: number; member_name: string }[];
}

export interface ReportsData {
  aggregates: {
    total_payments: number;
    total_revenue: number;
    avg_payment: number;
    max_payment: number;
    min_payment: number;
  };
  paymentMethodSummary: {
    payment_method: string;
    tx_count: number;
    total_amount: number;
    avg_amount: number;
  }[];
  aboveAverageMembers: {
    member_code: string;
    full_name: string;
    plan_name: string;
    amount: number;
  }[];
  neverAttendedMembers: {
    member_code: string;
    full_name: string;
    phone: string;
    status: string;
  }[];
  highestAttendanceMembers: {
    member_code: string;
    full_name: string;
    visit_count: number;
  }[];
  expiredMembersView: {
    member_code: string;
    full_name: string;
    phone: string;
    plan_name: string;
    expiry_date: string;
  }[];
  auditLogs: AuditLogItem[];
  mysqlScript: string;
}

export type NavSection =
  | 'dashboard'
  | 'members'
  | 'trainers'
  | 'plans'
  | 'payments'
  | 'attendance'
  | 'workouts'
  | 'diets'
  | 'reports';
