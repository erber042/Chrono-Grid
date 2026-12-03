export interface BreakItem {
  id: string;
  start: string;
  end: string;
}

export interface DayData {
  id: string;
  name: string;
  shortName: string;
  isWeekend: boolean;
  vacation: boolean;
  startTime: string;
  endTime: string;
  isManualEnd: boolean;
  windowStart: string;
  windowEnd: string;
  breaks: BreakItem[];
}

export type TimeDisplayFormat = 'decimal' | 'hours-minutes';

export interface TrackerConfig {
  baseWeeklyTarget: number;
  overtimeTarget: number;
  timeDisplayFormat: TimeDisplayFormat;
}

export interface WeekSummary {
  weekdayVacationCount: number;
  vacationReductionHours: number;
  netWeeklyTargetHours: number;
  totalWorkedMinutes: number;
  totalWorkedHours: number;
  remainingHours: number;
  balanceHours: number;
  balanceMinutes: number;
  completedWorkdaysCount: number;
  activeWorkdaysCount: number;
  progressPercent: number;
}

export type ActiveTab = 'dashboard' | 'weekplan';

export interface PunchState {
  dateKey: string; // YYYY-MM-DD
  dayId: string;   // 'mo'..'so'
  checkedInAt: string | null;
  checkedOutAt: string | null;
}

export interface ResetTemplate {
  savedAt: string; // ISO timestamp
  config: TrackerConfig;
  days: DayData[];
}

export type WeekKey = string; // ISO-8601 week key: YYYY-Www (e.g. 2026-W49)

export interface WeekRecord {
  weekKey: WeekKey;
  baseWeeklyTarget: number;
  overtimeTarget: number;
  days: DayData[];
  updatedAt?: string;
}

export interface UserSettingsData {
  ownerId: string;
  displayName: string;
  email: string;
  defaultConfig: TrackerConfig;
  punchState: PunchState | null;
  resetTemplate: ResetTemplate | null;
}

export type SyncStatus = 'idle' | 'saving' | 'saved' | 'unsaved' | 'local' | 'error';

export type AuthMode = 'loading' | 'signed-out' | 'signed-in' | 'guest';
