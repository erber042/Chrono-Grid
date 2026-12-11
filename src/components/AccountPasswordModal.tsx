import React, { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  X,
  KeyRound,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  ShieldCheck,
  Loader2,
  Smartphone,
} from 'lucide-react';
import {
  changeCurrentUserPassword,
  FIREBASE_AUTH_PROVIDERS_URL,
  formatAuthErrorDe,
  getUserProviderInfo,
  isOperationNotAllowedError,
  isRequiresRecentLoginError,
  linkPasswordToCurrentUser,
  reauthenticateWithGoogle,
  reauthenticateWithPassword,
} from '../firebase';

interface AccountPasswordModalProps {
  isOpen: boolean;
  user: User | null;
  profileDisplayName: string | null;
  onClose: () => void;
  onPasswordLinked: (updatedUser: User) => void;
  onPasswordChanged: () => void;
}

export const AccountPasswordModal: React.FC<AccountPasswordModalProps> = ({
  isOpen,
  user,
  profileDisplayName,
  onClose,
  onPasswordLinked,
  onPasswordChanged,
}) => {
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [needsReauth, setNeedsReauth] = useState(false);
  const [providerNotEnabled, setProviderNotEnabled] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setNewPassword('');
    setConfirmPassword('');
    setCurrentPassword('');
    setShowPassword(false);
    setNeedsReauth(false);
    setProviderNotEnabled(false);
    setErrorMessage(null);
    setSuccessMessage(null);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose, isSubmitting]);

  if (!isOpen || !user) return null;

  const { hasGoogle, hasPassword } = getUserProviderInfo(user);
  const displayName = profileDisplayName || user.displayName || 'Persönliches Konto';
  const userEmail = user.email || '';

  const providerSummary =
    hasGoogle && hasPassword
      ? 'Google · E-Mail & Passwort'
      : hasGoogle
        ? 'Nur Google (noch kein Passwort hinterlegt)'
        : hasPassword
          ? 'E-Mail & Passwort'
          : 'Angemeldet';

  const validateNewPasswords = (): string | null => {
    if (newPassword.length < 6) {
      return 'Bitte wählen Sie ein Passwort mit mindestens 6 Zeichen.';
    }
    if (newPassword !== confirmPassword) {
      return 'Die beiden Passwörter stimmen nicht überein.';
    }
    return null;
  };

  const executePasswordSave = async () => {
    if (!hasPassword) {
      const updatedUser = await linkPasswordToCurrentUser(newPassword);
      setNewPassword('');
      setConfirmPassword('');
      setNeedsReauth(false);
      setSuccessMessage(
        `Passwort erfolgreich verknüpft! Sie können sich am iPhone jetzt direkt mit ${userEmail} und diesem Passwort anmelden.`
      );
      onPasswordLinked(updatedUser);
    } else {
      await changeCurrentUserPassword(newPassword);
      setNewPassword('');
      setConfirmPassword('');
      setCurrentPassword('');
      setNeedsReauth(false);
      setSuccessMessage('Ihr Passwort wurde erfolgreich geändert.');
      onPasswordChanged();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);
    setProviderNotEnabled(false);

    const validationError = validateNewPasswords();
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    setIsSubmitting(true);
    try {
      await executePasswordSave();
    } catch (err) {
      if (isRequiresRecentLoginError(err)) {
        setNeedsReauth(true);
        setErrorMessage(formatAuthErrorDe(err));
      } else if (isOperationNotAllowedError(err)) {
        setProviderNotEnabled(true);
        setErrorMessage(formatAuthErrorDe(err));
      } else {
        setErrorMessage(formatAuthErrorDe(err));
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleReauthAndSave = async () => {
    setErrorMessage(null);
    setSuccessMessage(null);
    setProviderNotEnabled(false);

    const validationError = validateNewPasswords();
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    setIsSubmitting(true);
    try {
      await reauthenticateWithGoogle();
      await executePasswordSave();
    } catch (err) {
      if (isOperationNotAllowedError(err)) {
        setProviderNotEnabled(true);
      }
      setErrorMessage(formatAuthErrorDe(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePasswordReauthAndSave = async () => {
    setErrorMessage(null);
    setSuccessMessage(null);

    const validationError = validateNewPasswords();
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }
    if (!currentPassword) {
      setErrorMessage('Bitte geben Sie zuerst Ihr aktuelles Passwort ein.');
      return;
    }

    setIsSubmitting(true);
    try {
      await reauthenticateWithPassword(currentPassword);
      await executePasswordSave();
    } catch (err) {
      setErrorMessage(formatAuthErrorDe(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-password-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onClose();
      }}
    >
      <div className="glass-panel w-full max-w-lg max-h-[92vh] rounded-2xl border border-cyan-500/35 shadow-[0_0_50px_rgba(0,242,254,0.16)] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-white/[0.08] bg-white/[0.02]">
          <div className="flex items-center gap-2.5 min-w-0">
            <KeyRound className="w-5 h-5 text-cyan-400 shrink-0" />
            <h2
              id="account-password-modal-title"
              className="font-['Orbitron'] text-sm sm:text-base font-bold text-white tracking-wider truncate"
            >
              Konto &amp; Passwort
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-white/[0.06] transition-colors cursor-pointer shrink-0 disabled:opacity-50"
            aria-label="Dialog schließen"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5 font-['Rajdhani'] text-slate-200">
          {/* Flat Account Metadata Rows */}
          <dl className="space-y-2 pb-4 border-b border-white/[0.08] text-sm">
            <div className="flex items-baseline justify-between gap-3">
              <dt className="text-slate-400 uppercase text-xs tracking-wider shrink-0">Konto</dt>
              <dd className="text-white font-semibold truncate text-right">{displayName}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-3">
              <dt className="text-slate-400 uppercase text-xs tracking-wider shrink-0">E-Mail</dt>
              <dd className="font-['JetBrains_Mono'] text-xs sm:text-sm text-cyan-200 truncate text-right">
                {userEmail || '—'}
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-3">
              <dt className="text-slate-400 uppercase text-xs tracking-wider shrink-0">
                Anmeldung
              </dt>
              <dd className="text-slate-200 font-semibold text-right">{providerSummary}</dd>
            </div>
          </dl>

          {/* Explanation */}
          <div className="flex items-start gap-3 text-sm text-slate-300 leading-relaxed">
            <Smartphone className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
            {!hasPassword ? (
              <p>
                <strong className="text-white block">
                  Passwort für iPhone / E-Mail-Login festlegen
                </strong>
                Legen Sie ein Passwort für{' '}
                <span className="font-['JetBrains_Mono'] text-xs text-cyan-200">{userEmail}</span>{' '}
                fest. Danach können Sie sich am iPhone ohne Google anmelden und greifen auf
                dieselben gespeicherten Wochenzeiten zu.
              </p>
            ) : (
              <p>
                <strong className="text-white block">Passwort ändern</strong>
                Ihr Konto ist für den E-Mail-Login auf iPhone und PC freigeschaltet. Hier können Sie
                bei Bedarf ein neues Passwort vergeben.
              </p>
            )}
          </div>

          {successMessage && (
            <div
              role="status"
              className="p-3.5 rounded-xl bg-emerald-500/12 border border-emerald-400/40 text-xs sm:text-sm text-emerald-100 flex items-start gap-2.5 font-semibold"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>{successMessage}</span>
            </div>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-rose-500/12 border border-rose-500/40 text-xs sm:text-sm text-rose-100 space-y-3"
            >
              <div className="flex items-start gap-2.5 font-semibold">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>

              {providerNotEnabled && (
                <div className="pt-2.5 border-t border-rose-400/25 space-y-2.5 text-xs text-slate-200">
                  <p className="leading-relaxed">
                    Bitte aktivieren Sie einmalig in Firebase unter{' '}
                    <strong>Add new provider → Email/Password → Enable → Save</strong>:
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
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
            {/* Hidden username field helps Safari/iOS Keychain associate the password with userEmail */}
            <input
              type="email"
              name="username"
              autoComplete="username"
              value={userEmail}
              readOnly
              className="sr-only"
              tabIndex={-1}
              aria-hidden="true"
            />

            <div>
              <label
                htmlFor="account-new-password"
                className="block text-xs font-['Rajdhani'] font-semibold tracking-wider text-slate-300 uppercase mb-1"
              >
                Neues Passwort
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="account-new-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  disabled={isSubmitting}
                  placeholder="Mindestens 6 Zeichen"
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

            <div>
              <label
                htmlFor="account-confirm-password"
                className="block text-xs font-['Rajdhani'] font-semibold tracking-wider text-slate-300 uppercase mb-1"
              >
                Neues Passwort bestätigen
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="account-confirm-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  disabled={isSubmitting}
                  placeholder="Passwort wiederholen"
                  className="w-full min-h-[46px] pl-10 pr-3.5 py-2.5 rounded-xl bg-[#070b18]/90 border border-white/15 focus:border-cyan-400 focus:outline-none text-base font-['Rajdhani'] font-medium text-white placeholder:text-slate-500 transition-colors"
                />
              </div>
            </div>

            {/* Inline Recent-Login Reauthentication Step */}
            {needsReauth && (
              <div className="pt-3 border-t border-amber-400/30 space-y-3">
                <div className="flex items-start gap-2 text-xs sm:text-sm text-amber-200 font-semibold">
                  <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <span>
                    Bitte bestätigen Sie kurz Ihre aktuelle Anmeldung, damit das neue Passwort
                    gespeichert werden darf:
                  </span>
                </div>

                {hasGoogle ? (
                  <button
                    type="button"
                    onClick={handleGoogleReauthAndSave}
                    disabled={isSubmitting}
                    className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-['Orbitron'] font-bold tracking-wider bg-amber-400 hover:bg-amber-300 text-slate-950 transition-all cursor-pointer disabled:opacity-60 whitespace-nowrap"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                        <span>Bestätigung läuft…</span>
                      </>
                    ) : (
                      <span>Kurz mit Google bestätigen &amp; speichern</span>
                    )}
                  </button>
                ) : (
                  <div className="space-y-2.5">
                    <div>
                      <label
                        htmlFor="account-current-password"
                        className="block text-xs font-['Rajdhani'] font-semibold tracking-wider text-slate-300 uppercase mb-1"
                      >
                        Aktuelles Passwort
                      </label>
                      <input
                        id="account-current-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        disabled={isSubmitting}
                        placeholder="Ihr bisheriges Passwort"
                        className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl bg-[#070b18]/90 border border-amber-400/40 focus:border-cyan-400 focus:outline-none text-base font-['Rajdhani'] font-medium text-white placeholder:text-slate-500 transition-colors"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handlePasswordReauthAndSave}
                      disabled={isSubmitting}
                      className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-['Orbitron'] font-bold tracking-wider bg-amber-400 hover:bg-amber-300 text-slate-950 transition-all cursor-pointer disabled:opacity-60 whitespace-nowrap"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                          <span>Wird gespeichert…</span>
                        </>
                      ) : (
                        <span>Bestätigen &amp; neues Passwort speichern</span>
                      )}
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Form Actions */}
            <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2.5 pt-3 border-t border-white/[0.08]">
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                className="px-4 py-2.5 min-h-[44px] rounded-xl text-xs font-['Orbitron'] tracking-wider text-slate-300 hover:text-white bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50"
              >
                Schließen
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl text-xs font-['Orbitron'] font-bold tracking-wider bg-cyan-400 hover:bg-cyan-300 text-slate-950 border border-cyan-300 shadow-[0_0_18px_rgba(34,211,238,0.3)] disabled:opacity-60 transition-all cursor-pointer whitespace-nowrap"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                    <span>Speichert…</span>
                  </>
                ) : !hasPassword ? (
                  <>
                    <KeyRound className="w-4 h-4 shrink-0" />
                    <span>Passwort verknüpfen</span>
                  </>
                ) : (
                  <>
                    <KeyRound className="w-4 h-4 shrink-0" />
                    <span>Neues Passwort speichern</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
