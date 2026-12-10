import React, { useEffect, useState } from 'react';
import { Target, TrendingUp, Hourglass, Scale } from 'lucide-react';
import { TimeDisplayFormat, WeekSummary } from '../types';
import { formatHours } from '../utils/timeCalculations';

interface ConfigStatsPanelProps {
  baseWeeklyTarget: number;
  overtimeTarget: number;
  timeFormat: TimeDisplayFormat;
  summary: WeekSummary;
  onChangeBaseTarget: (val: number) => void;
  onChangeOvertimeTarget: (val: number) => void;
}

export const ConfigStatsPanel: React.FC<ConfigStatsPanelProps> = ({
  baseWeeklyTarget,
  overtimeTarget,
  timeFormat,
  summary,
  onChangeBaseTarget,
  onChangeOvertimeTarget,
}) => {
  const PRESET_HOURS = [35, 38.5, 40];

  const [baseDraft, setBaseDraft] = useState<string>(String(baseWeeklyTarget));
  const [baseFocused, setBaseFocused] = useState(false);

  const [overtimeDraft, setOvertimeDraft] = useState<string>(String(overtimeTarget));
  const [overtimeFocused, setOvertimeFocused] = useState(false);

  useEffect(() => {
    if (!baseFocused) {
      setBaseDraft(String(baseWeeklyTarget));
    }
  }, [baseWeeklyTarget, baseFocused]);

  useEffect(() => {
    if (!overtimeFocused) {
      setOvertimeDraft(String(overtimeTarget));
    }
  }, [overtimeTarget, overtimeFocused]);

  const parseDecimal = (raw: string): number | null => {
    const normalized = raw.trim().replace(',', '.');
    if (normalized === '' || normalized === '-' || normalized === '+' || normalized === '.') {
      return null;
    }
    const num = Number(normalized);
    return Number.isFinite(num) ? num : null;
  };

  const handleBaseInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setBaseDraft(val);
    const parsed = parseDecimal(val);
    if (parsed !== null) {
      onChangeBaseTarget(Math.min(168, Math.max(0, parsed)));
    }
  };

  const handleBaseBlur = () => {
    setBaseFocused(false);
    const parsed = parseDecimal(baseDraft);
    const clamped = parsed !== null ? Math.min(168, Math.max(0, parsed)) : baseWeeklyTarget;
    onChangeBaseTarget(clamped);
    setBaseDraft(String(clamped));
  };

  const handleOvertimeInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setOvertimeDraft(val);
    const parsed = parseDecimal(val);
    if (parsed !== null) {
      onChangeOvertimeTarget(Math.min(100, Math.max(-100, parsed)));
    }
  };

  const handleOvertimeBlur = () => {
    setOvertimeFocused(false);
    const parsed = parseDecimal(overtimeDraft);
    const clamped = parsed !== null ? Math.min(100, Math.max(-100, parsed)) : overtimeTarget;
    onChangeOvertimeTarget(clamped);
    setOvertimeDraft(String(clamped));
  };

  const stepOvertime = (delta: number) => {
    const next = Math.min(100, Math.max(-100, Math.round((overtimeTarget + delta) * 100) / 100));
    onChangeOvertimeTarget(next);
    setOvertimeDraft(String(next));
  };

  const isBalanceNonNegative = summary.balanceMinutes >= 0;

  return (
    <section className="glass-panel rounded-2xl p-5 sm:p-6 mb-7 transition-all">
      {/* Top Config Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Basis-Wochenzeit */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <label
              htmlFor="baseTargetInput"
              className="text-xs uppercase tracking-widest text-slate-400 font-semibold flex items-center gap-1.5"
            >
              <Target className="w-3.5 h-3.5 text-cyan-400" />
              <span>Basis-Wochenzeit (h)</span>
            </label>
            <div className="flex items-center gap-1">
              {PRESET_HOURS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    onChangeBaseTarget(preset);
                    setBaseDraft(String(preset));
                  }}
                  className={`text-[10px] font-['Orbitron'] px-1.5 py-0.5 rounded transition-all cursor-pointer ${
                    baseWeeklyTarget === preset
                      ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/50 shadow-[0_0_8px_rgba(0,242,254,0.3)]'
                      : 'text-slate-500 hover:text-slate-300 bg-white/[0.02]'
                  }`}
                >
                  {preset}h
                </button>
              ))}
            </div>
          </div>
          <div className="relative">
            <input
              id="baseTargetInput"
              type="text"
              inputMode="decimal"
              value={baseDraft}
              onFocus={() => setBaseFocused(true)}
              onChange={handleBaseInputChange}
              onBlur={handleBaseBlur}
              onKeyDown={(e) => {
                if (e.key === 'Enter') e.currentTarget.blur();
              }}
              className="w-full bg-[#050a18]/70 border border-cyan-500/30 focus:border-cyan-400 focus:shadow-[0_0_15px_rgba(0,242,254,0.35)] rounded-lg px-3.5 py-2 pr-14 font-['Orbitron'] text-base text-white outline-none transition-all tabular-nums"
            />
            <span className="absolute right-3.5 top-2.5 text-xs font-['Orbitron'] text-cyan-400/60 pointer-events-none">
              HRS
            </span>
          </div>
        </div>

        {/* Geplante Überstunden */}
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="overtimeInput"
            className="text-xs uppercase tracking-widest text-slate-400 font-semibold flex items-center gap-1.5"
          >
            <TrendingUp className="w-3.5 h-3.5 text-purple-400" />
            <span>Geplante Überstunden (h)</span>
          </label>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => stepOvertime(-0.5)}
              className="w-10 h-10 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-cyan-500/20 text-slate-300 hover:text-white font-['Orbitron'] flex items-center justify-center transition-all cursor-pointer shrink-0"
              title="-0.5 Stunden"
            >
              -
            </button>
            <div className="relative flex-1">
              <input
                id="overtimeInput"
                type="text"
                inputMode="decimal"
                value={overtimeDraft}
                onFocus={() => setOvertimeFocused(true)}
                onChange={handleOvertimeInputChange}
                onBlur={handleOvertimeBlur}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') e.currentTarget.blur();
                }}
                className="w-full bg-[#050a18]/70 border border-cyan-500/30 focus:border-purple-400 focus:shadow-[0_0_15px_rgba(157,78,221,0.35)] rounded-lg px-3.5 py-2 pr-14 font-['Orbitron'] text-base text-white outline-none transition-all tabular-nums"
              />
              <span className="absolute right-3.5 top-2.5 text-xs font-['Orbitron'] text-purple-400/60 pointer-events-none">
                HRS
              </span>
            </div>
            <button
              type="button"
              onClick={() => stepOvertime(0.5)}
              className="w-10 h-10 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-cyan-500/20 text-slate-300 hover:text-white font-['Orbitron'] flex items-center justify-center transition-all cursor-pointer shrink-0"
              title="+0.5 Stunden"
            >
              +
            </button>
          </div>
        </div>

        {/* Effektives Wochensoll */}
        <div className="flex flex-col gap-1.5">
          <label className="text-xs uppercase tracking-widest text-slate-400 font-semibold flex items-center gap-1.5">
            <Scale className="w-3.5 h-3.5 text-cyan-300" />
            <span>Effektives Wochensoll</span>
          </label>
          <div className="h-10 bg-[#050a18]/80 border border-cyan-500/40 rounded-lg px-3.5 flex items-center justify-between gap-2 font-['Orbitron'] text-base font-bold text-cyan-300 shadow-[inset_0_0_10px_rgba(0,242,254,0.1)]">
            <span className="tabular-nums">{formatHours(summary.netWeeklyTargetHours, timeFormat)}</span>
            {summary.weekdayVacationCount > 0 && (
              <span className="text-[11px] font-['Rajdhani'] font-semibold text-rose-400 tracking-wide uppercase whitespace-nowrap">
                (-{formatHours(summary.vacationReductionHours, timeFormat)} Urlaub)
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Progress Bar towards Effective Target */}
      <div className="mt-5 pt-4 border-t border-white/[0.06]">
        <div className="flex justify-between items-center text-xs text-slate-400 mb-1.5 font-['Rajdhani']">
          <span className="tracking-widest uppercase">Wochen-Fortschritt</span>
          <span className="font-['Orbitron'] font-bold text-cyan-300 tabular-nums">
            {summary.progressPercent}%
          </span>
        </div>
        <div className="w-full h-2 bg-slate-900/80 rounded-full overflow-hidden border border-white/[0.06] relative">
          <div
            className="h-full bg-gradient-to-r from-cyan-500 via-teal-400 to-emerald-400 transition-all duration-300 shadow-[0_0_10px_#00f2fe]"
            style={{ width: `${Math.min(100, summary.progressPercent)}%` }}
          />
        </div>
      </div>

      {/* Summary KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 mt-5">
        <div className="bg-white/[0.02] border border-white/[0.06] rounded-xl p-3.5 text-center transition-all hover:border-cyan-500/30">
          <div className="text-xs uppercase tracking-widest text-slate-400 font-semibold flex items-center justify-center gap-1.5 mb-1">
            <TrendingUp className="w-3 h-3 text-cyan-400" />
            <span>Bereits Geleistet</span>
          </div>
          <div className="font-['Orbitron'] text-2xl font-bold text-cyan-300 drop-shadow-[0_0_10px_rgba(0,242,254,0.4)] tabular-nums">
            {formatHours(summary.totalWorkedHours, timeFormat)}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            {summary.completedWorkdaysCount} von {summary.activeWorkdaysCount} Arbeitstagen erfasst
          </div>
        </div>

        <div className="bg-white/[0.02] border border-white/[0.06] rounded-xl p-3.5 text-center transition-all hover:border-purple-500/30">
          <div className="text-xs uppercase tracking-widest text-slate-400 font-semibold flex items-center justify-center gap-1.5 mb-1">
            <Hourglass className="w-3 h-3 text-purple-400" />
            <span>Offenes Rest-Soll</span>
          </div>
          <div className="font-['Orbitron'] text-2xl font-bold text-purple-300 drop-shadow-[0_0_10px_rgba(157,78,221,0.4)] tabular-nums">
            {formatHours(summary.remainingHours, timeFormat)}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            {summary.remainingHours > 0 ? 'Wird auf offene Tage verteilt' : 'Sollzeit vollständig erreicht!'}
          </div>
        </div>

        <div className="bg-white/[0.02] border border-white/[0.06] rounded-xl p-3.5 text-center transition-all hover:border-emerald-500/30">
          <div className="text-xs uppercase tracking-widest text-slate-400 font-semibold flex items-center justify-center gap-1.5 mb-1">
            <Scale className="w-3 h-3 text-emerald-400" />
            <span>Wochen-Saldo</span>
          </div>
          <div
            className={`font-['Orbitron'] text-2xl font-bold tabular-nums drop-shadow-[0_0_10px_currentColor] ${
              isBalanceNonNegative ? 'text-[#00ff88]' : 'text-[#ff007f]'
            }`}
          >
            {summary.balanceMinutes > 0
              ? `+${formatHours(summary.balanceHours, timeFormat)}`
              : formatHours(summary.balanceHours, timeFormat)}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            {isBalanceNonNegative ? 'Im Plus / Zielzeit erreicht' : 'Verbleibende Arbeitszeit'}
          </div>
        </div>
      </div>
    </section>
  );
};
