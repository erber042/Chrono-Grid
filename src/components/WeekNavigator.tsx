import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  CalendarCheck2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CloudCheck,
  CloudOff,
  Loader2,
  AlertTriangle,
  History,
  RefreshCw,
} from 'lucide-react';
import { SyncStatus, TimeDisplayFormat, WeekKey, WeekRecord } from '../types';
import {
  calculateDayWorkMinutes,
  formatHours,
  formatWeekRangeLabel,
  getLocalDateKey,
  parseDateInputToIsoWeek,
} from '../utils/timeCalculations';

interface WeekNavigatorProps {
  activeWeekKey: WeekKey;
  currentWeekKey: WeekKey;
  isCurrentWeek: boolean;
  isActiveWeekSaved: boolean;
  savedWeeks: Record<WeekKey, WeekRecord>;
  timeFormat: TimeDisplayFormat;
  syncStatus: SyncStatus;
  syncErrorDetail?: string | null;
  isCloudMode: boolean;
  onPrevWeek: () => void;
  onNextWeek: () => void;
  onJumpToWeek: (weekKey: WeekKey) => void;
  onJumpToToday: () => void;
  onRetrySave?: () => void;
}

export const WeekNavigator: React.FC<WeekNavigatorProps> = ({
  activeWeekKey,
  currentWeekKey,
  isCurrentWeek,
  isActiveWeekSaved,
  savedWeeks,
  timeFormat,
  syncStatus,
  syncErrorDetail,
  isCloudMode,
  onPrevWeek,
  onNextWeek,
  onJumpToWeek,
  onJumpToToday,
  onRetrySave,
}) => {
  const [archiveOpen, setArchiveOpen] = useState(false);
  const archiveRef = useRef<HTMLDivElement | null>(null);

  const weekMeta = useMemo(() => formatWeekRangeLabel(activeWeekKey), [activeWeekKey]);
  const datePickerValue = isCurrentWeek ? getLocalDateKey(new Date()) : weekMeta.mondayDateKey;

  const sortedSavedWeeks = useMemo(() => {
    return Object.values(savedWeeks).sort((a, b) => b.weekKey.localeCompare(a.weekKey));
  }, [savedWeeks]);

  useEffect(() => {
    if (!archiveOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (archiveRef.current && !archiveRef.current.contains(e.target as Node)) {
        setArchiveOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setArchiveOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [archiveOpen]);

  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    if (!val) return;
    const targetWeek = parseDateInputToIsoWeek(val);
    if (targetWeek) {
      onJumpToWeek(targetWeek);
    }
  };

  const renderSyncIndicator = () => {
    if (!isCloudMode) {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-['Rajdhani'] font-semibold text-slate-400 whitespace-nowrap">
          <CloudOff className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span>Lokal gespeichert</span>
        </span>
      );
    }

    if (syncStatus === 'saving') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-['Rajdhani'] font-semibold text-cyan-300 whitespace-nowrap">
          <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
          <span>Speichert…</span>
        </span>
      );
    }

    if (syncStatus === 'error') {
      return (
        <span
          className="inline-flex items-center gap-2 text-xs font-['Rajdhani'] font-semibold text-rose-300 whitespace-nowrap"
          title={syncErrorDetail || 'Automatisches Speichern fehlgeschlagen'}
        >
          <span className="inline-flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
            <span>Speicherfehler</span>
          </span>
          {onRetrySave && (
            <button
              type="button"
              onClick={onRetrySave}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-500/20 hover:bg-rose-500/30 text-rose-100 border border-rose-400/40 text-[11px] font-['Orbitron'] tracking-wider transition-colors cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className="w-3 h-3 shrink-0" />
              <span>Erneut</span>
            </button>
          )}
        </span>
      );
    }

    if (!isActiveWeekSaved) {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-['Rajdhani'] font-semibold text-slate-400 whitespace-nowrap">
          <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span>Vorlage · noch nicht geändert</span>
        </span>
      );
    }

    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-['Rajdhani'] font-semibold text-emerald-300 whitespace-nowrap">
        <CloudCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
        <span>In Cloud gespeichert</span>
      </span>
    );
  };

  return (
    <section
      aria-label="Wochennavigation"
      className="glass-panel rounded-2xl px-3.5 sm:px-5 py-3 mb-4 sm:mb-6"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        {/* Week Step Controls + Active Calendar Range */}
        <div className="flex items-center justify-between sm:justify-start gap-2 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={onPrevWeek}
            className="w-10 h-10 rounded-xl bg-white/[0.04] hover:bg-cyan-500/15 border border-cyan-500/25 hover:border-cyan-400 text-slate-200 hover:text-white flex items-center justify-center transition-all cursor-pointer shrink-0"
            title="Vorherige Woche"
            aria-label="Vorherige Woche"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="min-w-0 text-center sm:text-left">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-2 gap-y-0.5">
              <span className="font-['Orbitron'] text-sm sm:text-base font-bold text-white tracking-wider tabular-nums whitespace-nowrap">
                {weekMeta.kwLabel}
              </span>
              <span aria-hidden="true" className="text-slate-500">
                ·
              </span>
              <span className="font-['JetBrains_Mono'] text-xs sm:text-sm font-medium text-cyan-200 tabular-nums whitespace-nowrap">
                {weekMeta.rangeLabel}
              </span>
            </div>
            <div className="mt-0.5 flex flex-wrap items-center justify-center sm:justify-start gap-2 text-xs">
              <span
                className={`font-['Rajdhani'] font-semibold ${
                  isCurrentWeek ? 'text-emerald-300' : 'text-amber-300'
                }`}
              >
                {isCurrentWeek ? 'Aktuelle Woche' : 'Andere Woche gewählt'}
              </span>
              <span aria-hidden="true" className="text-slate-600">
                ·
              </span>
              {renderSyncIndicator()}
            </div>
          </div>

          <button
            type="button"
            onClick={onNextWeek}
            className="w-10 h-10 rounded-xl bg-white/[0.04] hover:bg-cyan-500/15 border border-cyan-500/25 hover:border-cyan-400 text-slate-200 hover:text-white flex items-center justify-center transition-all cursor-pointer shrink-0"
            title="Nächste Woche"
            aria-label="Nächste Woche"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Date Picker Jump + Today + Saved Weeks Archive */}
        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2">
          {/* Date Picker for Jumping to Any Week */}
          <label
            className="flex items-center gap-2 px-3 py-1.5 min-h-[40px] rounded-xl bg-[#050a18]/80 border border-cyan-500/30 hover:border-cyan-400/70 transition-all flex-1 sm:flex-none"
            title="Datum wählen, um direkt in die passende Kalenderwoche zu springen"
          >
            <Calendar className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
            <span className="text-xs font-['Rajdhani'] font-semibold text-slate-400 whitespace-nowrap">
              Datum:
            </span>
            <input
              type="date"
              value={datePickerValue}
              onChange={handleDateChange}
              aria-label="Datum wählen um Woche zu öffnen"
              className="bg-transparent text-xs sm:text-sm font-mono text-slate-100 outline-none cursor-pointer tabular-nums min-w-[116px] [color-scheme:dark]"
            />
          </label>

          {/* Jump Back to Today */}
          {!isCurrentWeek && (
            <button
              type="button"
              onClick={onJumpToToday}
              className="flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl text-xs font-['Orbitron'] font-bold tracking-wider bg-cyan-400/15 hover:bg-cyan-400/25 text-cyan-200 border border-cyan-400/50 transition-all cursor-pointer whitespace-nowrap shrink-0"
            >
              <CalendarCheck2 className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
              <span>Heute</span>
            </button>
          )}

          {/* Saved Weeks Dropdown */}
          <div className="relative" ref={archiveRef}>
            <button
              type="button"
              onClick={() => setArchiveOpen((prev) => !prev)}
              aria-expanded={archiveOpen}
              className="flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl text-xs font-['Orbitron'] tracking-wider bg-white/[0.04] hover:bg-white/[0.09] text-slate-200 border border-white/15 hover:border-cyan-400/50 transition-all cursor-pointer whitespace-nowrap shrink-0"
              title="Liste aller bereits gespeicherten Wochen öffnen"
            >
              <History className="w-3.5 h-3.5 text-purple-300 shrink-0" />
              <span>Wochen ({sortedSavedWeeks.length})</span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-slate-400 transition-transform ${
                  archiveOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {archiveOpen && (
              <div className="absolute right-0 mt-2 w-72 sm:w-80 max-h-80 overflow-y-auto z-40 bg-[#090f20] border border-cyan-500/35 rounded-xl shadow-[0_14px_40px_rgba(0,0,0,0.75)] p-2">
                <div className="px-2.5 py-1.5 text-[11px] font-['Rajdhani'] font-semibold uppercase tracking-widest text-slate-400 border-b border-white/[0.07] mb-1">
                  Gespeicherte Kalenderwochen
                </div>
                {sortedSavedWeeks.length === 0 ? (
                  <div className="px-3 py-4 text-xs font-['Rajdhani'] text-slate-400 text-center">
                    Noch keine Wochen gespeichert. Sobald Sie eine Zeit ändern, erscheint die Woche
                    automatisch hier.
                  </div>
                ) : (
                  <div className="flex flex-col gap-1">
                    {sortedSavedWeeks.map((week) => {
                      const meta = formatWeekRangeLabel(week.weekKey);
                      const isSelected = week.weekKey === activeWeekKey;
                      const isThisWeek = week.weekKey === currentWeekKey;
                      const totalMinutes = week.days.reduce(
                        (acc, d) => acc + (d.vacation ? 0 : calculateDayWorkMinutes(d)),
                        0
                      );

                      return (
                        <button
                          key={week.weekKey}
                          type="button"
                          onClick={() => {
                            onJumpToWeek(week.weekKey);
                            setArchiveOpen(false);
                          }}
                          className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-left transition-colors cursor-pointer ${
                            isSelected
                              ? 'bg-cyan-400/18 border border-cyan-400/45 text-white'
                              : 'hover:bg-white/[0.06] border border-transparent text-slate-200'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 text-xs font-['Orbitron'] font-bold tabular-nums">
                              <span>{meta.kwLabel}</span>
                              {isThisWeek && (
                                <span className="text-[10px] font-['Rajdhani'] uppercase text-emerald-300">
                                  · Heute
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] font-mono text-slate-400 tabular-nums truncate">
                              {meta.rangeLabel}
                            </div>
                          </div>
                          <span className="text-xs font-['Orbitron'] font-semibold text-cyan-300 tabular-nums shrink-0">
                            {formatHours(totalMinutes / 60, timeFormat)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
