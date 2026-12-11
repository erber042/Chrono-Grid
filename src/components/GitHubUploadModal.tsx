import React, { useEffect, useState } from 'react';
import {
  X,
  Download,
  ExternalLink,
  UploadCloud,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import {
  FIREBASE_AUTH_PROVIDERS_URL,
  FIREBASE_AUTH_SETTINGS_URL,
  FIREBASE_PROJECT_ID,
} from '../firebase';

interface GitHubUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDownloaded: () => void;
}

export const GitHubUploadModal: React.FC<GitHubUploadModalProps> = ({
  isOpen,
  onClose,
  onDownloaded,
}) => {
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setDownloadSuccess(false);
    setDownloadError(null);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleDownloadSingleFile = async () => {
    setIsDownloading(true);
    setDownloadError(null);
    try {
      const response = await fetch('./github-upload-index.html', { cache: 'no-store' });
      if (!response.ok) {
        throw new Error(`Datei konnte nicht geladen werden (HTTP ${response.status}).`);
      }
      const htmlText = await response.text();
      if (!htmlText.includes('name="chrono-grid-mode" content="singlefile"')) {
        throw new Error('Die fertige Einzeldatei ist noch nicht verfügbar. Bitte Seite neu laden.');
      }

      const blob = new Blob([htmlText], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'index.html';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);

      setDownloadSuccess(true);
      onDownloaded();
    } catch (err) {
      setDownloadError(
        err instanceof Error
          ? err.message
          : 'Download fehlgeschlagen. Alternativ finden Sie die Datei im Projektordner docs/index.html.'
      );
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="github-upload-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="glass-panel w-full max-w-xl max-h-[92vh] rounded-2xl border border-cyan-500/35 shadow-[0_0_50px_rgba(0,242,254,0.16)] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-white/[0.08] bg-white/[0.02]">
          <div className="flex items-center gap-2.5 min-w-0">
            <UploadCloud className="w-5 h-5 text-cyan-400 shrink-0" />
            <h2
              id="github-upload-modal-title"
              className="font-['Orbitron'] text-sm sm:text-base font-bold text-white tracking-wider truncate"
            >
              1-Datei-Upload für GitHub Pages
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-white/[0.06] transition-colors cursor-pointer shrink-0"
            aria-label="Dialog schließen"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5 font-['Rajdhani'] text-slate-200">
          <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
            Kein Build, kein Node.js und keine GitHub Actions nötig: Die komplette Online-App (inkl.
            Cloud-Speicherung für mehrere Personen) steckt fertig gebaut in einer einzigen{' '}
            <code className="font-['JetBrains_Mono'] text-cyan-300 text-xs sm:text-sm">
              index.html
            </code>
            .
          </p>

          <ol className="space-y-4 border-y border-white/[0.08] py-4 text-sm leading-relaxed">
            <li className="flex items-start gap-3">
              <span className="font-['Orbitron'] text-xs font-bold text-cyan-300 w-6 pt-0.5 shrink-0 tabular-nums">
                01.
              </span>
              <div>
                <strong className="text-white block">Fertige Datei herunterladen</strong>
                <span className="text-slate-300">
                  Klicken Sie unten auf den Download-Button, um die komplette{' '}
                  <code className="font-['JetBrains_Mono'] text-cyan-200 text-xs">index.html</code>{' '}
                  zu speichern.
                </span>
              </div>
            </li>

            <li className="flex items-start gap-3">
              <span className="font-['Orbitron'] text-xs font-bold text-cyan-300 w-6 pt-0.5 shrink-0 tabular-nums">
                02.
              </span>
              <div>
                <strong className="text-white block">Auf GitHub hochladen &amp; Pages aktivieren</strong>
                <span className="text-slate-300">
                  Laden Sie genau diese eine{' '}
                  <code className="font-['JetBrains_Mono'] text-cyan-200 text-xs">index.html</code>{' '}
                  in Ihr GitHub-Repository hoch (<em>Add file → Upload files</em>). Aktivieren Sie
                  dann unter <strong>Settings → Pages</strong> bei <em>Source</em>:{' '}
                  <strong>Deploy from a branch</strong> → Branch{' '}
                  <code className="font-['JetBrains_Mono'] text-slate-100 text-xs">main</code> /{' '}
                  <code className="font-['JetBrains_Mono'] text-slate-100 text-xs">/ (root)</code> →{' '}
                  <strong>Save</strong>.
                </span>
              </div>
            </li>

            <li className="flex items-start gap-3">
              <span className="font-['Orbitron'] text-xs font-bold text-cyan-300 w-6 pt-0.5 shrink-0 tabular-nums">
                03.
              </span>
              <div className="space-y-2">
                <div>
                  <strong className="text-white block">
                    Einmalig GitHub-Domain in Firebase freigeben (für den Login)
                  </strong>
                  <span className="text-slate-300">
                    Tragen Sie Ihre GitHub-Adresse (z. B.{' '}
                    <code className="font-['JetBrains_Mono'] text-cyan-200 text-xs">
                      ihr-name.github.io
                    </code>
                    ) im Firebase-Projekt{' '}
                    <code className="font-['JetBrains_Mono'] text-slate-200 text-xs">
                      {FIREBASE_PROJECT_ID}
                    </code>{' '}
                    unter <strong>Authorized domains → Add domain</strong> ein. Danach läuft der
                    Cloud-Login dauerhaft für alle Personen.
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                  <a
                    href={FIREBASE_AUTH_SETTINGS_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-['Orbitron'] font-bold tracking-wider text-cyan-300 hover:text-cyan-200 transition-colors"
                  >
                    <span>Authorized domains öffnen</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                  </a>
                  <a
                    href={FIREBASE_AUTH_PROVIDERS_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-['Orbitron'] font-bold tracking-wider text-emerald-300 hover:text-emerald-200 transition-colors"
                  >
                    <span>E-Mail/Passwort-Login aktivieren</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                  </a>
                </div>
              </div>
            </li>
          </ol>

          {downloadError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3 rounded-xl bg-rose-500/12 border border-rose-500/40 text-xs sm:text-sm text-rose-200 font-semibold"
            >
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{downloadError}</span>
            </div>
          )}

          {downloadSuccess && (
            <div
              role="status"
              className="flex items-start gap-2.5 p-3 rounded-xl bg-emerald-500/12 border border-emerald-400/40 text-xs sm:text-sm text-emerald-200 font-semibold"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>
                Fertig! Laden Sie die heruntergeladene{' '}
                <code className="font-['JetBrains_Mono']">index.html</code> jetzt einfach auf GitHub
                hoch.
              </span>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2.5 px-5 py-4 border-t border-white/[0.08] bg-white/[0.02]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 min-h-[44px] rounded-xl text-xs font-['Orbitron'] tracking-wider text-slate-300 hover:text-white bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 transition-colors cursor-pointer whitespace-nowrap"
          >
            Schließen
          </button>
          <button
            type="button"
            onClick={handleDownloadSingleFile}
            disabled={isDownloading}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl text-xs font-['Orbitron'] font-bold tracking-wider bg-cyan-400 hover:bg-cyan-300 text-slate-950 border border-cyan-300 shadow-[0_0_18px_rgba(34,211,238,0.3)] disabled:opacity-60 transition-all cursor-pointer whitespace-nowrap"
          >
            {isDownloading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                <span>Wird vorbereitet…</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4 shrink-0" />
                <span>Fertige index.html herunterladen</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
