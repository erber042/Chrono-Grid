import React, { useState } from 'react';
import {
  RotateCcw,
  Copy,
  Clock,
  Download,
  Upload,
  HardDriveDownload,
  BookmarkCheck,
  Menu,
  X,
  LogOut,
  LogIn,
  User,
  UploadCloud,
  KeyRound,
} from 'lucide-react';
import { TimeDisplayFormat } from '../types';

interface HeaderProps {
  timeFormat: TimeDisplayFormat;
  hasCustomResetTemplate: boolean;
  userDisplayName: string | null;
  userEmail: string | null;
  isGuestMode: boolean;
  onSignOut: () => void;
  onOpenSignIn: () => void;
  onOpenAccountModal: () => void;
  onToggleTimeFormat: () => void;
  onOpenExportModal: () => void;
  onExportJson: () => void;
  onImportJsonClick: () => void;
  onDownloadHtml: () => void;
  onOpenGitHubUpload?: () => void;
  onSaveAsResetTemplate: () => void;
  onOpenResetModal: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  timeFormat,
  hasCustomResetTemplate,
  userDisplayName,
  userEmail,
  isGuestMode,
  onSignOut,
  onOpenSignIn,
  onOpenAccountModal,
  onToggleTimeFormat,
  onOpenExportModal,
  onExportJson,
  onImportJsonClick,
  onDownloadHtml,
  onOpenGitHubUpload,
  onSaveAsResetTemplate,
  onOpenResetModal,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const runMobileAction = (fn: () => void) => {
    setMobileMenuOpen(false);
    fn();
  };

  const accountLabel = userDisplayName || userEmail || 'Angemeldet';

