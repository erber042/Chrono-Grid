import React, { useEffect, useState } from 'react';
import {
  LogIn,
  LogOut,
  Clock,
  Coffee,
  CalendarClock,
  ArrowRight,
  Target,
  TrendingUp,
  Hourglass,
  Scale,
  CalendarCheck2,
} from 'lucide-react';
import { DayData, PunchState, TimeDisplayFormat, WeekKey, WeekSummary } from '../types';
import {
  calculateDayBreakdown,
  calculateDayOvertimeMinutes,
  calculateLiveTodayStatus,
  DEFAULT_WINDOW_END,
  DEFAULT_WINDOW_START,
  formatHours,
  formatShortDayDate,
  formatSignedMinutes,
  formatWeekRangeLabel,
  getLocalDateKey,
  getStandardDayTargetMinutes,
  getTodayDayIndex,
} from '../utils/timeCalculations';

interface DashboardViewProps {
  activeWeekKey: WeekKey;
  isCurrentWeek: boolean;
  weekDates: Date[];
  days: DayData[];
  baseWeeklyTarget: number;
  overtimeTarget: number;
  timeFormat: TimeDisplayFormat;
  summary: WeekSummary;
  punchState: PunchState | null;
  onClockIn: () => void;
  onClockOut: () => void;
  onOpenWeekPlan: (dayId?: string) => void;
  onJumpToCurrentWeek: () => void;
}

interface DayAccentStyle {
  cardClass: string;
  titleColor: string;
  badgeColor: string;
  barColor: string;
  ringToday: string;
}

const DAY_ACCENTS: Record<string, DayAccentStyle> = {
  mo: {
    cardClass: 'glass-day glass-day-mo',
    titleColor: 'text-cyan-200',
    badgeColor: 'text-cyan-300',
    barColor: 'bg-cyan-400',
    ringToday: 'ring-1 ring-cyan-400/70',
  },
  di: {
    cardClass: 'glass-day glass-day-di',
    titleColor: 'text-blue-200',
    badgeColor: 'text-blue-300',
    barColor: 'bg-blue-400',
    ringToday: 'ring-1 ring-blue-400/70',
  },
  mi: {
    cardClass: 'glass-day glass-day-mi',
    titleColor: 'text-emerald-200',
    badgeColor: 'text-emerald-300',
    barColor: 'bg-emerald-400',
    ringToday: 'ring-1 ring-emerald-400/70',
  },
  do: {
    cardClass: 'glass-day glass-day-do',
    titleColor: 'text-amber-200',
    badgeColor: 'text-amber-300',
    barColor: 'bg-amber-400',
    ringToday: 'ring-1 ring-amber-400/70',
  },
  fr: {
    cardClass: 'glass-day glass-day-fr',
    titleColor: 'text-orange-200',
    badgeColor: 'text-orange-300',
    barColor: 'bg-orange-400',
    ringToday: 'ring-1 ring-orange-400/70',
  },
  sa: {
    cardClass: 'glass-day glass-day-sa',
    titleColor: 'text-purple-200',
    badgeColor: 'text-purple-300',
    barColor: 'bg-purple-400',
    ringToday: 'ring-1 ring-purple-400/70',
  },
  so: {
    cardClass: 'glass-day glass-day-so',
    titleColor: 'text-pink-200',
    badgeColor: 'text-pink-300',
    barColor: 'bg-pink-400',
    ringToday: 'ring-1 ring-pink-400/70',
  },
};

const MONTHS_DE = [
  'Januar',
  'Februar',
  'März',
  'April',
  'Mai',
  'Juni',
  'Juli',
  'August',
  'September',
  'Oktober',
  'November',
  'Dezember',
];

