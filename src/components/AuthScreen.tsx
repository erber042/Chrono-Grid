import React, { useState } from 'react';
import { CalendarRange, Cloud, LogIn, ShieldCheck, Smartphone, AlertCircle, UserCheck } from 'lucide-react';
import { formatAuthErrorDe, signInWithGoogle } from '../firebase';

interface AuthScreenProps {
  onContinueAsGuest: () => void;
}

const REMEMBER_PREF_KEY = 'CHRONO_GRID_REMEMBER_DEVICE';

export const AuthScreen: React.FC<AuthScreenProps> = ({ onContinueAsGuest }) => {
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
    setIsSigningIn(true);
    try {
      await signInWithGoogle(rememberDevice);
    } catch (err) {
      setErrorMessage(formatAuthErrorDe(err));
    } finally {
      setIsSigningIn(false);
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

        {/* Key Value Points (Clean list, no nested boxes) */}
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
            className="mb-4 flex items-start gap-2.5 p-3 rounded-xl bg-rose-500/12 border border-rose-500/40 text-xs sm:text-sm font-['Rajdhani'] font-semibold text-rose-200"
          >
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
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
              <UserCheck className="w-4 h-4 animate-pulse shrink-0" />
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

        {/* Secondary Local Guest Option */}
        <div className="mt-5 pt-4 border-t border-white/[0.08] text-center">
          <button
            type="button"
            onClick={onContinueAsGuest}
            disabled={isSigningIn}
            className="w-full min-h-[42px] px-4 py-2 rounded-xl text-xs font-['Orbitron'] tracking-wider text-slate-300 hover:text-white bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.08] transition-all cursor-pointer whitespace-nowrap"
          >
            Lokal ohne Konto testen (nur dieser Browser)
          </button>
        </div>
      </div>
    </div>
  );
};
