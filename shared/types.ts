// ─── Leave Type ──────────────────────────────────────────────

export const LEAVE_TYPES = [
  'vacation',
  'personal',
  'sick',
  'unpaid',
  'compensatory',
  'other',
] as const;

export type LeaveType = (typeof LEAVE_TYPES)[number];

export type LeaveDuration = 
  | 'full' 
  | 'morning' 
  | 'afternoon'
  | 'afternoon_full'
  | 'full_morning'
  | 'afternoon_morning';

// ─── Employee ────────────────────────────────────────────────

export interface Employee {
  id: number;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateEmployeeRequest {
  name: string;
}

export interface UpdateEmployeeRequest {
  name?: string;
}

// ─── Event ───────────────────────────────────────────────────

export interface Event {
  id: number;
  kind?: 'daily-meeting'; // Read-only calendar projection, separate from leave records.
  employeeId: number;
  employeeName: string;
  leaveType: LeaveType;
  leaveDuration?: LeaveDuration;
  date?: string; // Legacy single-day field (backward compat)
  startDate: string;
  endDate: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateEventRequest {
  employeeId: number;
  leaveType: LeaveType;
  leaveDuration?: LeaveDuration;
  startDate: string;
  endDate: string;
  description?: string;
}

export interface UpdateEventRequest {
  employeeId?: number;
  leaveType?: LeaveType;
  leaveDuration?: LeaveDuration;
  startDate?: string;
  endDate?: string;
  description?: string;
}

// ─── Holiday ─────────────────────────────────────────────────

export type HolidayType = 'public' | 'religious' | 'substitution';

export interface Holiday {
  date: string;
  name: string;
  type: HolidayType;
}

export interface CompanyHoliday {
  id: number;
  name: string;
  date: string;
  description?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateCompanyHolidayInput {
  name: string;
  date: string;
  description?: string;
}

export interface UpdateCompanyHolidayInput {
  name?: string;
  date?: string;
  description?: string;
}

// ─── Cronjob ─────────────────────────────────────────────────

export type NotificationType = 'daily' | 'weekly';
export type WeeklyScope = 'current' | 'next';

export interface CronjobConfig {
  id: number;
  name: string;
  enabled: boolean;
  daily_leader_enabled?: boolean;
  schedule_time: string;
  webhook_url: string;
  /** When webhook_url was last set to a new value (ISO). */
  webhook_url_updated_at: string;
  notification_days: number;
  notification_type: NotificationType;
  weekly_days?: number[];
  weekly_scope?: WeeklyScope;
  created_at: string;
  updated_at: string;
}

export interface DailyLeaderAssignment {
  weekStart: string;
  date: string;
  employeeId: number;
  employeeName: string;
}

/** Inclusive date range with no daily meeting: nothing is sent and no turn is used. */
export interface DailyPausePeriod {
  startDate: string;
  endDate: string;
}

export interface DailyRotationSettings {
  /** @deprecated Rotation is always active; retained for older clients. */
  enabled: boolean;
  notificationEnabled: boolean;
  notificationTime: string;
  startWeek: string;
  employeeOrder: number[];
  skippedEmployeeIds: number[];
  pausedPeriods: DailyPausePeriod[];
  currentWeekStart: string;
  currentLeaderEmployeeId: number | null;
  nextWeekStart: string;
  nextLeaderEmployeeId: number | null;
  employees: Employee[];
  preview: DailyLeaderAssignment[];
}

export type DailyRotationUpdate = Partial<Pick<DailyRotationSettings,
  'enabled' | 'notificationEnabled' | 'notificationTime' | 'startWeek' | 'employeeOrder' | 'skippedEmployeeIds' | 'pausedPeriods'>> & { currentLeaderEmployeeId?: number; nextLeaderEmployeeId?: number };

// ─── API Response ────────────────────────────────────────────

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface EventNotificationResult {
  sent: number;
  failed: number;
  alreadyClaimed: number;
  total: number;
}
