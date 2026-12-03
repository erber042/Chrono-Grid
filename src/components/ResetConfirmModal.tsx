import React, { useEffect } from 'react';
import { AlertTriangle, X, RotateCcw, BookmarkCheck, Trash2 } from 'lucide-react';

interface ResetConfirmModalProps {
  isOpen: boolean;
  weekLabel?: string;
  hasCustomTemplate: boolean;
  savedAt?: string | null;
  onClose: () => void;
  onConfirmReset: () => void;
  onConfirmFactoryReset: () => void;
  onSaveCurrentAsReset: () => void;
  onClearResetTemplate: () => void;
}

function formatSavedTimestamp(iso?: string | null): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(date.getDate())}.${pad(date.getMonth() + 1)}.${date.getFullYear()}, ${pad(
    date.getHours()
  )}:${pad(date.getMinutes())} Uhr`;
}

export const ResetConfirmModal: React.FC<ResetConfirmModalProps> = ({
  isOpen,
  weekLabel,
  hasCustomTemplate,
  savedAt,
  onClose,
  onConfirmReset,
  onConfirmFactoryReset,
  onSaveCurrentAsReset,
  onClearResetTemplate,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const formattedDate = formatSavedTimestamp(savedAt);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="reset-modal-title"
    >
      <div className="relative w-full max-w-md bg-[#090f20] border border-rose-500/40 rounded-2xl p-6 shadow-[0_0_35px_rgba(255,0,127,0.25)]">
        <div className="flex items-center justify-between pb-3 mb-4 border-b border-white/[0.08]">
          <div className="flex items-center gap-2 text-rose-400">
            <AlertTriangle className="w-5 h-5" />
            <h2
              id="reset-modal-title"
              className="font-['Orbitron'] text-base font-bold tracking-wider text-white"
            >
              {weekLabel ? `${weekLabel} zurücksetzen?` : 'Woche zurücksetzen?'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-white rounded-lg transition-colors cursor-pointer"
            aria-label="Dialog schließen"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {hasCustomTemplate ? (
          <div className="mb-4 px-3.5 py-2.5 rounded-xl bg-amber-500/10 border border-amber-400/30 text-amber-100 text-xs font-['Rajdhani'] leading-relaxed">
            <div className="font-['Orbitron'] text-[11px] font-bold tracking-wider text-amber-300 uppercase mb-0.5">
              Eigene Vorlage aktiv
            </div>
            <div>
              {formattedDate
                ? `Gespeichert am ${formattedDate}. Beim Zurücksetzen werden Ihre gespeicherten Ziele, Zeiten, Bereiche und Pausen wiederhergestellt (nur für die aktive Woche).`
                : 'Beim Zurücksetzen werden Ihre gespeicherten Ziele, Zeiten, Bereiche und Pausen wiederhergestellt.'}
            </div>
          </div>
        ) : (
          <p className="text-sm text-slate-300 mb-5 font-['Rajdhani'] leading-relaxed">
            Möchten Sie alle eingegebenen Zeiten, manuellen Anpassungen und zusätzlichen Pausen für
            diese Woche wirklich auf die Werkseinstellungen zurücksetzen?
          </p>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-['Orbitron'] text-slate-300 hover:text-white bg-white/[0.04] hover:bg-white/[0.08] transition-all cursor-pointer whitespace-nowrap"
          >
            Abbrechen
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirmReset();
              onClose();
            }}
            className="flex items-center gap-2 px-5 py-2 rounded-lg text-xs font-['Orbitron'] font-bold text-white bg-rose-600 hover:bg-rose-500 shadow-[0_0_15px_#ff007f] transition-all cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{hasCustomTemplate ? 'Auf Vorlage zurücksetzen' : 'Ja, zurücksetzen'}</span>
          </button>
        </div>

        {/* Secondary Template Management Row */}
        <div className="mt-5 pt-4 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-2 text-xs">
          <button
            type="button"
            onClick={() => {
              onSaveCurrentAsReset();
              onClose();
            }}
            className="inline-flex items-center gap-1.5 text-amber-300 hover:text-amber-100 font-['Rajdhani'] font-semibold transition-colors cursor-pointer"
          >
            <BookmarkCheck className="w-3.5 h-3.5" />
            <span>
              {hasCustomTemplate
                ? 'Vorlage mit aktuellen Eingaben überschreiben'
                : 'Aktuelle Eingaben als Vorlage speichern'}
            </span>
          </button>

          {hasCustomTemplate && (
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  onConfirmFactoryReset();
                  onClose();
                }}
                className="text-slate-400 hover:text-white font-['Rajdhani'] font-semibold transition-colors cursor-pointer"
              >
                Werkseinstellungen
              </button>
              <button
                type="button"
                onClick={() => {
                  onClearResetTemplate();
                }}
                className="inline-flex items-center gap-1 text-rose-400 hover:text-rose-300 font-['Rajdhani'] font-semibold transition-colors cursor-pointer"
                title="Gespeicherte Vorlage löschen"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Vorlage löschen</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
