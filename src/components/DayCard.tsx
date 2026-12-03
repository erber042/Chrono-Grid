import React from 'react';
import { Plus, Trash2, RotateCcw, Clock, Coffee, Palmtree, CalendarClock } from 'lucide-react';
import { DayData, TimeDisplayFormat } from '../types';
import {
  calculateBreakDurationMinutes,
  calculateDayBreakdown,
  DEFAULT_WINDOW_END,
  DEFAULT_WINDOW_START,
  formatHours,
  timeToMinutes,
} from '../utils/timeCalculations';
import { TimeInput } from './TimeInput';

interface DayTheme {
  panelClass: string;
  headerBorder: string;
  shortTag: string;
  titleText: string;
  iconColor: string;
  inputBorder: string;
  autoLabel: string;
  resetBtn: string;
  addBreakBtn: string;
  breakChipBorder: string;
  breakDuration: string;
  breakInputFocus: string;
  summaryText: string;
  todayRing: string;
}

const DAY_THEMES: Record<string, DayTheme> = {
  mo: {
    panelClass: 'glass-day glass-day-mo',
    headerBorder: 'border-cyan-400/15',
    shortTag: 'text-cyan-300 bg-cyan-500/15 border-cyan-400/40',
    titleText: 'text-cyan-100',
    iconColor: 'text-cyan-400',
    inputBorder:
      'border-cyan-500/35 focus:border-cyan-400 focus:shadow-[0_0_15px_rgba(34,211,238,0.35)]',
    autoLabel: 'text-cyan-300/75',
    resetBtn:
      'text-cyan-200 hover:text-white bg-cyan-500/15 hover:bg-cyan-500/25 border-cyan-400/40',
    addBreakBtn:
      'text-cyan-200 hover:text-white bg-cyan-500/15 hover:bg-cyan-500/25 border-cyan-400/40',
    breakChipBorder: 'border-cyan-500/25 hover:border-cyan-400/50',
    breakDuration: 'text-cyan-300 bg-cyan-500/10',
    breakInputFocus: 'focus:border-cyan-400',
    summaryText: 'text-cyan-300',
    todayRing: 'ring-1 ring-cyan-400/70',
  },
  di: {
    panelClass: 'glass-day glass-day-di',
    headerBorder: 'border-blue-400/15',
    shortTag: 'text-blue-300 bg-blue-500/15 border-blue-400/40',
    titleText: 'text-blue-100',
    iconColor: 'text-blue-400',
    inputBorder:
      'border-blue-500/35 focus:border-blue-400 focus:shadow-[0_0_15px_rgba(96,165,250,0.35)]',
    autoLabel: 'text-blue-300/75',
    resetBtn:
      'text-blue-200 hover:text-white bg-blue-500/15 hover:bg-blue-500/25 border-blue-400/40',
    addBreakBtn:
      'text-blue-200 hover:text-white bg-blue-500/15 hover:bg-blue-500/25 border-blue-400/40',
    breakChipBorder: 'border-blue-500/25 hover:border-blue-400/50',
    breakDuration: 'text-blue-300 bg-blue-500/10',
    breakInputFocus: 'focus:border-blue-400',
    summaryText: 'text-blue-300',
    todayRing: 'ring-1 ring-blue-400/70',
  },
  mi: {
    panelClass: 'glass-day glass-day-mi',
    headerBorder: 'border-emerald-400/15',
    shortTag: 'text-emerald-300 bg-emerald-500/15 border-emerald-400/40',
    titleText: 'text-emerald-100',
    iconColor: 'text-emerald-400',
    inputBorder:
      'border-emerald-500/35 focus:border-emerald-400 focus:shadow-[0_0_15px_rgba(52,211,153,0.35)]',
    autoLabel: 'text-emerald-300/75',
    resetBtn:
      'text-emerald-200 hover:text-white bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-400/40',
    addBreakBtn:
      'text-emerald-200 hover:text-white bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-400/40',
    breakChipBorder: 'border-emerald-500/25 hover:border-emerald-400/50',
    breakDuration: 'text-emerald-300 bg-emerald-500/10',
    breakInputFocus: 'focus:border-emerald-400',
    summaryText: 'text-emerald-300',
    todayRing: 'ring-1 ring-emerald-400/70',
  },
  do: {
    panelClass: 'glass-day glass-day-do',
    headerBorder: 'border-amber-400/15',
    shortTag: 'text-amber-300 bg-amber-500/15 border-amber-400/40',
    titleText: 'text-amber-100',
    iconColor: 'text-amber-400',
    inputBorder:
      'border-amber-500/35 focus:border-amber-400 focus:shadow-[0_0_15px_rgba(251,191,36,0.35)]',
    autoLabel: 'text-amber-300/75',
    resetBtn:
      'text-amber-200 hover:text-white bg-amber-500/15 hover:bg-amber-500/25 border-amber-400/40',
    addBreakBtn:
      'text-amber-200 hover:text-white bg-amber-500/15 hover:bg-amber-500/25 border-amber-400/40',
    breakChipBorder: 'border-amber-500/25 hover:border-amber-400/50',
    breakDuration: 'text-amber-300 bg-amber-500/10',
    breakInputFocus: 'focus:border-amber-400',
    summaryText: 'text-amber-300',
    todayRing: 'ring-1 ring-amber-400/70',
  },
  fr: {
    panelClass: 'glass-day glass-day-fr',
    headerBorder: 'border-orange-400/15',
    shortTag: 'text-orange-300 bg-orange-500/15 border-orange-400/40',
    titleText: 'text-orange-100',
    iconColor: 'text-orange-400',
    inputBorder:
      'border-orange-500/35 focus:border-orange-400 focus:shadow-[0_0_15px_rgba(251,146,60,0.35)]',
    autoLabel: 'text-orange-300/75',
    resetBtn:
      'text-orange-200 hover:text-white bg-orange-500/15 hover:bg-orange-500/25 border-orange-400/40',
    addBreakBtn:
      'text-orange-200 hover:text-white bg-orange-500/15 hover:bg-orange-500/25 border-orange-400/40',
    breakChipBorder: 'border-orange-500/25 hover:border-orange-400/50',
    breakDuration: 'text-orange-300 bg-orange-500/10',
    breakInputFocus: 'focus:border-orange-400',
    summaryText: 'text-orange-300',
    todayRing: 'ring-1 ring-orange-400/70',
  },
  sa: {
    panelClass: 'glass-day glass-day-sa',
    headerBorder: 'border-purple-400/15',
    shortTag: 'text-purple-300 bg-purple-500/15 border-purple-400/40',
    titleText: 'text-purple-100',
    iconColor: 'text-purple-400',
    inputBorder:
      'border-purple-500/35 focus:border-purple-400 focus:shadow-[0_0_15px_rgba(192,132,252,0.35)]',
    autoLabel: 'text-purple-300/75',
    resetBtn:
      'text-purple-200 hover:text-white bg-purple-500/15 hover:bg-purple-500/25 border-purple-400/40',
    addBreakBtn:
      'text-purple-200 hover:text-white bg-purple-500/15 hover:bg-purple-500/25 border-purple-400/40',
    breakChipBorder: 'border-purple-500/25 hover:border-purple-400/50',
    breakDuration: 'text-purple-300 bg-purple-500/10',
    breakInputFocus: 'focus:border-purple-400',
    summaryText: 'text-purple-300',
    todayRing: 'ring-1 ring-purple-400/70',
  },
  so: {
    panelClass: 'glass-day glass-day-so',
    headerBorder: 'border-pink-400/15',
    shortTag: 'text-pink-300 bg-pink-500/15 border-pink-400/40',
    titleText: 'text-pink-100',
    iconColor: 'text-pink-400',
    inputBorder:
      'border-pink-500/35 focus:border-pink-400 focus:shadow-[0_0_15px_rgba(244,114,182,0.35)]',
    autoLabel: 'text-pink-300/75',
    resetBtn:
      'text-pink-200 hover:text-white bg-pink-500/15 hover:bg-pink-500/25 border-pink-400/40',
    addBreakBtn:
      'text-pink-200 hover:text-white bg-pink-500/15 hover:bg-pink-500/25 border-pink-400/40',
    breakChipBorder: 'border-pink-500/25 hover:border-pink-400/50',
    breakDuration: 'text-pink-300 bg-pink-500/10',
    breakInputFocus: 'focus:border-pink-400',
    summaryText: 'text-pink-300',
    todayRing: 'ring-1 ring-pink-400/70',
  },
};