function formatLiveClock(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  activeWeekKey,
  isCurrentWeek,
  weekDates,
  days,
  baseWeeklyTarget,
  overtimeTarget,
  timeFormat,
  summary,
  punchState,
  onClockIn,
  onClockOut,
  onOpenWeekPlan,
  onJumpToCurrentWeek,
}) => {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const interval = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(interval);
  }, []);

  const todayIdx = getTodayDayIndex(now);
  const todayDay = days[todayIdx] || days[0];
  const todayDateKey = getLocalDateKey(now);
  const todayAccent = DAY_ACCENTS[todayDay.id] || DAY_ACCENTS.mo;
  const weekMeta = formatWeekRangeLabel(activeWeekKey);

  const isPunchFromToday =
    isCurrentWeek && punchState?.dateKey === todayDateKey && punchState?.dayId === todayDay.id;
  const isClockedInActive = Boolean(
    isPunchFromToday && punchState?.checkedInAt && !punchState?.checkedOutAt && !todayDay.vacation
  );
  const isClockedOutToday = Boolean(
    isPunchFromToday && punchState?.checkedOutAt && !todayDay.vacation
  );

  const liveStatus = calculateLiveTodayStatus(todayDay, now);
  const todayBreakdown = calculateDayBreakdown(todayDay);
  const standardDayHours = Math.max(1, baseWeeklyTarget / 5);
  const todayStandardTargetMinutes = getStandardDayTargetMinutes(todayDay, baseWeeklyTarget);
  const todayOvertimeMinutes = liveStatus.workedSoFarMinutes - todayStandardTargetMinutes;
  const showTodayFinalOvertime = !todayDay.vacation && todayDay.isManualEnd;
  const showTodayLiveOvertime = !todayDay.vacation && !todayDay.isManualEnd && todayOvertimeMinutes > 0;

  const formattedDate = `${todayDay.name}, ${now.getDate()}. ${MONTHS_DE[now.getMonth()]} ${now.getFullYear()}`;
  const isBalanceNonNegative = summary.balanceMinutes >= 0;

  let statusText = 'Bereit für Kommt';
  let statusTone = 'text-slate-300';
  if (todayDay.vacation) {
    statusText = todayDay.isWeekend ? 'Heute als Frei / Wochenende markiert' : 'Heute als Urlaub markiert';
    statusTone = 'text-rose-300';
  } else if (isClockedOutToday) {
    statusText = `Geht um ${punchState?.checkedOutAt} Uhr (Beginn ${todayDay.startTime} Uhr) · Erneutes Kommt ergänzt Pause`;
    statusTone = 'text-emerald-300';
  } else if (isClockedInActive) {
    if (liveStatus.isOutsideWindow) {
      statusText = `Kommt seit ${punchState?.checkedInAt} Uhr · Aktuell außerhalb Arbeitszeitbereich`;
      statusTone = 'text-amber-300';
    } else if (liveStatus.isCurrentlyInBreak) {
      statusText = `Kommt seit ${punchState?.checkedInAt} Uhr · Aktuell in Pausenzeit`;
      statusTone = 'text-amber-300';
    } else {
      statusText = `Kommt seit ${punchState?.checkedInAt} Uhr · Zeiterfassung läuft`;
      statusTone = 'text-cyan-300';
    }
  } else if (todayDay.isManualEnd) {
    statusText = `Heutige Zeit manuell fixiert (${todayDay.startTime} – ${todayDay.endTime})`;
    statusTone = 'text-emerald-300';
  }

  return (
    <div className="flex flex-col gap-4 sm:gap-6">
      {/* 1. Primary Hero Panel: Stempeluhr (current week) OR Archive Banner (past/future week) */}
      {isCurrentWeek ? (
        <section className={`${todayAccent.cardClass} rounded-2xl p-4 sm:p-7`}>
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 sm:gap-6">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs font-['Rajdhani'] font-semibold uppercase tracking-widest text-slate-400 mb-1">
                <span className={todayAccent.badgeColor}>Stempeluhr</span>
                <span aria-hidden="true">·</span>
                <span>{formattedDate}</span>
              </div>

              <div className="font-['Orbitron'] text-4xl sm:text-5xl font-extrabold tracking-wider text-white tabular-nums leading-tight">
                {formatLiveClock(now)}
              </div>

              <p className={`mt-1.5 text-sm font-['Rajdhani'] font-semibold tracking-wide ${statusTone}`}>
                {statusText}
              </p>
            </div>

            <div className="grid grid-cols-2 sm:flex sm:items-center gap-2.5 sm:gap-3 shrink-0">
              <button
                type="button"
                onClick={onClockIn}
                disabled={isClockedInActive}
                title={
                  isClockedInActive
                    ? 'Bereits eingestempelt – zuerst Geht drücken'
                    : isClockedOutToday
                      ? 'Wieder einstempeln und Abwesenheit als Pause eintragen'
                      : 'Arbeitsbeginn jetzt stempeln'
                }
                className="flex items-center justify-center gap-2 px-3 sm:px-6 py-3.5 rounded-xl font-['Orbitron'] text-xs sm:text-sm font-bold tracking-wider bg-emerald-400 hover:bg-emerald-300 active:scale-[0.98] text-slate-950 border border-emerald-300 shadow-[0_0_20px_rgba(16,185,129,0.35)] hover:shadow-[0_0_26px_rgba(16,185,129,0.5)] disabled:opacity-40 disabled:cursor-not-allowed disabled:shadow-none disabled:hover:bg-emerald-400 disabled:active:scale-100 transition-all cursor-pointer whitespace-nowrap min-h-[52px]"
              >
                <LogIn className="w-4 h-4 shrink-0" />
                <span>Kommt</span>
              </button>

              <button
                type="button"
                onClick={onClockOut}
                disabled={isClockedOutToday}
                title={
                  isClockedOutToday
                    ? 'Bereits ausgestempelt – zum Weiterarbeiten Kommt drücken'
                    : 'Jetzt ausstempeln (Pause oder Feierabend)'
                }
                className="flex items-center justify-center gap-2 px-3 sm:px-6 py-3.5 rounded-xl font-['Orbitron'] text-xs sm:text-sm font-bold tracking-wider bg-rose-500/20 hover:bg-rose-500/30 active:scale-[0.98] text-rose-100 border border-rose-400/60 hover:border-rose-300 shadow-[0_0_18px_rgba(244,63,94,0.22)] disabled:opacity-40 disabled:cursor-not-allowed disabled:shadow-none disabled:hover:bg-rose-500/20 disabled:hover:border-rose-400/60 disabled:active:scale-100 transition-all cursor-pointer whitespace-nowrap min-h-[52px]"
              >
                <LogOut className="w-4 h-4 shrink-0 text-rose-300" />
                <span>Geht</span>
              </button>
            </div>
          </div>

          {!todayDay.vacation && (
            <div className="mt-4 sm:mt-6 pt-4 sm:pt-5 border-t border-white/[0.08]">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 mb-2">
                <span className="uppercase tracking-widest font-semibold">
                  Tagesfortschritt ({todayDay.name})
                </span>
                <span className="flex flex-wrap items-center gap-2 font-['Orbitron'] font-bold tabular-nums">
                  <span className={todayAccent.badgeColor}>
                    {formatHours(liveStatus.workedSoFarMinutes / 60, timeFormat)} /{' '}
                    {formatHours(liveStatus.targetDayMinutes / 60, timeFormat)} ({liveStatus.progressPercent}%)
                  </span>
                  {(showTodayFinalOvertime || showTodayLiveOvertime) && (
                    <span
                      className={
                        todayOvertimeMinutes > 0
                          ? 'text-[#00ff88]'
                          : todayOvertimeMinutes < 0
                            ? 'text-[#ff007f]'
                            : 'text-emerald-300'
                      }
                      title={
                        todayDay.isWeekend
                          ? 'Überzeit (Wochenend-Arbeitstag)'
                          : `Tages-Saldo gegenüber ${formatHours(todayStandardTargetMinutes / 60, timeFormat)} Standard-Tagessoll`
                      }
                    >
                      · {formatSignedMinutes(todayOvertimeMinutes, timeFormat)}
                    </span>
                  )}
                </span>
              </div>
              <div className="w-full h-2.5 bg-slate-950/75 rounded-full overflow-hidden border border-white/[0.06]">
                <div
                  className={`h-full ${todayAccent.barColor} transition-all duration-300`}
                  style={{ width: `${Math.min(100, liveStatus.progressPercent)}%` }}
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 mt-4 sm:mt-5 pt-4 sm:pt-5 border-t border-white/[0.08]">
            <div>
              <div className="text-xs uppercase tracking-widest text-slate-400 font-semibold flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-cyan-400" />
                <span>Heute bisher</span>
              </div>
              <div className={`font-['Orbitron'] text-xl sm:text-2xl font-bold mt-1 tabular-nums ${todayAccent.badgeColor}`}>
                {todayDay.vacation ? '—' : formatHours(liveStatus.workedSoFarMinutes / 60, timeFormat)}
              </div>
              {showTodayFinalOvertime ? (
                <div
                  className={`text-xs font-semibold mt-0.5 tabular-nums ${
                    todayOvertimeMinutes > 0
                      ? 'text-[#00ff88]'
                      : todayOvertimeMinutes < 0
                        ? 'text-[#ff007f]'
                        : 'text-emerald-300'
                  }`}
                >
                  {formatSignedMinutes(todayOvertimeMinutes, timeFormat)}{' '}
                  {todayOvertimeMinutes > 0
                    ? todayDay.isWeekend
                      ? 'Überzeit (WE)'
                      : 'Überzeit'
                    : todayOvertimeMinutes < 0
                      ? 'Minuszeit'
                      : 'Im Soll'}
                  {!todayDay.isWeekend && (
                    <span className="text-slate-400 font-normal">
                      {' '}
                      (Soll {formatHours(todayStandardTargetMinutes / 60, timeFormat)})
                    </span>
                  )}
                </div>
              ) : showTodayLiveOvertime ? (
                <div className="text-xs font-semibold text-[#00ff88] mt-0.5 tabular-nums">
                  Live {formatSignedMinutes(todayOvertimeMinutes, timeFormat)} Überzeit
                </div>
              ) : (
                <div className="text-xs text-slate-400 mt-0.5">
                  {todayDay.vacation
                    ? todayDay.isWeekend
                      ? 'Wochenende / Frei'
                      : 'Urlaubstag'
                    : 'Live bis jetzt (Netto)'}
                </div>
              )}
            </div>

            <div>
              <div className="text-xs uppercase tracking-widest text-slate-400 font-semibold flex items-center gap-1.5">
                <Target className="w-3.5 h-3.5 text-emerald-400" />
                <span>Feierabend-Ziel</span>
              </div>
              <div className="font-['Orbitron'] text-xl sm:text-2xl font-bold text-white mt-1 tabular-nums">
                {todayDay.vacation ? '—' : `${todayDay.endTime} Uhr`}
              </div>
              <div className="text-xs text-slate-400 mt-0.5">
                {todayDay.vacation
                  ? 'Kein Soll heute'
                  : todayDay.isManualEnd
                    ? 'Manuell fixiert'
                    : liveStatus.remainingUntilEndMinutes > 0
                      ? `Noch ${formatHours(liveStatus.remainingUntilEndMinutes / 60, timeFormat)} offen`
                      : 'Tagesziel erreicht'}
              </div>
            </div>

            <div>
              <div className="text-xs uppercase tracking-widest text-slate-400 font-semibold flex items-center gap-1.5">
                <CalendarClock className="w-3.5 h-3.5 text-purple-400" />
                <span>Heute erfasst</span>
              </div>
              <div className="font-['Orbitron'] text-lg sm:text-xl font-bold text-slate-100 mt-1.5 tabular-nums">
                {todayDay.vacation ? 'Frei' : `${todayDay.startTime} – ${todayDay.endTime}`}
              </div>
              <div className="text-xs text-slate-400 mt-0.5 tabular-nums">
                Rahmen: {todayDay.windowStart || DEFAULT_WINDOW_START}–{todayDay.windowEnd || DEFAULT_WINDOW_END}
              </div>
            </div>

            <div>
              <div className="text-xs uppercase tracking-widest text-slate-400 font-semibold flex items-center gap-1.5">
                <Coffee className="w-3.5 h-3.5 text-amber-400" />
                <span>Pausen heute</span>
              </div>
              <div className="font-['Orbitron'] text-lg sm:text-xl font-bold text-slate-100 mt-1.5 tabular-nums">
                {todayDay.vacation ? '—' : `${todayBreakdown.breakMinutes} Min.`}
              </div>
              <div className="text-xs text-slate-400 mt-0.5">
                {todayDay.breaks.length} {todayDay.breaks.length === 1 ? 'Pause' : 'Pausen'} konfiguriert
              </div>
            </div>
          </div>
        </section>
      ) : (
        <section className="glass-panel-purple rounded-2xl p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs font-['Rajdhani'] font-semibold uppercase tracking-widest text-amber-300 mb-1">
                <span>Wochen-Ansicht</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{weekMeta.kwLabel}</span>
              </div>
              <h2 className="font-['Orbitron'] text-xl sm:text-2xl font-bold text-white tabular-nums">
                {weekMeta.rangeLabel}
              </h2>
              <p className="mt-1 text-sm font-['Rajdhani'] text-slate-300">
                Sie betrachten eine andere Kalenderwoche. Die Live-Stempeluhr ist für die aktuelle
                Woche reserviert, damit vergangene oder geplante Zeiten geschützt bleiben.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={onJumpToCurrentWeek}
                className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-['Orbitron'] text-xs font-bold tracking-wider bg-cyan-400 hover:bg-cyan-300 text-slate-950 border border-cyan-300 shadow-[0_0_18px_rgba(34,211,238,0.3)] transition-all cursor-pointer whitespace-nowrap min-h-[46px]"
              >
                <CalendarCheck2 className="w-4 h-4 shrink-0" />
                <span>Zur aktuellen Woche</span>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* 2. Weekly Summary Dashboard Panel */}
      <section className="glass-panel rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h2 className="font-['Orbitron'] text-sm font-bold tracking-widest uppercase text-slate-200">
            Wochen-Übersicht · {weekMeta.kwLabel}
          </h2>
          <button
            type="button"
            onClick={() => onOpenWeekPlan()}
            className="flex items-center gap-1.5 text-xs font-['Orbitron'] text-cyan-300 hover:text-cyan-100 transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>Zeiten &amp; Ziele bearbeiten</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="mb-5">
          <div className="flex justify-between items-center text-xs text-slate-400 mb-1.5">
            <span className="uppercase tracking-widest font-semibold">Wochen-Fortschritt</span>
            <span className="font-['Orbitron'] font-bold text-cyan-300 tabular-nums">
              {summary.progressPercent}%
            </span>
          </div>
          <div className="w-full h-2 bg-slate-900/80 rounded-full overflow-hidden border border-white/[0.06]">
            <div
              className="h-full bg-gradient-to-r from-cyan-500 via-teal-400 to-emerald-400 transition-all duration-300 shadow-[0_0_10px_#00f2fe]"
              style={{ width: `${Math.min(100, summary.progressPercent)}%` }}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 pt-4 border-t border-white/[0.06]">
          <div>
            <div className="text-xs uppercase tracking-widest text-slate-400 font-semibold flex items-center gap-1.5">
              <Target className="w-3.5 h-3.5 text-cyan-400" />
              <span>Wochensoll</span>
            </div>
            <div className="font-['Orbitron'] text-2xl font-bold text-white mt-1 tabular-nums">
              {formatHours(summary.netWeeklyTargetHours, timeFormat)}
            </div>
            <div className="text-xs text-slate-400 mt-0.5 tabular-nums">
              Basis {formatHours(baseWeeklyTarget, timeFormat)}
              {overtimeTarget !== 0
                ? ` · ÜS ${overtimeTarget > 0 ? '+' : ''}${formatHours(overtimeTarget, timeFormat)}`
                : ''}
              {summary.weekdayVacationCount > 0
                ? ` · -${formatHours(summary.vacationReductionHours, timeFormat)} Urlaub`
                : ''}
            </div>
          </div>

          <div>
            <div className="text-xs uppercase tracking-widest text-slate-400 font-semibold flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5 text-cyan-300" />
              <span>Woche geleistet</span>
            </div>
            <div className="font-['Orbitron'] text-2xl font-bold text-cyan-300 mt-1 tabular-nums">
              {formatHours(summary.totalWorkedHours, timeFormat)}
            </div>
            <div className="text-xs text-slate-400 mt-0.5">
              {summary.completedWorkdaysCount} von {summary.activeWorkdaysCount} Tagen fixiert
            </div>
          </div>

          <div>
            <div className="text-xs uppercase tracking-widest text-slate-400 font-semibold flex items-center gap-1.5">
              <Hourglass className="w-3.5 h-3.5 text-purple-400" />
              <span>Offenes Rest-Soll</span>
            </div>
            <div className="font-['Orbitron'] text-2xl font-bold text-purple-300 mt-1 tabular-nums">
              {formatHours(summary.remainingHours, timeFormat)}
            </div>
            <div className="text-xs text-slate-400 mt-0.5">
              {summary.remainingHours > 0 ? 'Auf offene Tage verteilt' : 'Wochensoll erreicht'}
            </div>
          </div>

          <div>
            <div className="text-xs uppercase tracking-widest text-slate-400 font-semibold flex items-center gap-1.5">
              <Scale className="w-3.5 h-3.5 text-emerald-400" />
              <span>Wochen-Saldo</span>
            </div>
            <div
              className={`font-['Orbitron'] text-2xl font-bold mt-1 tabular-nums ${
                isBalanceNonNegative ? 'text-[#00ff88]' : 'text-[#ff007f]'
              }`}
            >
              {summary.balanceMinutes > 0
                ? `+${formatHours(summary.balanceHours, timeFormat)}`
                : formatHours(summary.balanceHours, timeFormat)}
            </div>
            <div className="text-xs text-slate-400 mt-0.5">
              {isBalanceNonNegative ? 'Im Plus / Ziel erreicht' : 'Unter Wochensoll'}
            </div>
          </div>
        </div>
      </section>

      {/* 3. 7-Day Compact Visual Overview Grid */}
      <section>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3 px-1">
          <h2 className="font-['Orbitron'] text-xs sm:text-sm font-semibold tracking-widest text-slate-400 uppercase">
            Tages-Status (Mo – So)
          </h2>
          <span className="text-xs text-slate-400">
            Klick auf einen Tag öffnet die Detailbearbeitung
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {days.map((day, idx) => {
            const accent = DAY_ACCENTS[day.id] || DAY_ACCENTS.mo;
            const breakdown = calculateDayBreakdown(day);
            const dayHours = breakdown.netMinutes / 60;
            const isToday = isCurrentWeek && idx === todayIdx;
            const dayDate = weekDates[idx];
            const hasStampedTimes = !day.vacation && day.isManualEnd;
            const dayOvertimeMinutes = hasStampedTimes
              ? calculateDayOvertimeMinutes(day, baseWeeklyTarget)
              : 0;
            const fillPct = day.vacation
              ? 0
              : Math.min(100, Math.round((dayHours / standardDayHours) * 100));

            return (
              <button
                key={day.id}
                type="button"
                onClick={() => onOpenWeekPlan(day.id)}
                className={`${accent.cardClass} rounded-xl p-3.5 text-left transition-all cursor-pointer flex flex-col justify-between gap-2.5 ${
                  day.vacation ? 'day-vacation opacity-55' : ''
                } ${isToday ? accent.ringToday : ''}`}
              >
                <div className="flex items-center justify-between gap-1">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className={`font-['Orbitron'] text-xs font-bold tracking-wider uppercase ${accent.titleColor}`}>
                      {day.shortName}
                    </span>
                    {dayDate && (
                      <span className="text-[10px] font-mono text-slate-400 tabular-nums">
                        {formatShortDayDate(dayDate)}
                      </span>
                    )}
                  </div>
                  {isToday ? (
                    <span className={`text-[10px] font-['Orbitron'] font-bold uppercase ${accent.badgeColor}`}>
                      Heute
                    </span>
                  ) : (
                    <span className="text-[10px] font-['Rajdhani'] font-semibold uppercase text-slate-400">
                      {day.vacation ? (day.isWeekend ? 'Frei' : 'Urlaub') : day.isManualEnd ? 'Fix' : 'Auto'}
                    </span>
                  )}
                </div>

                <div>
                  <div className={`font-['Orbitron'] text-base font-bold tabular-nums ${day.vacation ? 'text-slate-400' : accent.badgeColor}`}>
                    {day.vacation ? (day.isWeekend ? 'Frei' : 'Urlaub') : formatHours(dayHours, timeFormat)}
                  </div>
                  <div className="text-[11px] font-['Rajdhani'] text-slate-400 mt-0.5 tabular-nums truncate">
                    {day.vacation ? '—' : `${day.startTime}–${day.endTime}`}
                  </div>
                  {hasStampedTimes && (
                    <div
                      className={`mt-1.5 pt-1 border-t border-white/[0.07] flex items-center justify-between gap-1 ${
                        dayOvertimeMinutes > 0
                          ? 'text-[#00ff88]'
                          : dayOvertimeMinutes < 0
                            ? 'text-[#ff007f]'
                            : 'text-emerald-300'
                      }`}
                      title={
                        day.isWeekend
                          ? 'Überzeit (Wochenende)'
                          : `Tages-Saldo gegenüber ${formatHours(getStandardDayTargetMinutes(day, baseWeeklyTarget) / 60, timeFormat)} Standard-Tagessoll`
                      }
                    >
                      <span className="text-[10px] font-['Rajdhani'] font-semibold uppercase tracking-wide">
                        {dayOvertimeMinutes > 0 ? 'Überzeit' : dayOvertimeMinutes < 0 ? 'Minus' : 'Im Soll'}
                      </span>
                      <span className="font-['Orbitron'] text-[11px] font-bold tabular-nums whitespace-nowrap">
                        {formatSignedMinutes(dayOvertimeMinutes, timeFormat)}
                      </span>
                    </div>
                  )}
                </div>

                <div className="w-full h-1.5 bg-slate-950/75 rounded-full overflow-hidden">
                  <div
                    className={`h-full ${accent.barColor} transition-all duration-300`}
                    style={{ width: `${fillPct}%` }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
