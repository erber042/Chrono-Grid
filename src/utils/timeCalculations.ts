import { BreakItem, DayData, TimeDisplayFormat, TrackerConfig, WeekKey, WeekSummary } from '../types';

export const DEFAULT_WINDOW_START = '06:00';
export const DEFAULT_WINDOW_END = '18:00';

export const DEFAULT_DAY_TEMPLATES: Omit<DayData, 'breaks'>[] = [
  { id: 'mo', name: 'Montag', shortName: 'Mo', isWeekend: false, vacation: false, startTime: '07:00', endTime: '15:30', isManualEnd: false, windowStart: DEFAULT_WINDOW_START, windowEnd: DEFAULT_WINDOW_END },
  { id: 'di', name: 'Dienstag', shortName: 'Di', isWeekend: false, vacation: false, startTime: '07:00', endTime: '15:30', isManualEnd: false, windowStart: DEFAULT_WINDOW_START, windowEnd: DEFAULT_WINDOW_END },
  { id: 'mi', name: 'Mittwoch', shortName: 'Mi', isWeekend: false, vacation: false, startTime: '07:00', endTime: '15:30', isManualEnd: false, windowStart: DEFAULT_WINDOW_START, windowEnd: DEFAULT_WINDOW_END },
  { id: 'do', name: 'Donnerstag', shortName: 'Do', isWeekend: false, vacation: false, startTime: '07:00', endTime: '15:30', isManualEnd: false, windowStart: DEFAULT_WINDOW_START, windowEnd: DEFAULT_WINDOW_END },
  { id: 'fr', name: 'Freitag', shortName: 'Fr', isWeekend: false, vacation: false, startTime: '07:00', endTime: '15:30', isManualEnd: false, windowStart: DEFAULT_WINDOW_START, windowEnd: DEFAULT_WINDOW_END },
  { id: 'sa', name: 'Samstag', shortName: 'Sa', isWeekend: true, vacation: true, startTime: '08:00', endTime: '12:00', isManualEnd: false, windowStart: DEFAULT_WINDOW_START, windowEnd: DEFAULT_WINDOW_END },
  { id: 'so', name: 'Sonntag', shortName: 'So', isWeekend: true, vacation: true, startTime: '08:00', endTime: '12:00', isManualEnd: false, windowStart: DEFAULT_WINDOW_START, windowEnd: DEFAULT_WINDOW_END },
];

export const DEFAULT_CONFIG: TrackerConfig = {
  baseWeeklyTarget: 40,
  overtimeTarget: 0,
  timeDisplayFormat: 'decimal',
};

export const createDefaultBreaks = (): BreakItem[] => [
  { id: 'b1', start: '09:00', end: '09:15' },
  { id: 'b2', start: '12:30', end: '13:00' },
];

export const createDefaultDays = (): DayData[] => {
  return DEFAULT_DAY_TEMPLATES.map((tpl) => ({
    ...tpl,
    breaks: createDefaultBreaks(),
  }));
};

export function cloneDays(list: DayData[]): DayData[] {
  return list.map((d) => ({
    ...d,
    breaks: d.breaks.map((b) => ({ ...b })),
  }));
}

const CANONICAL_TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;
export const WEEK_KEY_REGEX = /^[0-9]{4}-W(0[1-9]|[1-4][0-9]|5[0-3])$/;

export function isValidCanonicalTime(value: unknown): value is string {
  return typeof value === 'string' && CANONICAL_TIME_REGEX.test(value);
}

export function isValidWeekKey(value: unknown): value is WeekKey {
  return typeof value === 'string' && WEEK_KEY_REGEX.test(value);
}

export function sanitizeConfigForStorage(raw?: Partial<TrackerConfig> | null): TrackerConfig {
  const baseRaw = Number(raw?.baseWeeklyTarget);
  const overtimeRaw = Number(raw?.overtimeTarget);
  const baseWeeklyTarget = Number.isFinite(baseRaw) ? Math.min(168, Math.max(0, Math.round(baseRaw * 100) / 100)) : 40;
  const overtimeTarget = Number.isFinite(overtimeRaw) ? Math.min(100, Math.max(-100, Math.round(overtimeRaw * 100) / 100)) : 0;
  const timeDisplayFormat: TimeDisplayFormat =
    raw?.timeDisplayFormat === 'hours-minutes' ? 'hours-minutes' : 'decimal';
  return { baseWeeklyTarget, overtimeTarget, timeDisplayFormat };
}

