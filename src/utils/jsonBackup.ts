import { DayData, ResetTemplate, TrackerConfig, WeekKey, WeekRecord } from '../types';
import {
  isValidWeekKey,
  sanitizeConfigForStorage,
  sanitizeDaysForStorage,
} from './timeCalculations';

export interface MultiWeekBackupPayload {
  app: string;
  version: 2;
  exportedAt: string;
  activeWeekKey: WeekKey;
  config: TrackerConfig;
  days: DayData[];
  weeks: Record<WeekKey, WeekRecord>;
  resetTemplate?: ResetTemplate | null;
}

export interface ParsedBackupResult {
  version: 1 | 2;
  activeWeekKey?: WeekKey;
  config: TrackerConfig;
  days: DayData[];
  weeks?: Record<WeekKey, WeekRecord>;
  resetTemplate?: ResetTemplate | null;
}

export function formatExportTimestamp(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  const yyyy = date.getFullYear();
  const mm = pad(date.getMonth() + 1);
  const dd = pad(date.getDate());
  const hh = pad(date.getHours());
  const min = pad(date.getMinutes());
  const ss = pad(date.getSeconds());
  return `${yyyy}-${mm}-${dd}_${hh}-${min}-${ss}`;
}

export function exportBackupJson(
  config: TrackerConfig,
  activeWeekKey: WeekKey,
  activeDays: DayData[],
  allWeeks: Record<WeekKey, WeekRecord>,
  resetTemplate?: ResetTemplate | null
): string {
  const now = new Date();
  const timestamp = formatExportTimestamp(now);
  const filename = `chrono-grid-backup_${timestamp}.json`;

  const mergedWeeks: Record<WeekKey, WeekRecord> = {
    ...allWeeks,
    [activeWeekKey]: {
      weekKey: activeWeekKey,
      baseWeeklyTarget: config.baseWeeklyTarget,
      overtimeTarget: config.overtimeTarget,
      days: sanitizeDaysForStorage(activeDays),
      updatedAt: now.toISOString(),
    },
  };

  const payload: MultiWeekBackupPayload = {
    app: 'CHRONO // GRID',
    version: 2,
    exportedAt: now.toISOString(),
    activeWeekKey,
    config: sanitizeConfigForStorage(config),
    days: sanitizeDaysForStorage(activeDays),
    weeks: mergedWeeks,
    ...(resetTemplate ? { resetTemplate } : {}),
  };

  const jsonString = JSON.stringify(payload, null, 2);
  const blob = new Blob([jsonString], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);

  return filename;
}

export function parseBackupJson(rawText: string): ParsedBackupResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('Die ausgewählte Datei enthält kein gültiges JSON-Format.');
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Ungültige Backup-Struktur: JSON-Objekt erwartet.');
  }

  const record = parsed as Record<string, unknown>;
  const rawConfig = record.config as Record<string, unknown> | undefined;
  const rawDays = record.days;

  if (!rawConfig || typeof rawConfig !== 'object' || !Array.isArray(rawDays)) {
    throw new Error('Ungültige Backup-Datei: "config" und "days" fehlen oder sind fehlerhaft.');
  }

  const normalizedConfig = sanitizeConfigForStorage(rawConfig as Partial<TrackerConfig>);
  const normalizedDays = sanitizeDaysForStorage(rawDays);

  let resetTemplate: ResetTemplate | null | undefined = undefined;
  const rawTemplate = record.resetTemplate as Record<string, unknown> | null | undefined;
  if (
    rawTemplate &&
    typeof rawTemplate === 'object' &&
    rawTemplate.config &&
    typeof rawTemplate.config === 'object' &&
    Array.isArray(rawTemplate.days)
  ) {
    resetTemplate = {
      savedAt: typeof rawTemplate.savedAt === 'string' ? rawTemplate.savedAt : new Date().toISOString(),
      config: sanitizeConfigForStorage(rawTemplate.config as Partial<TrackerConfig>),
      days: sanitizeDaysForStorage(rawTemplate.days),
    };
  }

  // Multi-week v2 backup support
  const rawWeeks = record.weeks;
  if (rawWeeks && typeof rawWeeks === 'object' && !Array.isArray(rawWeeks)) {
    const normalizedWeeks: Record<WeekKey, WeekRecord> = {};
    for (const [key, value] of Object.entries(rawWeeks as Record<string, unknown>)) {
      if (!isValidWeekKey(key) || !value || typeof value !== 'object') continue;
      const w = value as Record<string, unknown>;
      if (!Array.isArray(w.days)) continue;
      const weekCfg = sanitizeConfigForStorage({
        baseWeeklyTarget: typeof w.baseWeeklyTarget === 'number' ? w.baseWeeklyTarget : normalizedConfig.baseWeeklyTarget,
        overtimeTarget: typeof w.overtimeTarget === 'number' ? w.overtimeTarget : normalizedConfig.overtimeTarget,
        timeDisplayFormat: normalizedConfig.timeDisplayFormat,
      });
      normalizedWeeks[key] = {
        weekKey: key,
        baseWeeklyTarget: weekCfg.baseWeeklyTarget,
        overtimeTarget: weekCfg.overtimeTarget,
        days: sanitizeDaysForStorage(w.days),
        updatedAt: typeof w.updatedAt === 'string' ? w.updatedAt : undefined,
      };
    }

    const activeWeekKey = isValidWeekKey(record.activeWeekKey) ? record.activeWeekKey : undefined;
    return {
      version: 2,
      activeWeekKey,
      config: normalizedConfig,
      days: normalizedDays,
      weeks: normalizedWeeks,
      resetTemplate,
    };
  }

  // Backwards-compatible v1 single-week backup
  return {
    version: 1,
    config: normalizedConfig,
    days: normalizedDays,
    resetTemplate,
  };
}