const DAY_THEME_KEYS = ['mo', 'di', 'mi', 'do', 'fr', 'sa', 'so'];

interface DayCardProps {
  day: DayData;
  index: number;
  dateLabel?: string;
  isToday?: boolean;
  timeFormat: TimeDisplayFormat;
  baseWeeklyTarget: number;
  onUpdateStartTime: (index: number, val: string) => void;
  onUpdateEndTime: (index: number, val: string) => void;
  onUpdateWorkWindow: (index: number, field: 'windowStart' | 'windowEnd', val: string) => void;
  onResetToAuto: (index: number) => void;
  onToggleVacation: (index: number, isChecked: boolean) => void;
  onAddBreak: (index: number) => void;
  onDeleteBreak: (dayIndex: number, breakIndex: number) => void;
  onUpdateBreak: (dayIndex: number, breakIndex: number, field: 'start' | 'end', val: string) => void;
}

export const DayCard: React.FC<DayCardProps> = React.memo(
  ({
    day,
    index,
    dateLabel,
    isToday = false,
    timeFormat,
    baseWeeklyTarget,
    onUpdateStartTime,
    onUpdateEndTime,
    onUpdateWorkWindow,
    onResetToAuto,
    onToggleVacation,
    onAddBreak,
    onDeleteBreak,
    onUpdateBreak,
  }) => {
    const breakdown = calculateDayBreakdown(day);
    const dayWorkHours = breakdown.netMinutes / 60;
    const dayBreakMinutes = breakdown.breakMinutes;
    const grossMinutes = breakdown.grossMinutes;
    const clippedMinutes = breakdown.clippedMinutes;
    const vacationDeductionHours = baseWeeklyTarget / 5;

    const windowStart = day.windowStart || DEFAULT_WINDOW_START;
    const windowEnd = day.windowEnd || DEFAULT_WINDOW_END;
    const isWindowInvalid = timeToMinutes(windowEnd) <= timeToMinutes(windowStart);
    const isEndBeforeStart =
      !day.vacation && timeToMinutes(day.endTime) < timeToMinutes(day.startTime);

    const theme = DAY_THEMES[day.id] || DAY_THEMES[DAY_THEME_KEYS[index % DAY_THEME_KEYS.length]];

    return (
      <article
        id={`day-card-${day.id}`}
        className={`${theme.panelClass} rounded-2xl p-4 sm:p-5 mb-4 sm:mb-5 scroll-mt-6 ${
          day.vacation ? 'day-vacation opacity-55' : ''
        } ${isToday ? theme.todayRing : ''}`}
      >
        {/* Day Header */}
        <div
          className={`flex flex-wrap items-center justify-between gap-2.5 pb-3 mb-3.5 sm:mb-4 border-b ${theme.headerBorder}`}
        >
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <span
              className={`font-['Orbitron'] text-xs font-bold tracking-widest uppercase px-2 py-1 rounded-md border ${theme.shortTag}`}
            >
              {day.shortName}
            </span>
            <span className={`font-['Orbitron'] text-base sm:text-xl font-bold tracking-wider ${theme.titleText}`}>
              {day.name}
            </span>
            {dateLabel && (
              <span className="font-mono text-xs sm:text-sm text-slate-400 tabular-nums">
                {dateLabel}
              </span>
            )}
            {isToday && (
              <span className={`text-xs font-['Orbitron'] font-bold uppercase tracking-wider ${theme.summaryText}`}>
                · Heute
              </span>
            )}

            {/* Status Text */}
            <span className="text-xs font-['Rajdhani'] font-semibold tracking-wider uppercase text-slate-400">
              {day.vacation ? (
                day.isWeekend ? (
                  <span className={theme.summaryText}>Frei · Wochenende</span>
                ) : (
                  <span className="text-rose-300">
                    Urlaub · -{formatHours(vacationDeductionHours, timeFormat)}
                  </span>
                )
              ) : day.isWeekend ? (
                <span className="text-emerald-300">Wochenende aktiv</span>
              ) : day.isManualEnd ? (
                <span>Fixiert</span>
              ) : (
                <span>Auto-Horizon</span>
              )}
            </span>
          </div>

          {/* Urlaub Checkbox */}
          <label className="flex items-center gap-2 cursor-pointer select-none group min-h-[36px] py-1">
            <input
              type="checkbox"
              checked={day.vacation}
              onChange={(e) => onToggleVacation(index, e.target.checked)}
              className="w-5 h-5 sm:w-4 sm:h-4 rounded appearance-none border border-rose-500/60 checked:bg-rose-500 checked:border-rose-400 checked:shadow-[0_0_10px_#ff007f] relative cursor-pointer transition-all checked:after:content-['✓'] checked:after:text-white checked:after:text-[11px] checked:after:font-black checked:after:absolute checked:after:top-1/2 checked:after:left-1/2 checked:after:-translate-x-1/2 checked:after:-translate-y-1/2"
            />
            <span className="text-xs sm:text-sm font-semibold tracking-wide text-slate-300 group-hover:text-rose-300 flex items-center gap-1.5 transition-colors">
              <Palmtree className="w-3.5 h-3.5 text-rose-400" />
              <span>{day.isWeekend ? 'Urlaub / Frei' : 'Urlaub (-1/5)'}</span>
            </span>
          </label>
        </div>

        {/* Core Working Times Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-6 items-end mb-3.5 sm:mb-4">
          {/* Beginn */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs uppercase tracking-widest text-slate-400 font-semibold flex items-center gap-1.5">
              <Clock className={`w-3.5 h-3.5 ${theme.iconColor}`} />
              <span>Beginn</span>
            </label>
            <TimeInput
              value={day.startTime}
              disabled={day.vacation}
              ariaLabel={`${day.name} Arbeitsbeginn`}
              onChange={(val) => onUpdateStartTime(index, val)}
              wrapperClassName="w-full"
              className={`w-full min-h-[44px] bg-[#050a18]/70 border ${theme.inputBorder} disabled:opacity-40 disabled:cursor-not-allowed rounded-lg pl-2.5 sm:pl-3 py-2 font-['Orbitron'] text-base text-white outline-none transition-all`}
            />
          </div>

          {/* Ende with Auto/Manual toggle */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-1">
              <label className="text-xs uppercase tracking-widest text-slate-400 font-semibold flex items-center gap-1">
                <Clock className={`w-3.5 h-3.5 ${theme.iconColor}`} />
                <span>Ende</span>
              </label>

              {day.isManualEnd ? (
                <button
                  type="button"
                  onClick={() => onResetToAuto(index)}
                  disabled={day.vacation}
                  className={`flex items-center gap-1 text-[11px] font-['Orbitron'] border px-1.5 py-0.5 rounded transition-all cursor-pointer disabled:opacity-30 ${theme.resetBtn}`}
                  title="Endzeit zurück auf automatischen Vorschlag setzen"
                >
                  <RotateCcw className="w-2.5 h-2.5" />
                  <span>Auto</span>
                </button>
              ) : (
                <span className={`text-[10px] font-['Orbitron'] tracking-wider ${theme.autoLabel}`}>
                  (Auto)
                </span>
              )}
            </div>

            <TimeInput
              value={day.endTime}
              disabled={day.vacation}
              ariaLabel={`${day.name} Arbeitsende`}
              onChange={(val) => onUpdateEndTime(index, val)}
              wrapperClassName="w-full"
              title={
                day.isManualEnd
                  ? 'Manuell festgelegte Endzeit (z. B. 16:30 oder 1630 tippen). Klicke Auto für Vorschlag.'
                  : 'Vorgeschlagene Endzeit basierend auf Reststunden. Einfach tippen zum Überschreiben.'
              }
              className={`w-full min-h-[44px] rounded-lg pl-2.5 sm:pl-3 py-2 font-['Orbitron'] text-base outline-none transition-all disabled:opacity-40 disabled:cursor-not-allowed ${
                !day.isManualEnd
                  ? 'suggested-time-input'
                  : isEndBeforeStart
                    ? 'bg-[#050a18]/70 border border-rose-500/70 text-rose-200'
                    : `bg-[#050a18]/70 border text-white ${theme.inputBorder}`
              }`}
            />
          </div>

          {/* Geleistet (Netto) */}
          <div className="col-span-2 sm:col-span-1 flex sm:flex-col items-center sm:items-end justify-between gap-1.5 pt-1 sm:pt-0 border-t border-white/[0.05] sm:border-t-0 sm:text-right">
            <label className="text-xs uppercase tracking-widest text-slate-400 font-semibold sm:text-right">
              Geleistet (Netto)
            </label>
            <div className="flex flex-col items-end justify-center sm:h-11">
              {day.vacation ? (
                <span
                  className={`text-sm font-['Orbitron'] font-semibold ${
                    day.isWeekend ? theme.summaryText : 'text-rose-400'
                  }`}
                >
                  {day.isWeekend ? 'FREI' : `URLAUB (-${formatHours(vacationDeductionHours, timeFormat)})`}
                </span>
              ) : isEndBeforeStart ? (
                <span className="text-xs font-['Rajdhani'] font-semibold text-rose-400">
                  Ende liegt vor Beginn
                </span>
              ) : (
                <>
                  <span className={`font-['Orbitron'] text-lg sm:text-xl font-bold tabular-nums ${theme.summaryText}`}>
                    {formatHours(dayWorkHours, timeFormat)}
                  </span>
                  <span className="text-[11px] font-['Rajdhani'] text-slate-400 text-right tabular-nums">
                    {Math.floor(grossMinutes / 60)}h {grossMinutes % 60}m brutto
                    {dayBreakMinutes > 0 && ` · ${dayBreakMinutes}m Pause`}
                    {clippedMinutes > 0 && ` · ${clippedMinutes}m außerh.`}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Arbeitszeitbereich */}
        <div
          className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-black/25 border rounded-xl px-3 sm:px-3.5 py-2.5 mb-3 transition-all ${
            isWindowInvalid && !day.vacation
              ? 'border-rose-500/50 shadow-[0_0_10px_rgba(255,0,127,0.18)]'
              : 'border-white/[0.06]'
          }`}
        >
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <CalendarClock className={`w-3.5 h-3.5 ${theme.iconColor} shrink-0`} />
            <span className="text-xs uppercase tracking-widest text-slate-300 font-semibold">
              Arbeitszeitbereich
            </span>
            {!day.vacation && isWindowInvalid ? (
              <span className="text-xs font-['Rajdhani'] font-semibold text-rose-400">
                · Ende muss nach Beginn liegen
              </span>
            ) : !day.vacation && clippedMinutes > 0 ? (
              <span className="text-xs font-['Rajdhani'] font-semibold text-amber-300">
                · {clippedMinutes} Min. außerhalb (nicht berechnet)
              </span>
            ) : (
              <span className="text-xs font-['Rajdhani'] text-slate-400">
                · Nur Zeit in diesem Fenster wird gezählt
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <TimeInput
              value={windowStart}
              disabled={day.vacation}
              compact
              onChange={(val) => onUpdateWorkWindow(index, 'windowStart', val)}
              ariaLabel={`${day.name} Arbeitszeitbereich Beginn`}
              wrapperClassName="flex-1 sm:flex-none sm:w-28"
              className={`w-full min-h-[38px] bg-[#050a18]/80 border border-white/15 rounded-lg pl-2.5 py-1 text-sm sm:text-xs font-['Orbitron'] text-slate-100 outline-none disabled:opacity-40 disabled:cursor-not-allowed transition-all ${theme.breakInputFocus}`}
            />
            <span className="text-xs text-slate-400 shrink-0">bis</span>
            <TimeInput
              value={windowEnd}
              disabled={day.vacation}
              compact
              onChange={(val) => onUpdateWorkWindow(index, 'windowEnd', val)}
              ariaLabel={`${day.name} Arbeitszeitbereich Ende`}
              wrapperClassName="flex-1 sm:flex-none sm:w-28"
              className={`w-full min-h-[38px] bg-[#050a18]/80 border border-white/15 rounded-lg pl-2.5 py-1 text-sm sm:text-xs font-['Orbitron'] text-slate-100 outline-none disabled:opacity-40 disabled:cursor-not-allowed transition-all ${theme.breakInputFocus}`}
            />
          </div>
        </div>

        {/* Pausen-Bereich */}
        <div className="bg-black/30 border border-white/[0.06] rounded-xl p-3 sm:p-4 mt-3">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
            <div className="flex items-center gap-2">
              <Coffee className={`w-3.5 h-3.5 ${theme.iconColor}`} />
              <span className="text-xs uppercase tracking-widest text-slate-300 font-semibold">
                Pausenzeiten
              </span>
              {dayBreakMinutes > 0 && !day.vacation && (
                <span className={`text-xs font-['Rajdhani'] font-semibold ${theme.summaryText}`}>
                  · {dayBreakMinutes} Min.
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => onAddBreak(index)}
              disabled={day.vacation || day.breaks.length >= 20}
              className={`flex items-center gap-1 px-2.5 py-1.5 text-xs font-['Orbitron'] border rounded-lg transition-all cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed min-h-[34px] ${theme.addBreakBtn}`}
              title={day.breaks.length >= 20 ? 'Maximal 20 Pausen pro Tag' : 'Neue Pause hinzufügen'}
            >
              <Plus className="w-3 h-3" />
              <span>Pause +</span>
            </button>
          </div>

          {day.breaks.length > 0 ? (
            <div className="flex flex-col sm:flex-row sm:flex-wrap gap-2">
              {day.breaks.map((b, bIdx) => {
                const breakDuration = calculateBreakDurationMinutes(b);
                const isInvalid = timeToMinutes(b.end) <= timeToMinutes(b.start);

                return (
                  <div
                    key={b.id || bIdx}
                    className={`flex items-center gap-1.5 bg-[#090f20]/90 border rounded-lg px-2.5 py-1.5 transition-all w-full sm:w-auto ${
                      isInvalid
                        ? 'border-rose-500/50 shadow-[0_0_10px_rgba(255,0,127,0.2)]'
                        : theme.breakChipBorder
                    }`}
                  >
                    <span className="text-[11px] font-['Rajdhani'] text-slate-400 font-bold uppercase shrink-0">
                      P{bIdx + 1}
                    </span>

                    <TimeInput
                      value={b.start}
                      disabled={day.vacation}
                      compact
                      ariaLabel={`${day.name} Pause ${bIdx + 1} Beginn`}
                      onChange={(val) => onUpdateBreak(index, bIdx, 'start', val)}
                      wrapperClassName="flex-1 sm:flex-none sm:w-[6.5rem]"
                      className={`w-full min-h-[36px] bg-black/50 border border-white/10 rounded pl-2 py-0.5 text-sm sm:text-xs font-['Orbitron'] text-slate-100 outline-none ${theme.breakInputFocus}`}
                    />

                    <span className="text-xs text-slate-400 shrink-0">bis</span>

                    <TimeInput
                      value={b.end}
                      disabled={day.vacation}
                      compact
                      ariaLabel={`${day.name} Pause ${bIdx + 1} Ende`}
                      onChange={(val) => onUpdateBreak(index, bIdx, 'end', val)}
                      wrapperClassName="flex-1 sm:flex-none sm:w-[6.5rem]"
                      className={`w-full min-h-[36px] bg-black/50 border border-white/10 rounded pl-2 py-0.5 text-sm sm:text-xs font-['Orbitron'] text-slate-100 outline-none ${theme.breakInputFocus}`}
                    />

                    <span
                      className={`text-[11px] font-['Orbitron'] px-1.5 py-0.5 rounded shrink-0 tabular-nums ${
                        isInvalid ? 'text-rose-400 bg-rose-500/10' : theme.breakDuration
                      }`}
                      title={
                        isInvalid
                          ? 'Ungültige Pause: Ende liegt vor Beginn'
                          : `Dauer: ${breakDuration} Minuten`
                      }
                    >
                      {isInvalid ? '!' : `${breakDuration}m`}
                    </span>

                    <button
                      type="button"
                      onClick={() => onDeleteBreak(index, bIdx)}
                      disabled={day.vacation}
                      className="text-slate-400 hover:text-rose-400 p-1.5 min-w-[34px] min-h-[34px] flex items-center justify-center transition-colors cursor-pointer disabled:opacity-30 shrink-0"
                      title="Diese Pause löschen"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-xs text-slate-500 italic py-1">
              Keine Pausen eingetragen. Volle Anwesenheitszeit wird als Arbeitszeit gerechnet.
            </div>
          )}
        </div>
      </article>
    );
  }
);