/**
 * Normalizes and strictly sanitizes a 7-day array for both state and Firestore storage.
 * Preserves intentionally empty `breaks: []` arrays (fixes bug where deleted breaks reappeared on reload).
 */
export function sanitizeDaysForStorage(rawDays?: unknown): DayData[] {
  const defaults = createDefaultDays();
  if (!Array.isArray(rawDays)) return defaults;

  return defaults.map((defDay, idx) => {
    const matchById = rawDays.find(
      (item): item is Record<string, unknown> =>
        Boolean(item) && typeof item === 'object' && (item as Record<string, unknown>).id === defDay.id
    );
    const candidate =
      matchById ||
      (rawDays[idx] && typeof rawDays[idx] === 'object'
        ? (rawDays[idx] as Record<string, unknown>)
        : undefined);

    if (!candidate) {
      return defDay;
    }

    let normalizedBreaks: BreakItem[];
    if (Array.isArray(candidate.breaks)) {
      normalizedBreaks = candidate.breaks
        .filter((b): b is Record<string, unknown> => Boolean(b) && typeof b === 'object')
        .slice(0, 20)
        .map((b, bIdx) => {
          const rawId = typeof b.id === 'string' ? b.id.trim().slice(0, 64) : '';
          return {
            id: rawId || `b_${defDay.id}_${bIdx}`,
            start: isValidCanonicalTime(b.start) ? b.start : '09:00',
            end: isValidCanonicalTime(b.end) ? b.end : '09:15',
          };
        });
    } else {
      normalizedBreaks = createDefaultBreaks();
    }

    return {
      id: defDay.id,
      name: defDay.name,
      shortName: defDay.shortName,
      isWeekend: defDay.isWeekend,
      vacation: typeof candidate.vacation === 'boolean' ? candidate.vacation : defDay.vacation,
      startTime: isValidCanonicalTime(candidate.startTime) ? candidate.startTime : defDay.startTime,
      endTime: isValidCanonicalTime(candidate.endTime) ? candidate.endTime : defDay.endTime,
      isManualEnd: typeof candidate.isManualEnd === 'boolean' ? candidate.isManualEnd : false,
      windowStart: isValidCanonicalTime(candidate.windowStart) ? candidate.windowStart : defDay.windowStart,
      windowEnd: isValidCanonicalTime(candidate.windowEnd) ? candidate.windowEnd : defDay.windowEnd,
      breaks: normalizedBreaks,
    };
  });
}

// ---------------------------------------------------------------------------
// ISO-8601 Calendar Week Helpers (Local Time, DST-Safe)
// ---------------------------------------------------------------------------

/**
 * Returns the ISO-8601 week key "YYYY-Www" (Monday = first day of week) for a local Date.
 */
export function getIsoWeekKey(date: Date = new Date()): WeekKey {
  // Work in UTC using the local calendar Y/M/D to avoid DST midnight shifts
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7; // Mon=1 .. Sun=7
  d.setUTCDate(d.getUTCDate() + 4 - dayNum); // Nearest Thursday determines ISO week-year
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

/**
 * Returns a local Date (at 12:00 noon to avoid DST edge cases) representing Monday of the ISO week.
 */
export function getMondayOfIsoWeek(weekKey: WeekKey): Date {
  if (!isValidWeekKey(weekKey)) {
    return getMondayOfIsoWeek(getIsoWeekKey(new Date()));
  }
  const [yearStr, weekPart] = weekKey.split('-W');
  const year = Number(yearStr);
  const week = Number(weekPart);

  // Jan 4 is always in ISO week 1
  const jan4 = new Date(Date.UTC(year, 0, 4));
  const jan4Day = jan4.getUTCDay() || 7;
  const mondayWeek1Utc = new Date(jan4.getTime() - (jan4Day - 1) * 86400000);
  const targetMondayUtc = new Date(mondayWeek1Utc.getTime() + (week - 1) * 7 * 86400000);

  return new Date(
    targetMondayUtc.getUTCFullYear(),
    targetMondayUtc.getUTCMonth(),
    targetMondayUtc.getUTCDate(),
    12,
    0,
    0,
    0
  );
}

/**
 * Returns all 7 local Dates (Monday .. Sunday) for the given ISO week.
 */
export function getWeekDates(weekKey: WeekKey): Date[] {
  const monday = getMondayOfIsoWeek(weekKey);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i, 12, 0, 0, 0);
    return d;
  });
}

