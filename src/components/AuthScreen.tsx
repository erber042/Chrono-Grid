import React, { useState } from 'react';
import {
  CalendarRange,
  Cloud,
  LogIn,
  Smartphone,
  AlertCircle,
  CheckCircle2,
  UserCheck,
  Copy,
  Check,
  ExternalLink,
  UploadCloud,
  Mail,
  Lock,
  Eye,
  EyeOff,
  UserPlus,
  User as UserIcon,
} from 'lucide-react';
import {
  FIREBASE_AUTH_PROVIDERS_URL,
  FIREBASE_AUTH_SETTINGS_URL,
  formatAuthErrorDe,
  isOperationNotAllowedError,
  isUnauthorizedDomainError,
  registerWithEmail,
  requestPasswordReset,
  signInWithEmail,
  signInWithGoogle,
} from '../firebase';

interface AuthScreenProps {
  onContinueAsGuest: () => void;
  onOpenGitHubUpload?: () => void;
}

type AuthTabMode = 'login' | 'register';

const REMEMBER_PREF_KEY = 'CHRONO_GRID_REMEMBER_DEVICE';

export const AuthScreen: React.FC<AuthScreenProps> = ({
  onContinueAsGuest,
  onOpenGitHubUpload,
}) => {
  const [mode, setMode] = useState<AuthTabMode>('login');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [rememberDevice, setRememberDevice] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(REMEMBER_PREF_KEY);
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });

  const [busyAction, setBusyAction] = useState<'email' | 'google' | 'reset' | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [unauthorizedHost, setUnauthorizedHost] = useState<string | null>(null);
  const [providerNotEnabled, setProviderNotEnabled] = useState(false);
  const [copiedHost, setCopiedHost] = useState(false);

  const isBusy = busyAction !== null;

  const resetFeedback = () => {
    setErrorMessage(null);
    setInfoMessage(null);
    setUnauthorizedHost(null);
    setProviderNotEnabled(false);
  };

  const handleSwitchMode = (nextMode: AuthTabMode) => {
    if (nextMode === mode) return;
    setMode(nextMode);
    resetFeedback();
    setConfirmPassword('');
  };

  const handleToggleRemember = (checked: boolean) => {
    setRememberDevice(checked);
    try {
      localStorage.setItem(REMEMBER_PREF_KEY, String(checked));
    } catch {
      // Ignore
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    resetFeedback();

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setErrorMessage('Bitte geben Sie eine gültige E-Mail-Adresse ein.');
      return;
    }

    if (password.length < 6) {
      setErrorMessage('Bitte geben Sie ein Passwort mit mindestens 6 Zeichen ein.');
      return;
    }

    if (mode === 'register' && password !== confirmPassword) {
      setErrorMessage('Die beiden Passwörter stimmen nicht überein.');
      return;
    }

    setBusyAction('email');
    try {
      if (mode === 'login') {
        await signInWithEmail(trimmedEmail, password, rememberDevice);
      } else {
        await registerWithEmail(trimmedEmail, password, displayName, rememberDevice);
      }
    } catch (err) {
      setErrorMessage(formatAuthErrorDe(err));
      if (isOperationNotAllowedError(err)) {
        setProviderNotEnabled(true);
      }
      if (isUnauthorizedDomainError(err)) {
        const host = typeof window !== 'undefined' ? window.location.hostname : '';
        setUnauthorizedHost(host || 'ihr-name.github.io');
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handleForgotPassword = async () => {
    resetFeedback();
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setErrorMessage(
        'Bitte tragen Sie oben zuerst Ihre E-Mail-Adresse ein und klicken Sie dann erneut auf „Passwort vergessen?“.'
      );
      return;
    }

    setBusyAction('reset');
    try {
      await requestPasswordReset(trimmedEmail);
      setInfoMessage(
        `Falls ein Konto für ${trimmedEmail} besteht, wurde soeben eine E-Mail zum Zurücksetzen des Passworts gesendet (bitte auch im Spam-Ordner prüfen).`
      );
    } catch (err) {
      setErrorMessage(formatAuthErrorDe(err));
      if (isOperationNotAllowedError(err)) {
        setProviderNotEnabled(true);
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handleGoogleSignIn = async () => {
    resetFeedback();
    setBusyAction('google');
    try {
      await signInWithGoogle(rememberDevice);
    } catch (err) {
      setErrorMessage(formatAuthErrorDe(err));
      if (isUnauthorizedDomainError(err)) {
        const host = typeof window !== 'undefined' ? window.location.hostname : '';
        setUnauthorizedHost(host || 'ihr-name.github.io');
      }
    } finally {
      setBusyAction(null);
    }
  };

  const handleCopyHost = async () => {
    if (!unauthorizedHost) return;
    try {
      await navigator.clipboard.writeText(unauthorizedHost);
      setCopiedHost(true);
      window.setTimeout(() => setCopiedHost(false), 2000);
    } catch {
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

      <div className="glass-panel w-full max-w-md rounded-2xl p-5 sm:p-8">
        <div className="mb-5">
          <h1 className="font-['Orbitron'] text-2xl sm:text-3xl font-extrabold tracking-widest uppercase bg-gradient-to-r from-white via-cyan-200 to-cyan-400 bg-clip-text text-transparent">
            CHRONO // GRID
          </h1>
          <p className="mt-1.5 text-sm sm:text-base font-['Rajdhani'] font-medium text-slate-300 leading-relaxed">
            Wochenarbeitszeitrechner mit automatischer Cloud-Speicherung für PC, iPhone &amp; Android.
          </p>
        </div>

        {/* Compact Value Highlights */}
        <ul className="space-y-2 py-3 mb-5 border-y border-white/[0.08] text-xs sm:text-sm font-['Rajdhani'] text-slate-300">
          <li className="flex items-center gap-2.5">
            <Cloud className="w-4 h-4 text-cyan-400 shrink-0" />
            <span>Automatisches Speichern aller Wochenzeiten &amp; Pausen</span>
          </li>
          <li className="flex items-center gap-2.5">
            <CalendarRange className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Beliebige Kalenderwochen per Datum planen &amp; abrufen</span>
          </li>
          <li className="flex items-center gap-2.5">
            <Smartphone className="w-4 h-4 text-purple-400 shrink-0" />
            <span>Anmeldung per E-Mail &amp; Passwort (iPhone-ready) oder Google</span>
          </li>
        </ul>

        {/* Segmented Toggle: Anmelden | Registrieren */}
        <div
          role="tablist"
          aria-label="Anmeldeart wählen"
          className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-white/[0.04] border border-white/[0.08] mb-5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            onClick={() => handleSwitchMode('login')}
            disabled={isBusy}
            className={`min-h-[42px] px-3 py-2 rounded-lg font-['Orbitron'] text-xs font-bold tracking-wider transition-all cursor-pointer whitespace-nowrap ${
              mode === 'login'
                ? 'bg-cyan-400 text-slate-950 shadow-[0_0_16px_rgba(34,211,238,0.3)]'
                : 'text-slate-300 hover:text-white hover:bg-white/[0.04]'
            }`}
          >
            Anmelden
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            onClick={() => handleSwitchMode('register')}
            disabled={isBusy}
            className={`min-h-[42px] px-3 py-2 rounded-lg font-['Orbitron'] text-xs font-bold tracking-wider transition-all cursor-pointer whitespace-nowrap ${
              mode === 'register'
                ? 'bg-cyan-400 text-slate-950 shadow-[0_0_16px_rgba(34,211,238,0.3)]'
                : 'text-slate-300 hover:text-white hover:bg-white/[0.04]'
            }`}
          >
            Registrieren
          </button>
        </div>

        {/* Email & Password Form (iOS Safari 16px safe + Keychain/Face ID autofill) */}
        <form onSubmit={handleEmailSubmit} className="space-y-3.5" noValidate>
          {mode === 'register' && (
            <div>
              <label
                htmlFor="auth-display-name"
                className="block text-xs font-['Rajdhani'] font-semibold tracking-wider text-slate-300 uppercase mb-1"
              >
                Name (optional)
              </label>
              <div className="relative">
                <UserIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="auth-display-name"
                  type="text"
                  autoComplete="name"
                  maxLength={100}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  disabled={isBusy}
                  placeholder="z. B. Max Mustermann"
                  className="w-full min-h-[46px] pl-10 pr-3.5 py-2.5 rounded-xl bg-[#070b18]/90 border border-white/15 focus:border-cyan-400 focus:outline-none text-base font-['Rajdhani'] font-medium text-white placeholder:text-slate-500 transition-colors"
                />
              </div>
            </div>
          )}

          <div>
            <label
              htmlFor="auth-email"
              className="block text-xs font-['Rajdhani'] font-semibold tracking-wider text-slate-300 uppercase mb-1"
            >
              E-Mail-Adresse
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="auth-email"
                type="email"
                inputMode="email"
                autoComplete="email"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={isBusy}
                placeholder="name@beispiel.de"
                className="w-full min-h-[46px] pl-10 pr-3.5 py-2.5 rounded-xl bg-[#070b18]/90 border border-white/15 focus:border-cyan-400 focus:outline-none text-base font-['Rajdhani'] font-medium text-white placeholder:text-slate-500 transition-colors"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-1">
              <label
                htmlFor="auth-password"
                className="block text-xs font-['Rajdhani'] font-semibold tracking-wider text-slate-300 uppercase"
              >
                Passwort
              </label>
              {mode === 'login' && (
                <button
                  type="button"
                  onClick={handleForgotPassword}
                  disabled={isBusy}
                  className="text-xs font-['Rajdhani'] font-semibold text-cyan-300 hover:text-cyan-200 transition-colors cursor-pointer disabled:opacity-50"
                >
                  {busyAction === 'reset' ? 'Wird gesendet…' : 'Passwort vergessen?'}
                </button>
              )}
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="auth-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={isBusy}
                placeholder={mode === 'register' ? 'Mindestens 6 Zeichen' : 'Ihr Passwort'}
                className="w-full min-h-[46px] pl-10 pr-12 py-2.5 rounded-xl bg-[#070b18]/90 border border-white/15 focus:border-cyan-400 focus:outline-none text-base font-['Rajdhani'] font-medium text-white placeholder:text-slate-500 transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Passwort verbergen' : 'Passwort anzeigen'}
                className="absolute right-1 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center text-slate-400 hover:text-cyan-300 transition-colors cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {mode === 'register' && (
            <div>
              <label
                htmlFor="auth-password-confirm"
                className="block text-xs font-['Rajdhani'] font-semibold tracking-wider text-slate-300 uppercase mb-1"
              >
                Passwort bestätigen
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="auth-password-confirm"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  disabled={isBusy}
                  placeholder="Passwort wiederholen"
                  className="w-full min-h-[46px] pl-10 pr-3.5 py-2.5 rounded-xl bg-[#070b18]/90 border border-white/15 focus:border-cyan-400 focus:outline-none text-base font-['Rajdhani'] font-medium text-white placeholder:text-slate-500 transition-colors"
                />
              </div>
            </div>
          )}

          {/* Remember Device Toggle */}
          <label className="flex items-start gap-3 pt-1 cursor-pointer select-none group">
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
                  ? 'Anmeldung bleibt dauerhaft gespeichert – auch am iPhone.'
                  : 'Nur für diese Browser-Sitzung angemeldet bleiben.'}
              </span>
            </span>
          </label>

          {infoMessage && (
            <div
              role="status"
              className="p-3.5 rounded-xl bg-emerald-500/12 border border-emerald-400/40 text-xs sm:text-sm font-['Rajdhani'] text-emerald-100 flex items-start gap-2.5 font-semibold"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>{infoMessage}</span>
            </div>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-rose-500/12 border border-rose-500/40 text-xs sm:text-sm font-['Rajdhani'] text-rose-100 space-y-3"
            >
              <div className="flex items-start gap-2.5 font-semibold">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>

              {providerNotEnabled && (
                <div className="pt-2.5 border-t border-rose-400/25 space-y-2.5 text-xs text-slate-200">
                  <p className="leading-relaxed">
                    Einmalig aktivieren (10 Sekunden): Klicken Sie in Firebase auf{' '}
                    <strong>Add new provider → Email/Password → Enable → Save</strong>.
                  </p>
                  <a
                    href={FIREBASE_AUTH_PROVIDERS_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 w-full min-h-[40px] px-3.5 py-2 rounded-lg bg-cyan-400/15 hover:bg-cyan-400/25 text-cyan-200 border border-cyan-400/40 font-['Orbitron'] text-[11px] font-bold tracking-wider transition-colors whitespace-nowrap"
                  >
                    <span>E-Mail/Passwort in Firebase aktivieren</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                  </a>
                </div>
              )}

              {unauthorizedHost && (
                <div className="pt-2.5 border-t border-rose-400/25 space-y-2.5 text-xs text-slate-200">
                  <p className="leading-relaxed">
                    Einmalige Freigabe (ca. 10 Sekunden): Kopieren Sie diese Domain und fügen Sie
                    sie in Firebase unter <strong>Authorized domains → Add domain</strong> ein:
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

          {/* Primary Email/Password Submit CTA */}
          <button
            type="submit"
            disabled={isBusy}
            className="w-full min-h-[48px] flex items-center justify-center gap-2.5 px-5 py-3 rounded-xl font-['Orbitron'] text-xs sm:text-sm font-bold tracking-wider bg-cyan-400 hover:bg-cyan-300 active:scale-[0.99] text-slate-950 border border-cyan-300 shadow-[0_0_22px_rgba(34,211,238,0.35)] disabled:opacity-60 disabled:cursor-wait transition-all cursor-pointer whitespace-nowrap"
          >
            {busyAction === 'email' ? (
              <>
                <UserCheck className="w-4 h-4 shrink-0" />
                <span>{mode === 'login' ? 'Anmeldung läuft…' : 'Konto wird erstellt…'}</span>
              </>
            ) : mode === 'login' ? (
              <>
                <LogIn className="w-4 h-4 shrink-0" />
                <span>Mit E-Mail anmelden</span>
              </>
            ) : (
              <>
                <UserPlus className="w-4 h-4 shrink-0" />
                <span>Konto erstellen &amp; starten</span>
              </>
            )}
          </button>
        </form>

        {/* Divider */}
        <div className="flex items-center gap-3 my-4">
          <div className="h-px flex-1 bg-white/[0.08]" />
          <span className="text-xs font-['Rajdhani'] font-semibold uppercase tracking-widest text-slate-400">
            oder
          </span>
          <div className="h-px flex-1 bg-white/[0.08]" />
        </div>

        {/* Google Sign-In Alternative */}
        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={isBusy}
          className="w-full min-h-[46px] flex items-center justify-center gap-2.5 px-5 py-2.5 rounded-xl font-['Orbitron'] text-xs sm:text-sm font-bold tracking-wider bg-white/[0.07] hover:bg-white/[0.13] active:scale-[0.99] text-white border border-white/15 hover:border-cyan-400/50 disabled:opacity-60 disabled:cursor-wait transition-all cursor-pointer whitespace-nowrap"
        >
          {busyAction === 'google' ? (
            <>
              <UserCheck className="w-4 h-4 text-cyan-300 shrink-0" />
              <span>Google-Anmeldung läuft…</span>
            </>
          ) : (
            <>
              <LogIn className="w-4 h-4 text-cyan-300 shrink-0" />
              <span>Mit Google anmelden</span>
            </>
          )}
        </button>

        {/* Secondary Actions */}
        <div className="mt-5 pt-4 border-t border-white/[0.08] space-y-2.5">
          <button
            type="button"
            onClick={onContinueAsGuest}
            disabled={isBusy}
            className="w-full min-h-[42px] px-4 py-2 rounded-xl text-xs font-['Orbitron'] tracking-wider text-slate-300 hover:text-white bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.08] transition-all cursor-pointer whitespace-nowrap"
          >
            Lokal ohne Konto testen (nur dieser Browser)
          </button>

          {onOpenGitHubUpload && (
            <button
              type="button"
              onClick={onOpenGitHubUpload}
              disabled={isBusy}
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
