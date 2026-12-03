import React, { useEffect } from 'react';
import { Clock, X, RefreshCw, Check } from 'lucide-react';

interface ClockInConfirmModalProps {
  isOpen: boolean;
  dayName: string;
  existingStart: string;
  newTime: string;
  onOverwrite: () => void;
  onKeepExisting: () => void;
  onCancel: () => void;
}

export const ClockInConfirmModal: React.FC<ClockInConfirmModalProps> = ({
  isOpen,
  dayName,
  existingStart,
  newTime,
  onOverwrite,
  onKeepExisting,
  onCancel,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onCancel]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="clockin-confirm-title"
    >
      <div className="relative w-full max-w-md bg-[#090f20] border border-cyan-400/40 rounded-2xl p-5 sm:p-6 shadow-[0_0_36px_rgba(34,211,238,0.22)]">
        <div className="flex items-center justify-between pb-3 mb-4 border-b border-white/[0.08]">
          <div className="flex items-center gap-2 text-cyan-300">
            <Clock className="w-5 h-5 shrink-0" />
            <h2
              id="clockin-confirm-title"
              className="font-['Orbitron'] text-sm sm:text-base font-bold tracking-wider text-white"
            >
              Beginn bereits eingetragen
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg transition-colors cursor-pointer"
            aria-label="Dialog schließen"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-sm text-slate-300 mb-4 font-['Rajdhani'] leading-relaxed">
          Für <span className="text-white font-semibold">{dayName}</span> ist bereits ein Beginn
          eingetragen. Soll dieser Wert mit der aktuellen Uhrzeit überschrieben werden oder erhalten
          bleiben?
        </p>

        <div className="grid grid-cols-2 gap-3 mb-5 p-3.5 rounded-xl bg-slate-950/70 border border-white/[0.08]">
          <div>
            <div className="text-[11px] uppercase tracking-widest text-slate-400 font-['Rajdhani'] font-semibold">
              Bisheriger Beginn
            </div>
            <div className="font-['Orbitron'] text-xl font-bold text-cyan-300 tabular-nums mt-0.5">
              {existingStart} Uhr
            </div>
          </div>
          <div className="border-l border-white/[0.08] pl-3">
            <div className="text-[11px] uppercase tracking-widest text-slate-400 font-['Rajdhani'] font-semibold">
              Aktuelle Zeit
            </div>
            <div className="font-['Orbitron'] text-xl font-bold text-emerald-300 tabular-nums mt-0.5">
              {newTime} Uhr
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onOverwrite}
            className="w-full min-h-[46px] flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-['Orbitron'] font-bold tracking-wider text-slate-950 bg-emerald-400 hover:bg-emerald-300 active:scale-[0.98] border border-emerald-300 shadow-[0_0_18px_rgba(16,185,129,0.32)] transition-all cursor-pointer"
          >
            <RefreshCw className="w-4 h-4 shrink-0" />
            <span>Mit {newTime} Uhr überschreiben</span>
          </button>

          <button
            type="button"
            onClick={onKeepExisting}
            className="w-full min-h-[46px] flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-['Orbitron'] font-bold tracking-wider text-cyan-100 bg-cyan-500/15 hover:bg-cyan-500/25 active:scale-[0.98] border border-cyan-400/45 transition-all cursor-pointer"
          >
            <Check className="w-4 h-4 shrink-0 text-cyan-300" />
            <span>{existingStart} Uhr behalten &amp; starten</span>
          </button>

          <button
            type="button"
            onClick={onCancel}
            className="w-full min-h-[40px] px-4 py-2 rounded-xl text-xs font-['Orbitron'] tracking-wider text-slate-400 hover:text-white hover:bg-white/[0.05] transition-all cursor-pointer"
          >
            Abbrechen
          </button>
        </div>
      </div>
    </div>
  );
};