/**
 * Shifts an ISO week key by deltaWeeks (-1 = previous week, +1 = next week), handling 52/53-week years.
 */
export function shiftIsoWeek(weekKey: WeekKey, deltaWeeks: number): WeekKey {
  const monday = getMondayOfIsoWeek(weekKey);
  const shifted = new Date(
    monday.getFullYear(),
    monday.getMonth(),
    monday.getDate() + deltaWeeks * 7,
    12,
    0,
    0,
    0
  );
  return getIsoWeekKey(shifted);
}

/**
 * Parses a "YYYY-MM-DD" HTML date input value into its ISO week key.
 */
export function parseDateInputToIsoWeek(dateInput: string): WeekKey | null {
  const match = (dateInput || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  if (y < 1970 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return null;
  const local = new Date(y, m - 1, d, 12, 0, 0, 0);
  if (local.getFullYear() !== y || local.getMonth() !== m - 1 || local.getDate() !== d) {
    return null;
  }
  return getIsoWeekKey(local);
}

export function formatShortDayDate(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(date.getDate())}.${pad(date.getMonth() + 1)}.`;
}

export function formatWeekRangeLabel(weekKey: WeekKey): {
  kwNumber: number;
  year: number;
  kwLabel: string;
  rangeLabel: string;
  mondayDateKey: string;
} {
  const dates = getWeekDates(weekKey);
  const mon = dates[0];
  const sun = dates[6];
  const pad = (n: number) => String(n).padStart(2, '0');
  const [yearStr, weekPart] = weekKey.split('-W');
  const kwNumber = Number(weekPart);
  const year = Number(yearStr);

  const monStr =
    mon.getFullYear() !== sun.getFullYear()
      ? `${pad(mon.getDate())}.${pad(mon.getMonth() + 1)}.${mon.getFullYear()}`
      : `${pad(mon.getDate())}.${pad(mon.getMonth() + 1)}.`;
  const sunStr = `${pad(sun.getDate())}.${pad(sun.getMonth() + 1)}.${sun.getFullYear()}`;

  return {
    kwNumber,
    year,
    kwLabel: `KW ${String(kwNumber).padStart(2, '0')}`,
    rangeLabel: `${monStr} – ${sunStr}`,
    mondayDateKey: getLocalDateKey(mon),
  };
}

// ---------------------------------------------------------------------------
// Time Parsing & Calculations
// ---------------------------------------------------------------------------

export function timeToMinutes(t: string | undefined): number {
  if (!t) return 0;
  const parts = t.split(':');
  if (parts.length < 2) return 0;
  const h = Number(parts[0]) || 0;
  const m = Number(parts[1]) || 0;
  return h * 60 + m;
}

export function minutesToTime(m: number): string {
  const rounded = Math.round(m);
  const positive = ((rounded % 1440) + 1440) % 1440;
  const h = Math.floor(positive / 60);
  const min = positive % 60;
  return `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
}

export function parseFlexibleTimeInput(raw: string, strictComplete = false): string | null {
  const trimmed = (raw || '').trim();
  if (!trimmed) return null;

  const sepMatch = trimmed.match(/^(\d{1,2})\s*[:.,\-\s]\s*(\d{1,2})$/);
  if (sepMatch) {
    if (strictComplete && sepMatch[2].length < 2) {
      return null;
    }
    const h = Number(sepMatch[1]);
    const m = Number(sepMatch[2]);
    if (h >= 0 && h <= 23 && m >= 0 && m <= 59) {
      return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    }
    return null;
  }

  if (/^\d{1,4}$/.test(trimmed)) {
    if (trimmed.length === 4) {
      const h = Number(trimmed.slice(0, 2));
      const m = Number(trimmed.slice(2, 4));
      if (h >= 0 && h <= 23 && m >= 0 && m <= 59) {
        return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
      }
      return null;
    }
    if (strictComplete) {
      return null;
    }
    if (trimmed.length === 3) {
      const h = Number(trimmed.slice(0, 1));
      const m = Number(trimmed.slice(1, 3));
      if (h >= 0 && h <= 23 && m >= 0 && m <= 59) {
        return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
      }
      return null;
    }
    const h = Number(trimmed);
    if (h >= 0 && h <= 23) {
      return `${String(h).padStart(2, '0')}:00`;
    }
  }

  return null;
}

export function stepTimeString(timeStr: string, deltaMinutes: number): string {
  const base = timeToMinutes(timeStr);
  const clamped = Math.max(0, Math.min(1439, base + deltaMinutes));
  return minutesToTime(clamped);
}

export function calculateBreakDurationMinutes(breakItem: BreakItem): number {
  const s = timeToMinutes(breakItem.start);
  const e = timeToMinutes(breakItem.end);
  return Math.max(0, e - s);
}

function calculateMergedBreakMinutesInRange(
  rangeStart: number,
  rangeEnd: number,
  breaks: BreakItem[] | undefined
): number {
  if (rangeEnd <= rangeStart || !Array.isArray(breaks) || breaks.length === 0) {
    return 0;
  }

  const clipped: Array<[number, number]> = [];
  for (const b of breaks) {
    const bs = timeToMinutes(b.start);
    const be = timeToMinutes(b.end);
    if (be > bs) {
      const s = Math.max(rangeStart, bs);
      const e = Math.min(rangeEnd, be);
      if (e > s) {
        clipped.push([s, e]);
      }
    }
  }

  if (clipped.length === 0) return 0;

  clipped.sort((a, b) => a[0] - b[0]);
  let total = 0;
  let [curStart, curEnd] = clipped[0];

  for (let i = 1; i < clipped.length; i++) {
    const [nextStart, nextEnd] = clipped[i];
    if (nextStart <= curEnd) {
      curEnd = Math.max(curEnd, nextEnd);
    } else {
      total += curEnd - curStart;
      curStart = nextStart;
      curEnd = nextEnd;
    }
  }
  total += curEnd - curStart;
  return total;
}

export interface DayWorkBreakdown {
  grossMinutes: number;
  effectiveGrossMinutes: number;
  clippedMinutes: number;
  breakMinutes: number;
  netMinutes: number;
}

export function calculateDayBreakdown(day: DayData): DayWorkBreakdown {
  if (day.vacation || !day.startTime || !day.endTime) {
    return {
      grossMinutes: 0,
      effectiveGrossMinutes: 0,
      clippedMinutes: 0,
      breakMinutes: 0,
      netMinutes: 0,
    };
  }

  const workStart = timeToMinutes(day.startTime);
  const workEnd = timeToMinutes(day.endTime);

  if (workEnd <= workStart) {
    return {
      grossMinutes: 0,
      effectiveGrossMinutes: 0,
      clippedMinutes: 0,
      breakMinutes: 0,
      netMinutes: 0,
    };
  }

  const grossMinutes = workEnd - workStart;
  const winStart = timeToMinutes(day.windowStart || DEFAULT_WINDOW_START);
  const winEnd = timeToMinutes(day.windowEnd || DEFAULT_WINDOW_END);

  if (winEnd <= winStart) {
    return {
      grossMinutes,
      effectiveGrossMinutes: 0,
      clippedMinutes: grossMinutes,
      breakMinutes: 0,
      netMinutes: 0,
    };
  }

  const effectiveStart = Math.max(workStart, winStart);
  const effectiveEnd = Math.min(workEnd, winEnd);
  const effectiveGrossMinutes = Math.max(0, effectiveEnd - effectiveStart);
  const clippedMinutes = Math.max(0, grossMinutes - effectiveGrossMinutes);
  const breakMinutes = calculateMergedBreakMinutesInRange(effectiveStart, effectiveEnd, day.breaks);
  const netMinutes = Math.max(0, effectiveGrossMinutes - breakMinutes);

  return {
    grossMinutes,
    effectiveGrossMinutes,
    clippedMinutes,
    breakMinutes,
    netMinutes,
  };
}

export function calculateDayWorkMinutes(day: DayData): number {
  return calculateDayBreakdown(day).netMinutes;
}

export function calculateDayWorkHours(day: DayData): number {
  return calculateDayWorkMinutes(day) / 60;
}

export function calculateDayBreakOverlapMinutes(day: DayData): number {
  return calculateDayBreakdown(day).breakMinutes;
}

export function calculateMaxCountableMinutesForDay(day: DayData): number {
  if (day.vacation || !day.startTime) return 0;
  const start = timeToMinutes(day.startTime);
  const winStart = timeToMinutes(day.windowStart || DEFAULT_WINDOW_START);
  const winEnd = timeToMinutes(day.windowEnd || DEFAULT_WINDOW_END);

  if (winEnd <= winStart) return 0;
  const effectiveStart = Math.max(start, winStart);
  if (effectiveStart >= winEnd) return 0;

  const gross = winEnd - effectiveStart;
  const breakMins = calculateMergedBreakMinutesInRange(effectiveStart, winEnd, day.breaks);
  return Math.max(0, gross - breakMins);
}

export function calculateEndTimeForRequiredMinutes(
  startTime: string,
  breaks: BreakItem[],
  requiredMinutes: number,
  windowStart: string = DEFAULT_WINDOW_START,
  windowEnd: string = DEFAULT_WINDOW_END
): string {
  const targetMins = Math.round(requiredMinutes);
  if (!startTime || targetMins <= 0) return startTime || '15:30';

  const start = timeToMinutes(startTime);
  const winStart = timeToMinutes(windowStart || DEFAULT_WINDOW_START);
  const winEnd = timeToMinutes(windowEnd || DEFAULT_WINDOW_END);

  if (winEnd <= winStart || start >= winEnd) {
    return startTime;
  }

  const breakIntervals = (breaks || [])
    .map((b) => ({
      start: timeToMinutes(b.start),
      end: timeToMinutes(b.end),
    }))
    .filter((b) => b.end > b.start);

  let workedMinutes = 0;
  let cursor = Math.max(start, winStart);

  while (workedMinutes < targetMins && cursor < winEnd) {
    cursor++;
    const inBreak = breakIntervals.some((b) => cursor > b.start && cursor <= b.end);
    if (!inBreak) {
      workedMinutes++;
    }
  }

  return minutesToTime(cursor);
}

/**
 * Water-filling cascading suggestions using exact integer minutes (largest-remainder distribution)
 * so open days never accumulate phantom +1..+4 min rounding drift.
 */
export function computeCascadingSuggestions(
  days: DayData[],
  baseWeeklyTarget: number,
  overtimeTarget: number
): DayData[] {
  const weekdayVacationCount = days.filter((d) => !d.isWeekend && d.vacation).length;
  const vacationReduction = weekdayVacationCount * (baseWeeklyTarget / 5);
  const netWeeklyTargetMinutes = Math.max(
    0,
    Math.round((baseWeeklyTarget + overtimeTarget - vacationReduction) * 60)
  );

  let fixedWorkedMinutes = 0;
  for (const d of days) {
    if (!d.vacation && d.isManualEnd) {
      fixedWorkedMinutes += calculateDayWorkMinutes(d);
    }
  }

  const openIndices: number[] = [];
  days.forEach((d, idx) => {
    if (!d.vacation && !d.isManualEnd) {
      openIndices.push(idx);
    }
  });

  if (openIndices.length === 0) {
    return days;
  }

  let remainingMinutes = Math.max(0, netWeeklyTargetMinutes - fixedWorkedMinutes);
  let unassigned = [...openIndices];
  const assignedEndTimes = new Map<number, string>();

  while (unassigned.length > 0) {
    const baseShare = Math.floor(remainingMinutes / unassigned.length);
    const extraMinutes = remainingMinutes % unassigned.length;
    const capped: number[] = [];

    for (let i = 0; i < unassigned.length; i++) {
      const idx = unassigned[i];
      const shareForDay = baseShare + (i < extraMinutes ? 1 : 0);
      const maxMins = calculateMaxCountableMinutesForDay(days[idx]);
      if (maxMins < shareForDay) {
        capped.push(idx);
      }
    }

    if (capped.length === 0) {
      for (let i = 0; i < unassigned.length; i++) {
        const idx = unassigned[i];
        const shareForDay = baseShare + (i < extraMinutes ? 1 : 0);
        const d = days[idx];
        assignedEndTimes.set(
          idx,
          calculateEndTimeForRequiredMinutes(
            d.startTime,
            d.breaks,
            shareForDay,
            d.windowStart,
            d.windowEnd
          )
        );
      }
      break;
    }

    for (const idx of capped) {
      const d = days[idx];
      const maxMins = calculateMaxCountableMinutesForDay(d);
      const startMin = timeToMinutes(d.startTime);
      const winStart = timeToMinutes(d.windowStart || DEFAULT_WINDOW_START);
      const winEnd = timeToMinutes(d.windowEnd || DEFAULT_WINDOW_END);
      const endTime =
        winEnd <= winStart || startMin >= winEnd ? d.startTime : minutesToTime(winEnd);
      assignedEndTimes.set(idx, endTime);
      remainingMinutes = Math.max(0, remainingMinutes - maxMins);
    }

    const cappedSet = new Set(capped);
    unassigned = unassigned.filter((idx) => !cappedSet.has(idx));
  }

  return days.map((day, idx) => {
    const computedEnd = assignedEndTimes.get(idx);
    if (computedEnd !== undefined) {
      return { ...day, endTime: computedEnd };
    }
    return day;
  });
}

export function calculateWeekSummary(
  days: DayData[],
  baseWeeklyTarget: number,
  overtimeTarget: number
): WeekSummary {
  const weekdayVacationCount = days.filter((d) => !d.isWeekend && d.vacation).length;
  const vacationReductionHours = weekdayVacationCount * (baseWeeklyTarget / 5);
  const netWeeklyTargetMinutes = Math.max(
    0,
    Math.round((baseWeeklyTarget + overtimeTarget - vacationReductionHours) * 60)
  );
  const netWeeklyTargetHours = netWeeklyTargetMinutes / 60;

  let totalWorkedMinutes = 0;
  let completedWorkdaysCount = 0;
  let activeWorkdaysCount = 0;

  for (const day of days) {
    if (!day.vacation) {
      activeWorkdaysCount++;
      const mins = calculateDayWorkMinutes(day);
      totalWorkedMinutes += mins;
      if (mins > 0 && day.isManualEnd) {
        completedWorkdaysCount++;
      }
    }
  }

  const totalWorkedHours = totalWorkedMinutes / 60;
  const balanceMinutes = totalWorkedMinutes - netWeeklyTargetMinutes;
  const remainingMinutes = Math.max(0, netWeeklyTargetMinutes - totalWorkedMinutes);
  const remainingHours = remainingMinutes / 60;
  const balanceHours = balanceMinutes / 60;

  const progressPercent =
    netWeeklyTargetMinutes > 0
      ? Math.min(100, Math.round((totalWorkedMinutes / netWeeklyTargetMinutes) * 100))
      : 100;

  return {
    weekdayVacationCount,
    vacationReductionHours,
    netWeeklyTargetHours,
    totalWorkedMinutes,
    totalWorkedHours,
    remainingHours,
    balanceHours,
    balanceMinutes,
    completedWorkdaysCount,
    activeWorkdaysCount,
    progressPercent,
  };
}

export function formatHours(hours: number, format: TimeDisplayFormat = 'decimal'): string {
  if (format === 'hours-minutes') {
    const totalMinutes = Math.round(hours * 60);
    const isNegative = totalMinutes < 0;
    const absMins = Math.abs(totalMinutes);
    const h = Math.floor(absMins / 60);
    const m = absMins % 60;
    return `${isNegative ? '-' : ''}${h}h ${String(m).padStart(2, '0')}m`;
  }
  const normalized = Math.abs(hours) < 0.005 ? 0 : hours;
  return `${normalized.toFixed(2)} h`;
}

export function getStandardDayTargetMinutes(day: DayData, baseWeeklyTarget: number): number {
  if (day.vacation || day.isWeekend) return 0;
  return Math.round((Math.max(0, baseWeeklyTarget) / 5) * 60);
}

export function calculateDayOvertimeMinutes(day: DayData, baseWeeklyTarget: number): number {
  if (day.vacation) return 0;
  const workedMinutes = calculateDayBreakdown(day).netMinutes;
  const targetMinutes = getStandardDayTargetMinutes(day, baseWeeklyTarget);
  return workedMinutes - targetMinutes;
}

export function formatSignedMinutes(
  deltaMinutes: number,
  format: TimeDisplayFormat = 'decimal'
): string {
  const rounded = Math.round(deltaMinutes);
  const abs = Math.abs(rounded);
  const sign = rounded > 0 ? '+' : rounded < 0 ? '-' : '±';

  if (format === 'hours-minutes') {
    const h = Math.floor(abs / 60);
    const m = abs % 60;
    return `${sign}${h}h ${String(m).padStart(2, '0')}m`;
  }
  return `${sign}${(abs / 60).toFixed(2)} h`;
}

export function getTodayDayIndex(date: Date = new Date()): number {
  const jsDay = date.getDay(); // 0 = Sunday, 1 = Monday, ..., 6 = Saturday
  return jsDay === 0 ? 6 : jsDay - 1;
}

export function getLocalDateKey(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function getCurrentTimeHHMM(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export interface LiveTodayStatus {
  workedSoFarMinutes: number;
  targetDayMinutes: number;
  remainingUntilEndMinutes: number;
  progressPercent: number;
  isCurrentlyInBreak: boolean;
  isOutsideWindow: boolean;
}

export function calculateLiveTodayStatus(day: DayData, now: Date): LiveTodayStatus {
  const targetBreakdown = calculateDayBreakdown(day);
  const targetDayMinutes = targetBreakdown.netMinutes;

  if (day.vacation) {
    return {
      workedSoFarMinutes: 0,
      targetDayMinutes: 0,
      remainingUntilEndMinutes: 0,
      progressPercent: 0,
      isCurrentlyInBreak: false,
      isOutsideWindow: false,
    };
  }

  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const winStart = timeToMinutes(day.windowStart || DEFAULT_WINDOW_START);
  const winEnd = timeToMinutes(day.windowEnd || DEFAULT_WINDOW_END);
  const isOutsideWindow = nowMinutes < winStart || nowMinutes >= winEnd;

  const isCurrentlyInBreak = (day.breaks || []).some((b) => {
    const bs = timeToMinutes(b.start);
    const be = timeToMinutes(b.end);
    return be > bs && nowMinutes >= bs && nowMinutes < be;
  });

  let workedSoFarMinutes: number;
  if (day.isManualEnd) {
    workedSoFarMinutes = targetDayMinutes;
  } else {
    const nowTimeStr = getCurrentTimeHHMM(now);
    const liveDaySnapshot: DayData = {
      ...day,
      endTime: nowTimeStr,
    };
    workedSoFarMinutes = calculateDayBreakdown(liveDaySnapshot).netMinutes;
  }

  const remainingUntilEndMinutes = Math.max(0, targetDayMinutes - workedSoFarMinutes);
  const progressPercent =
    targetDayMinutes > 0
      ? Math.min(100, Math.round((workedSoFarMinutes / targetDayMinutes) * 100))
      : 0;

  return {
    workedSoFarMinutes,
    targetDayMinutes,
    remainingUntilEndMinutes,
    progressPercent,
    isCurrentlyInBreak,
    isOutsideWindow,
  };
}
