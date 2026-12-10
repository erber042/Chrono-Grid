import React, { useState } from 'react';
import {
  CalendarRange,
  Cloud,
  LogIn,
  ShieldCheck,
  Smartphone,
  AlertCircle,
  UserCheck,
  Copy,
  Check,
  ExternalLink,
  UploadCloud,
} from 'lucide-react';
import {
  FIREBASE_AUTH_SETTINGS_URL,
  formatAuthErrorDe,
  isUnauthorizedDomainError,
  signInWithGoogle,
} from '../firebase';

interface AuthScreenProps {
  onContinueAsGuest: () => void;
  onOpenGitHubUpload?: () => void;
}

const REMEMBER_PREF_KEY = 'CHRONO_GRID_REMEMBER_DEVICE';

export const AuthScreen: React.FC<AuthScreenProps> = ({
  onContinueAsGuest,
  onOpenGitHubUpload,
}) => {
  const [rememberDevice, setRememberDevice] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(REMEMBER_PREF_KEY);
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [unauthorizedHost, setUnauthorizedHost] = useState<string | null>(null);
  const [copiedHost, setCopiedHost] = useState(false);

  const handleToggleRemember = (checked: boolean) => {
    setRememberDevice(checked);
    try {
      localStorage.setItem(REMEMBER_PREF_KEY, String(checked));
    } catch {
      // Ignore
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMessage(null);
    setUnauthorizedHost(null);
    setIsSigningIn(true);
    try {
      await signInWithGoogle(rememberDevice);
    } catch (err) {
      setErrorMessage(formatAuthErrorDe(err));
      if (isUnauthorizedDomainError(err)) {
        const host = typeof window !== 'undefined' ? window.location.hostname : '';
        setUnauthorizedHost(host || 'ihr-name.github.io');
      }
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleCopyHost = async () => {
    if (!unauthorizedHost) return;
    try {
      await navigator.clipboard.writeText(unauthorizedHost);
      setCopiedHost(true);
      window.setTimeout(() => setCopiedHost(false), 2000);
    } catch {
      // Clipboard fallback via hidden selection
      const area = document.createElement('textarea');
      area.value = unauthorizedHost;
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      try {
        document.execCommand('copy');
        setCopiedHost(true);
        window.setTimeout(() => setCopiedHost(false), 2000);
      } finally {
        document.body.removeChild(area);
      }
    }
  };

  return (
    <div className="relative min-h-screen bg-[#070913] text-slate-100 flex items-center justify-center p-4 sm:p-6 overflow-x-hidden">
      {/* Subtle Ambient Background */}
      <div className="fixed top-[-120px] left-[-120px] w-[480px] h-[480px] rounded-full bg-cyan-500/15 blur-[130px] pointer-events-none -z-10" />
      <div className="fixed bottom-[-120px] right-[-100px] w-[540px] h-[540px] rounded-full bg-purple-600/15 blur-[150px] pointer-events-none -z-10" />
      <div
        className="fixed inset-0 pointer-events-none -z-10 opacity-[0.03]"
        style={{
          backgroundImage:
            'linear-gradient(#00f2fe 1px, transparent 1px), linear-gradient(90deg, #00f2fe 1px, transparent 1px)',
          backgroundSize: '40px 40px',
        }}
      />

      <div className="glass-panel w-full max-w-md rounded-2xl p-6 sm:p-8">
        <div className="mb-6">
          <h1 className="font-['Orbitron'] text-2xl sm:text-3xl font-extrabold tracking-widest uppercase bg-gradient-to-r from-white via-cyan-200 to-cyan-400 bg-clip-text text-transparent">
            CHRONO // GRID
          </h1>
          <p className="mt-2 text-sm sm:text-base font-['Rajdhani'] font-medium text-slate-300 leading-relaxed">
            Persönlicher Wochenarbeitszeitrechner mit automatischer Cloud-Speicherung und
            Kalenderwochen-Archiv.
          </p>
        </div>

        {/* Key Value Points */}
        <ul className="space-y-3 py-4 mb-6 border-y border-white/[0.08] text-sm font-['Rajdhani'] text-slate-300">
          <li className="flex items-start gap-3">
            <Cloud className="w-4 h-4 text-cyan-400 mt-0.5 shrink-0" />
            <span>Automatisches Speichern aller Wochenzeiten &amp; Pausen in Ihrem eigenen Konto</span>
          </li>
          <li className="flex items-start gap-3">
            <CalendarRange className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
            <span>Beliebige Kalenderwochen per Datum ansteuern und verwalten</span>
          </li>
          <li className="flex items-start gap-3">
            <Smartphone className="w-4 h-4 text-purple-400 mt-0.5 shrink-0" />
            <span>Geräteübergreifend nutzbar auf PC und Smartphone</span>
          </li>
        </ul>

        {/* Remember Device Toggle */}
        <label className="flex items-start gap-3 mb-5 cursor-pointer select-none group">
          <input
            type="checkbox"
            checked={rememberDevice}
            onChange={(e) => handleToggleRemember(e.target.checked)}
            className="mt-0.5 w-5 h-5 rounded appearance-none border border-cyan-400/60 checked:bg-cyan-400 checked:border-cyan-300 relative cursor-pointer transition-all shrink-0 checked:after:content-['✓'] checked:after:text-slate-950 checked:after:text-xs checked:after:font-black checked:after:absolute checked:after:top-1/2 checked:after:left-1/2 checked:after:-translate-x-1/2 checked:after:-translate-y-1/2"
          />
          <span className="text-sm font-['Rajdhani'] leading-snug">
            <span className="block font-semibold text-white group-hover:text-cyan-200 transition-colors">
              Auf diesem Gerät angemeldet bleiben
            </span>
            <span className="block text-xs text-slate-400 mt-0.5">
              {rememberDevice
                ? 'Ihr Browser merkt sich die Anmeldung dauerhaft – kein erneuter Login nötig.'
                : 'Nur für diese Browser-Sitzung angemeldet bleiben.'}
            </span>
          </span>
        </label>

        {errorMessage && (
          <div
            role="alert"
            className="mb-4 p-3.5 rounded-xl bg-rose-500/12 border border-rose-500/40 text-xs sm:text-sm font-['Rajdhani'] text-rose-100 space-y-3"
          >
            <div className="flex items-start gap-2.5 font-semibold">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>

            {unauthorizedHost && (
              <div className="pt-2.5 border-t border-rose-400/25 space-y-2.5 text-xs text-slate-200">
                <p className="leading-relaxed">
                  Einmalige Freigabe (dauert ca. 10 Sekunden): Kopieren Sie diese Domain und fügen
                  Sie sie in Firebase unter <strong>Authorized domains → Add domain</strong> ein:
                </p>

                <div className="flex items-center gap-2">
                  <code className="flex-1 min-w-0 truncate px-2.5 py-2 rounded-lg bg-[#070b18] border border-white/10 font-['JetBrains_Mono'] text-cyan-200 text-xs tabular-nums">
                    {unauthorizedHost}
                  </code>
                  <button
                    type="button"
                    onClick={handleCopyHost}
                    className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-lg bg-white/[0.08] hover:bg-white/[0.15] text-white font-['Orbitron'] text-[11px] font-bold tracking-wider transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {copiedHost ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Kopiert</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-cyan-300" />
                        <span>Kopieren</span>
                      </>
                    )}
                  </button>
                </div>

                <a
                  href={FIREBASE_AUTH_SETTINGS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 w-full min-h-[40px] px-3.5 py-2 rounded-lg bg-cyan-400/15 hover:bg-cyan-400/25 text-cyan-200 border border-cyan-400/40 font-['Orbitron'] text-[11px] font-bold tracking-wider transition-colors whitespace-nowrap"
                >
                  <span>Firebase-Einstellungen öffnen</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                </a>
              </div>
            )}
          </div>
        )}

        {/* Primary 1-Click Registration & Login */}
        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={isSigningIn}
          className="w-full min-h-[48px] flex items-center justify-center gap-2.5 px-5 py-3 rounded-xl font-['Orbitron'] text-xs sm:text-sm font-bold tracking-wider bg-cyan-400 hover:bg-cyan-300 active:scale-[0.99] text-slate-950 border border-cyan-300 shadow-[0_0_22px_rgba(34,211,238,0.35)] disabled:opacity-60 disabled:cursor-wait transition-all cursor-pointer whitespace-nowrap"
        >
          {isSigningIn ? (
            <>
              <UserCheck className="w-4 h-4 shrink-0" />
              <span>Anmeldung läuft…</span>
            </>
          ) : (
            <>
              <LogIn className="w-4 h-4 shrink-0" />
              <span>Mit Google anmelden</span>
            </>
          )}
        </button>

        <p className="mt-2.5 text-center text-xs font-['Rajdhani'] text-slate-400 flex items-center justify-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span>Kein separates Passwort nötig · Neues Konto wird automatisch angelegt</span>
        </p>

        {/* Secondary Actions */}
        <div className="mt-5 pt-4 border-t border-white/[0.08] space-y-2.5">
          <button
            type="button"
            onClick={onContinueAsGuest}
            disabled={isSigningIn}
            className="w-full min-h-[42px] px-4 py-2 rounded-xl text-xs font-['Orbitron'] tracking-wider text-slate-300 hover:text-white bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.08] transition-all cursor-pointer whitespace-nowrap"
          >
            Lokal ohne Konto testen (nur dieser Browser)
          </button>

          {onOpenGitHubUpload && (
            <button
              type="button"
              onClick={onOpenGitHubUpload}
              disabled={isSigningIn}
              className="w-full min-h-[42px] flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-['Orbitron'] tracking-wider text-cyan-200 hover:text-white bg-cyan-500/10 hover:bg-cyan-500/18 border border-cyan-500/30 transition-all cursor-pointer whitespace-nowrap"
            >
              <UploadCloud className="w-4 h-4 text-cyan-400 shrink-0" />
              <span>Fertige GitHub-Datei (index.html) laden</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
