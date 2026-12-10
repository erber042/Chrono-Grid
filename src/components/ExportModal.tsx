import React, { useEffect, useState } from 'react';
import { X, Check, Copy, FileText, Download } from 'lucide-react';
import { DayData, TimeDisplayFormat, WeekKey, WeekSummary } from '../types';
import {
  calculateDayWorkHours,
  formatHours,
  formatShortDayDate,
  formatSignedMinutes,
  formatWeekRangeLabel,
  getWeekDates,
} from '../utils/timeCalculations';
import { formatExportTimestamp } from '../utils/jsonBackup';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  weekKey: WeekKey;
  days: DayData[];
  baseWeeklyTarget: number;
  overtimeTarget: number;
  timeFormat: TimeDisplayFormat;
  summary: WeekSummary;
  onReportDownloaded?: (filename: string) => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  onClose,
  weekKey,
  days,
  baseWeeklyTarget,
  overtimeTarget,
  timeFormat,
  summary,
  onReportDownloaded,
}) => {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const weekMeta = formatWeekRangeLabel(weekKey);
  const weekDates = getWeekDates(weekKey);

  const generateReportText = (): string => {
    const lines: string[] = [];
    lines.push('========================================');
    lines.push('CHRONO // GRID - WOCHENARBEITSZEIT-BERICHT');
    lines.push(`${weekMeta.kwLabel} (${weekMeta.rangeLabel})`);
    lines.push('========================================');
    lines.push(`Basis-Wochensoll:       ${formatHours(baseWeeklyTarget, timeFormat)}`);
    lines.push(
      `Geplante Überstunden:   ${formatSignedMinutes(Math.round(overtimeTarget * 60), timeFormat)}`
    );
    lines.push(
      `Urlaubstage (Werktage): ${summary.weekdayVacationCount} (-${formatHours(summary.vacationReductionHours, timeFormat)})`
    );
    lines.push(`Effektives Wochensoll:  ${formatHours(summary.netWeeklyTargetHours, timeFormat)}`);
    lines.push('----------------------------------------');
    lines.push('TAGE & ARBEITSZEITEN:');

    days.forEach((day, idx) => {
      const dateSuffix = weekDates[idx] ? ` (${formatShortDayDate(weekDates[idx])})` : '';
      const label = `${day.name}${dateSuffix}`.padEnd(19);
      if (day.vacation) {
        lines.push(`• ${label}: [${day.isWeekend ? 'FREI / WOCHENENDE' : 'URLAUB'}]`);
      } else {
        const hours = calculateDayWorkHours(day);
        const breaksStr = day.breaks.map((b) => `${b.start}-${b.end}`).join(', ') || 'Keine';
        const winStr = `${day.windowStart || '06:00'}-${day.windowEnd || '18:00'}`;
        lines.push(
          `• ${label}: ${day.startTime} - ${day.endTime} | Netto: ${formatHours(hours, timeFormat).padEnd(8)} | Bereich: ${winStr} | Pausen: ${breaksStr}`
        );
      }
    });

    lines.push('----------------------------------------');
    lines.push(`GESAMT GELEISTET:       ${formatHours(summary.totalWorkedHours, timeFormat)}`);
    lines.push(`OFFENES REST-SOLL:      ${formatHours(summary.remainingHours, timeFormat)}`);
    lines.push(
      `SALDO (DIFFERENZ):      ${formatSignedMinutes(summary.balanceMinutes, timeFormat)}`
    );
    lines.push('========================================');

    return lines.join('\n');
  };

  const reportText = generateReportText();

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(reportText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
    }
  };

  const handleDownloadTxt = () => {
    const filename = `chrono-grid-wochenbericht_${weekKey}_${formatExportTimestamp(new Date())}.txt`;
    const blob = new Blob([reportText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    onReportDownloaded?.(filename);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-md"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-report-title"
    >
      <div className="relative w-full max-w-2xl max-h-[90vh] flex flex-col bg-[#090f20] border border-cyan-500/30 rounded-2xl p-4 sm:p-6 shadow-[0_0_40px_rgba(0,242,254,0.2)]">
        <div className="flex items-center justify-between pb-3 sm:pb-4 mb-3 sm:mb-4 border-b border-white/[0.08] shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <FileText className="w-5 h-5 text-cyan-400 shrink-0" />
            <h2
              id="export-report-title"
              className="font-['Orbitron'] text-base sm:text-lg font-bold text-white tracking-wider truncate"
            >
              Wochenbericht · {weekMeta.kwLabel}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-white/[0.06] transition-colors cursor-pointer shrink-0"
            aria-label="Bericht schließen"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mb-4 sm:mb-5 min-h-0 flex-1">
          <pre className="w-full h-64 sm:h-72 bg-black/60 border border-cyan-500/20 rounded-xl p-3.5 sm:p-4 text-[11px] sm:text-xs font-mono text-cyan-200 overflow-auto selection:bg-cyan-500/30 whitespace-pre">
            {reportText}
          </pre>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:items-center sm:justify-end gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="col-span-2 sm:col-span-1 order-3 sm:order-1 px-4 py-2.5 rounded-lg text-xs font-['Orbitron'] text-slate-300 hover:text-white bg-white/[0.04] hover:bg-white/[0.08] transition-all cursor-pointer min-h-[44px] whitespace-nowrap"
          >
            Schließen
          </button>
          <button
            type="button"
            onClick={handleDownloadTxt}
            className="order-1 sm:order-2 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-['Orbitron'] font-bold text-emerald-100 bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/50 transition-all cursor-pointer min-h-[44px] whitespace-nowrap"
          >
            <Download className="w-4 h-4 text-emerald-300 shrink-0" />
            <span>Als .txt laden</span>
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="order-2 sm:order-3 flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 rounded-lg text-xs font-['Orbitron'] font-bold text-black bg-cyan-400 hover:bg-cyan-300 shadow-[0_0_15px_#00f2fe] transition-all cursor-pointer min-h-[44px] whitespace-nowrap"
          >
            {copied ? (
              <Check className="w-4 h-4 text-black shrink-0" />
            ) : (
              <Copy className="w-4 h-4 text-black shrink-0" />
            )}
            <span>{copied ? 'Kopiert!' : 'Kopieren'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