  return (
    <header className="pb-4 sm:pb-5 mb-4 sm:mb-5 border-b border-cyan-500/20">
      <div className="flex items-center justify-between gap-3">
        {/* Brand & Account Metadata */}
        <div className="min-w-0">
          <h1 className="font-['Orbitron'] text-xl sm:text-3xl font-extrabold tracking-widest uppercase bg-gradient-to-r from-white via-cyan-200 to-cyan-400 bg-clip-text text-transparent drop-shadow-[0_0_15px_rgba(0,242,254,0.35)] whitespace-nowrap">
            CHRONO // GRID
          </h1>
          <div className="mt-0.5 flex items-center gap-2 text-xs font-['Rajdhani'] font-semibold text-slate-400 min-w-0">
            {isGuestMode ? (
              <span className="text-amber-300/90 truncate">Gastmodus (nur lokal)</span>
            ) : (
              <button
                type="button"
                onClick={onOpenAccountModal}
                title="Konto & Passwort für iPhone / E-Mail-Login verwalten"
                className="inline-flex items-center gap-1.5 text-cyan-300/90 hover:text-cyan-200 truncate max-w-[230px] sm:max-w-[340px] cursor-pointer transition-colors"
              >
                <User className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                <span className="truncate">{accountLabel}</span>
              </button>
            )}
          </div>
        </div>

        {/* Mobile Quick Controls */}
        <div className="flex lg:hidden items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleTimeFormat}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-['Orbitron'] tracking-wider bg-white/[0.04] hover:bg-cyan-500/10 text-cyan-300 border border-cyan-500/30 min-h-[42px] cursor-pointer whitespace-nowrap"
            title="Zeitformat umschalten"
          >
            <Clock className="w-3.5 h-3.5 text-cyan-400" />
            <span>{timeFormat === 'decimal' ? 'Dez.' : 'h:m'}</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label="Aktionen und Menü umschalten"
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-['Orbitron'] font-bold tracking-wider border transition-all min-h-[42px] cursor-pointer whitespace-nowrap ${
              mobileMenuOpen
                ? 'bg-cyan-400 text-slate-950 border-cyan-300 shadow-[0_0_14px_rgba(34,211,238,0.35)]'
                : 'bg-white/[0.05] text-slate-200 border-cyan-500/30 hover:border-cyan-400'
            }`}
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4 text-cyan-300" />}
            <span>Menü</span>
          </button>
        </div>

        {/* Desktop Full Action Bar */}
        <div className="hidden lg:flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={onToggleTimeFormat}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-['Orbitron'] tracking-wider bg-white/[0.04] hover:bg-cyan-500/10 text-cyan-300 border border-cyan-500/30 hover:border-cyan-400 transition-all cursor-pointer whitespace-nowrap shrink-0"
            title="Umschalten zwischen Dezimalstunden (z. B. 7.75h) und Stunden:Minuten (z. B. 7h 45m)"
          >
            <Clock className="w-3.5 h-3.5 text-cyan-400" />
            <span>{timeFormat === 'decimal' ? 'Dezimal' : 'h:m'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenExportModal}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-['Orbitron'] tracking-wider bg-white/[0.04] hover:bg-cyan-500/15 text-cyan-200 border border-cyan-500/30 hover:border-cyan-300 transition-all cursor-pointer whitespace-nowrap shrink-0"
            title="Wochenbericht ansehen, kopieren oder als .txt herunterladen"
          >
            <Copy className="w-3.5 h-3.5 text-cyan-400" />
            <span>Bericht</span>
          </button>

          <button
            type="button"
            onClick={onExportJson}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-['Orbitron'] tracking-wider bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-200 border border-emerald-500/35 hover:border-emerald-400 transition-all cursor-pointer whitespace-nowrap shrink-0"
            title="Alle gespeicherten Wochen als Multi-Wochen-JSON-Backup sichern"
          >
            <HardDriveDownload className="w-3.5 h-3.5 text-emerald-400" />
            <span>JSON sichern</span>
          </button>

          <button
            type="button"
            onClick={onImportJsonClick}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-['Orbitron'] tracking-wider bg-purple-500/10 hover:bg-purple-500/20 text-purple-200 border border-purple-500/35 hover:border-purple-400 transition-all cursor-pointer whitespace-nowrap shrink-0"
            title="Gesicherte JSON-Datei laden (Einzelwoche oder Multi-Wochen)"
          >
            <Upload className="w-3.5 h-3.5 text-purple-400" />
            <span>JSON laden</span>
          </button>

          <button
            type="button"
            onClick={onDownloadHtml}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-['Orbitron'] font-bold tracking-wider bg-cyan-400 hover:bg-cyan-300 text-slate-950 border border-cyan-300 transition-all shadow-[0_0_14px_rgba(0,242,254,0.3)] cursor-pointer whitespace-nowrap shrink-0"
            title="Aktive Woche als eigenständige, offline nutzbare HTML-Datei herunterladen"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Offline-HTML</span>
          </button>

          {onOpenGitHubUpload && (
            <button
              type="button"
              onClick={onOpenGitHubUpload}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-['Orbitron'] font-bold tracking-wider bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-200 border border-cyan-400/50 hover:border-cyan-300 transition-all cursor-pointer whitespace-nowrap shrink-0"
              title="Fertige Einzeldatei (index.html) für GitHub Pages herunterladen – ohne Build"
            >
              <UploadCloud className="w-3.5 h-3.5 text-cyan-300" />
              <span>GitHub-Upload</span>
            </button>
          )}

          <button
            type="button"
            onClick={onSaveAsResetTemplate}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-['Orbitron'] tracking-wider bg-amber-500/10 hover:bg-amber-500/20 text-amber-200 border border-amber-400/35 hover:border-amber-300 transition-all cursor-pointer whitespace-nowrap shrink-0"
            title="Aktuelle Eingaben als Standard-Vorlage für neue Wochen und Zurücksetzen speichern"
          >
            <BookmarkCheck className="w-3.5 h-3.5 text-amber-400" />
            <span>Vorlage speichern</span>
          </button>

          <button
            type="button"
            onClick={onOpenResetModal}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-['Orbitron'] tracking-wider bg-white/[0.04] hover:bg-rose-500/15 text-slate-300 hover:text-rose-300 border border-slate-700 hover:border-rose-500/50 transition-all cursor-pointer whitespace-nowrap shrink-0"
            title={
              hasCustomResetTemplate
                ? 'Aktive Woche auf Ihre gespeicherte Vorlage zurücksetzen'
                : 'Aktive Woche auf Werkseinstellungen zurücksetzen'
            }
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>

          {isGuestMode ? (
            <button
              type="button"
              onClick={onOpenSignIn}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-['Orbitron'] font-bold tracking-wider bg-emerald-400/15 hover:bg-emerald-400/25 text-emerald-200 border border-emerald-400/50 transition-all cursor-pointer whitespace-nowrap shrink-0"
              title="Mit Konto anmelden für Cloud-Speicherung"
            >
              <LogIn className="w-3.5 h-3.5 text-emerald-300" />
              <span>Anmelden</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={onOpenAccountModal}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-['Orbitron'] tracking-wider bg-white/[0.04] hover:bg-cyan-500/15 text-cyan-200 border border-cyan-500/30 hover:border-cyan-300 transition-all cursor-pointer whitespace-nowrap shrink-0"
                title="Passwort für iPhone / E-Mail-Login verknüpfen oder ändern"
              >
                <KeyRound className="w-3.5 h-3.5 text-cyan-400" />
                <span>Passwort</span>
              </button>

              <button
                type="button"
                onClick={onSignOut}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-['Orbitron'] tracking-wider bg-white/[0.04] hover:bg-white/[0.1] text-slate-300 hover:text-white border border-white/15 transition-all cursor-pointer whitespace-nowrap shrink-0"
                title="Von diesem Gerät abmelden"
              >
                <LogOut className="w-3.5 h-3.5 text-slate-400" />
                <span>Abmelden</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Mobile Collapsible Touch-Friendly Action Grid */}
      {mobileMenuOpen && (
        <div className="lg:hidden mt-3.5 pt-3.5 border-t border-cyan-500/15 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => runMobileAction(onOpenExportModal)}
            className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-['Orbitron'] tracking-wider bg-white/[0.05] active:bg-cyan-500/20 text-cyan-200 border border-cyan-500/30 min-h-[44px] cursor-pointer"
          >
            <Copy className="w-4 h-4 text-cyan-400 shrink-0" />
            <span>Bericht / .txt</span>
          </button>

          <button
            type="button"
            onClick={() => runMobileAction(onDownloadHtml)}
            className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-['Orbitron'] font-bold tracking-wider bg-cyan-400 active:bg-cyan-300 text-slate-950 border border-cyan-300 min-h-[44px] cursor-pointer"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>Offline-HTML</span>
          </button>

          {onOpenGitHubUpload && (
            <button
              type="button"
              onClick={() => runMobileAction(onOpenGitHubUpload)}
              className="col-span-2 flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-['Orbitron'] font-bold tracking-wider bg-cyan-500/15 active:bg-cyan-500/25 text-cyan-200 border border-cyan-400/45 min-h-[44px] cursor-pointer"
            >
              <UploadCloud className="w-4 h-4 text-cyan-300 shrink-0" />
              <span>GitHub-Upload (index.html)</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => runMobileAction(onExportJson)}
            className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-['Orbitron'] tracking-wider bg-emerald-500/12 active:bg-emerald-500/25 text-emerald-200 border border-emerald-500/35 min-h-[44px] cursor-pointer"
          >
            <HardDriveDownload className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>JSON sichern</span>
          </button>

          <button
            type="button"
            onClick={() => runMobileAction(onImportJsonClick)}
            className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-['Orbitron'] tracking-wider bg-purple-500/12 active:bg-purple-500/25 text-purple-200 border border-purple-500/35 min-h-[44px] cursor-pointer"
          >
            <Upload className="w-4 h-4 text-purple-400 shrink-0" />
            <span>JSON laden</span>
          </button>

          <button
            type="button"
            onClick={() => runMobileAction(onSaveAsResetTemplate)}
            className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-['Orbitron'] tracking-wider bg-amber-500/12 active:bg-amber-500/25 text-amber-200 border border-amber-400/35 min-h-[44px] cursor-pointer"
          >
            <BookmarkCheck className="w-4 h-4 text-amber-400 shrink-0" />
            <span>Vorlage sichern</span>
          </button>

          <button
            type="button"
            onClick={() => runMobileAction(onOpenResetModal)}
            className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-['Orbitron'] tracking-wider bg-rose-500/12 active:bg-rose-500/25 text-rose-200 border border-rose-500/40 min-h-[44px] cursor-pointer"
          >
            <RotateCcw className="w-4 h-4 text-rose-300 shrink-0" />
            <span>Zurücksetzen</span>
          </button>

          {isGuestMode ? (
            <button
              type="button"
              onClick={() => runMobileAction(onOpenSignIn)}
              className="col-span-2 flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-['Orbitron'] font-bold tracking-wider bg-emerald-400/15 active:bg-emerald-400/25 text-emerald-200 border border-emerald-400/50 min-h-[44px] cursor-pointer"
            >
              <LogIn className="w-4 h-4 text-emerald-300 shrink-0" />
              <span>Für Cloud-Sync anmelden</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => runMobileAction(onOpenAccountModal)}
                className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-['Orbitron'] tracking-wider bg-cyan-500/12 active:bg-cyan-500/25 text-cyan-200 border border-cyan-500/35 min-h-[44px] cursor-pointer"
              >
                <KeyRound className="w-4 h-4 text-cyan-300 shrink-0" />
                <span>Passwort</span>
              </button>

              <button
                type="button"
                onClick={() => runMobileAction(onSignOut)}
                className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-['Orbitron'] tracking-wider bg-white/[0.05] active:bg-white/[0.1] text-slate-200 border border-white/15 min-h-[44px] cursor-pointer"
              >
                <LogOut className="w-4 h-4 text-slate-400 shrink-0" />
                <span>Abmelden</span>
              </button>
            </>
          )}
        </div>
      )}
    </header>
  );
};
