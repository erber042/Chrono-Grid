import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  CheckCircle2,
  AlertCircle,
  X,
  LayoutDashboard,
  CalendarRange,
  CloudUpload,
  Loader2,
} from 'lucide-react';
import {
  ActiveTab,
  AuthMode,
  DayData,
  PunchState,
  ResetTemplate,
  SyncStatus,
  TrackerConfig,
  WeekKey,
  WeekRecord,
} from './types';
import {
  cloneDays,
  computeCascadingSuggestions,
  calculateWeekSummary,
  createDefaultDays,
  DEFAULT_CONFIG,
  formatShortDayDate,
  formatWeekRangeLabel,
  getCurrentTimeHHMM,
  getIsoWeekKey,
  getLocalDateKey,
  getTodayDayIndex,
  getWeekDates,
  isValidWeekKey,
  sanitizeConfigForStorage,
  sanitizeDaysForStorage,
  shiftIsoWeek,
  timeToMinutes,
} from './utils/timeCalculations';
import { auth, signOutUser } from './firebase';
import {
  ensureUserProfile,
  sanitizePunchState,
  sanitizeResetTemplate,
  saveWeekRecord,
  subscribeToUserSettings,
  subscribeToUserWeeks,
  updateUserDefaultConfig,
  updateUserPunchState,
  updateUserResetTemplate,
} from './utils/cloudSync';
import { Header } from './components/Header';
import { WeekNavigator } from './components/WeekNavigator';
import { ConfigStatsPanel } from './components/ConfigStatsPanel';
import { DayCard } from './components/DayCard';
import { DashboardView } from './components/DashboardView';
import { ExportModal } from './components/ExportModal';
import { ResetConfirmModal } from './components/ResetConfirmModal';
import { ClockInConfirmModal } from './components/ClockInConfirmModal';
import { AuthScreen } from './components/AuthScreen';
import { GitHubUploadModal } from './components/GitHubUploadModal';
import { AccountPasswordModal } from './components/AccountPasswordModal';
import { downloadStandaloneHtml } from './utils/exportStandaloneHtml';
import { exportBackupJson, parseBackupJson } from './utils/jsonBackup';

function isSingleFileRuntimeMode(): boolean {
  if (typeof document === 'undefined') return false;
  return Boolean(document.querySelector('meta[name="chrono-grid-mode"][content="singlefile"]'));
}

function formatCloudSaveErrorDe(err: unknown): string {
  let rawMessage = err instanceof Error ? err.message : String(err || '');
  try {
    const parsed = JSON.parse(rawMessage) as { error?: string };
    if (parsed && typeof parsed.error === 'string') {
      rawMessage = parsed.error;
    }
  } catch {
    // Plain message
  }
  const lower = rawMessage.toLowerCase();
  if (lower.includes('permission') || lower.includes('insufficient permissions')) {
    return 'Speichern abgelehnt (Zugriffsrecht). Bitte Seite neu laden oder erneut anmelden.';
  }
  if (lower.includes('quota') || lower.includes('resource-exhausted')) {
    return 'Tageskontingent der Datenbank erreicht. Wird morgen automatisch zurückgesetzt.';
  }
  if (lower.includes('offline') || lower.includes('unavailable') || lower.includes('network')) {
    return 'Keine Verbindung zur Cloud. Bitte Internet prüfen und „Erneut“ drücken.';
  }
  return rawMessage
    ? `Automatisches Speichern fehlgeschlagen: ${rawMessage.slice(0, 120)}`
    : 'Automatisches Speichern fehlgeschlagen. Bitte Verbindung prüfen.';
}

interface PendingClockIn {
  dayIndex: number;
  dayId: string;
  dayName: string;
  dateKey: string;
  existingStart: string;
  newTime: string;
}

interface ActiveWeekState {
  weekKey: WeekKey;
  baseWeeklyTarget: number;
  overtimeTarget: number;
  days: DayData[];
}

const LEGACY_DAYS_KEY = 'CHRONO_GRID_DAYS_V7';
const LEGACY_CONFIG_KEY = 'CHRONO_GRID_CONFIG_V7';
const LEGACY_PUNCH_KEY = 'CHRONO_GRID_PUNCH_V7';
const LEGACY_TEMPLATE_KEY = 'CHRONO_GRID_RESET_TEMPLATE_V7';
const GUEST_WEEKS_KEY = 'CHRONO_GRID_WEEKS_V8';

function loadLocalGuestState(): {
  config: TrackerConfig;
  weeks: Record<WeekKey, WeekRecord>;
  punchState: PunchState | null;
  resetTemplate: ResetTemplate | null;
  hasLegacyData: boolean;
} {
  let config: TrackerConfig = { ...DEFAULT_CONFIG };
  let weeks: Record<WeekKey, WeekRecord> = {};
  let punchState: PunchState | null = null;
  let resetTemplate: ResetTemplate | null = null;
  let hasLegacyData = false;

  try {
    const savedConfig = localStorage.getItem(LEGACY_CONFIG_KEY);
    if (savedConfig) {
      config = sanitizeConfigForStorage(JSON.parse(savedConfig));
    }
  } catch {
    // Fallback
  }

  try {
    const savedPunch = localStorage.getItem(LEGACY_PUNCH_KEY);
    if (savedPunch) {
      punchState = sanitizePunchState(JSON.parse(savedPunch));
    }
  } catch {
    // Fallback
  }

  try {
    const savedTpl = localStorage.getItem(LEGACY_TEMPLATE_KEY);
    if (savedTpl) {
      resetTemplate = sanitizeResetTemplate(JSON.parse(savedTpl));
    }
  } catch {
    // Fallback
  }

  try {
    const savedWeeksRaw = localStorage.getItem(GUEST_WEEKS_KEY);
    if (savedWeeksRaw) {
      const parsed = JSON.parse(savedWeeksRaw);
      if (parsed && typeof parsed === 'object') {
        for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
          if (!isValidWeekKey(k) || !v || typeof v !== 'object') continue;
          const rec = v as Record<string, unknown>;
          if (!Array.isArray(rec.days)) continue;
          const cfg = sanitizeConfigForStorage({
            baseWeeklyTarget: typeof rec.baseWeeklyTarget === 'number' ? rec.baseWeeklyTarget : config.baseWeeklyTarget,
            overtimeTarget: typeof rec.overtimeTarget === 'number' ? rec.overtimeTarget : config.overtimeTarget,
            timeDisplayFormat: config.timeDisplayFormat,
          });
          weeks[k] = {
            weekKey: k,
            baseWeeklyTarget: cfg.baseWeeklyTarget,
            overtimeTarget: cfg.overtimeTarget,
            days: sanitizeDaysForStorage(rec.days),
            updatedAt: typeof rec.updatedAt === 'string' ? rec.updatedAt : undefined,
          };
          hasLegacyData = true;
        }
      }
    }
  } catch {
    // Fallback
  }

  // Migrate legacy single-week storage if present and multi-week map is empty
  if (Object.keys(weeks).length === 0) {
    try {
      const legacyDaysRaw =
        localStorage.getItem(LEGACY_DAYS_KEY) || localStorage.getItem('CHRONO_CORE_DAYS_V6');
      if (legacyDaysRaw) {
        const parsed = JSON.parse(legacyDaysRaw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const curKey = getIsoWeekKey(new Date());
          weeks[curKey] = {
            weekKey: curKey,
            baseWeeklyTarget: config.baseWeeklyTarget,
            overtimeTarget: config.overtimeTarget,
            days: sanitizeDaysForStorage(parsed),
            updatedAt: new Date().toISOString(),
          };
          hasLegacyData = true;
        }
      }
    } catch {
      // Fallback
    }
  }

  return { config, weeks, punchState, resetTemplate, hasLegacyData };
}

function buildInitialWeekState(
  weekKey: WeekKey,
  savedWeeks: Record<WeekKey, WeekRecord>,
  defaultConfig: TrackerConfig,
  resetTemplate: ResetTemplate | null
): ActiveWeekState {
  const existing = savedWeeks[weekKey];
  if (existing) {
    return {
      weekKey,
      baseWeeklyTarget: existing.baseWeeklyTarget,
      overtimeTarget: existing.overtimeTarget,
      days: cloneDays(existing.days),
    };
  }

  if (resetTemplate) {
    return {
      weekKey,
      baseWeeklyTarget: resetTemplate.config.baseWeeklyTarget,
      overtimeTarget: resetTemplate.config.overtimeTarget,
      days: cloneDays(resetTemplate.days),
    };
  }

  return {
    weekKey,
    baseWeeklyTarget: defaultConfig.baseWeeklyTarget,
    overtimeTarget: defaultConfig.overtimeTarget,
    days: createDefaultDays(),
  };
}

export default function App() {
  const [currentWeekKey, setCurrentWeekKey] = useState<WeekKey>(() => getIsoWeekKey(new Date()));
  const [activeWeekKey, setActiveWeekKey] = useState<WeekKey>(() => getIsoWeekKey(new Date()));

  // Auth & Cloud Sync State
  const [authMode, setAuthMode] = useState<AuthMode>('loading');
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profileDisplayName, setProfileDisplayName] = useState<string | null>(null);
  const [, setAuthProviderVersion] = useState(0);
  const [isCloudInitialLoading, setIsCloudInitialLoading] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');
  const [syncErrorDetail, setSyncErrorDetail] = useState<string | null>(null);
  const [fatalCloudError, setFatalCloudError] = useState<Error | null>(null);
  const [showLocalMigrationBanner, setShowLocalMigrationBanner] = useState(false);
  const [isMigratingLocal, setIsMigratingLocal] = useState(false);

  // Core App Data
  const [defaultConfig, setDefaultConfig] = useState<TrackerConfig>(() => loadLocalGuestState().config);
  const [savedWeeks, setSavedWeeks] = useState<Record<WeekKey, WeekRecord>>(
    () => loadLocalGuestState().weeks
  );
  const [punchState, setPunchState] = useState<PunchState | null>(
    () => loadLocalGuestState().punchState
  );
  const [resetTemplate, setResetTemplate] = useState<ResetTemplate | null>(
    () => loadLocalGuestState().resetTemplate
  );

  // Active Week Working State
  const [activeWeek, setActiveWeek] = useState<ActiveWeekState>(() => {
    const initialLocal = loadLocalGuestState();
    const curKey = getIsoWeekKey(new Date());
    return buildInitialWeekState(curKey, initialLocal.weeks, initialLocal.config, initialLocal.resetTemplate);
  });

  // UI State
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [isGitHubUploadModalOpen, setIsGitHubUploadModalOpen] = useState(false);
  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);
  const [pendingClockIn, setPendingClockIn] = useState<PendingClockIn | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const showGitHubUploadButton = useMemo(() => !isSingleFileRuntimeMode(), []);

  const jsonFileInputRef = useRef<HTMLInputElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const saveDebounceRef = useRef<number | null>(null);
  const isDirtyRef = useRef<boolean>(false);
  const editVersionRef = useRef<number>(0);

  // Refs for latest state inside async callbacks without stale closures
  const savedWeeksRef = useRef(savedWeeks);
  savedWeeksRef.current = savedWeeks;
  const activeWeekRef = useRef(activeWeek);
  activeWeekRef.current = activeWeek;
  const defaultConfigRef = useRef(defaultConfig);
  defaultConfigRef.current = defaultConfig;
  const resetTemplateRef = useRef(resetTemplate);
  resetTemplateRef.current = resetTemplate;
  const firebaseUserRef = useRef(firebaseUser);
  firebaseUserRef.current = firebaseUser;
  const authModeRef = useRef(authMode);
  authModeRef.current = authMode;

  if (fatalCloudError) {
    throw fatalCloudError;
  }

  const showToast = useCallback((type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 4500);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
      if (saveDebounceRef.current !== null) window.clearTimeout(saveDebounceRef.current);
    };
  }, []);

  // Keep currentWeekKey fresh if tab stays open past Sunday midnight
  useEffect(() => {
    const id = window.setInterval(() => {
      const next = getIsoWeekKey(new Date());
      setCurrentWeekKey((prev) => (prev !== next ? next : prev));
    }, 60_000);
    return () => window.clearInterval(id);
  }, []);

  // Computed cascading suggestions & week summary for the active week
  const activeDaysWithSuggestions = useMemo(() => {
    return computeCascadingSuggestions(
      activeWeek.days,
      activeWeek.baseWeeklyTarget,
      activeWeek.overtimeTarget
    );
  }, [activeWeek.days, activeWeek.baseWeeklyTarget, activeWeek.overtimeTarget]);

  const summary = useMemo(() => {
    return calculateWeekSummary(
      activeDaysWithSuggestions,
      activeWeek.baseWeeklyTarget,
      activeWeek.overtimeTarget
    );
  }, [activeDaysWithSuggestions, activeWeek.baseWeeklyTarget, activeWeek.overtimeTarget]);

  const activeConfig: TrackerConfig = useMemo(
    () => ({
      baseWeeklyTarget: activeWeek.baseWeeklyTarget,
      overtimeTarget: activeWeek.overtimeTarget,
      timeDisplayFormat: defaultConfig.timeDisplayFormat,
    }),
    [activeWeek.baseWeeklyTarget, activeWeek.overtimeTarget, defaultConfig.timeDisplayFormat]
  );

  const weekDates = useMemo(() => getWeekDates(activeWeekKey), [activeWeekKey]);
  const isCurrentWeek = activeWeekKey === currentWeekKey;
  const isActiveWeekSaved = Boolean(savedWeeks[activeWeekKey]);
  const weekMeta = useMemo(() => formatWeekRangeLabel(activeWeekKey), [activeWeekKey]);

  // -------------------------------------------------------------------------
  // Persist Week Helper (Cloud Firestore or Guest localStorage)
  // -------------------------------------------------------------------------
  const persistWeekNow = useCallback(
    async (
      weekToSave: ActiveWeekState,
      versionAtSchedule?: number
    ): Promise<void> => {
      const computedDays = computeCascadingSuggestions(
        weekToSave.days,
        weekToSave.baseWeeklyTarget,
        weekToSave.overtimeTarget
      );

      const record: WeekRecord = {
        weekKey: weekToSave.weekKey,
        baseWeeklyTarget: weekToSave.baseWeeklyTarget,
        overtimeTarget: weekToSave.overtimeTarget,
        days: sanitizeDaysForStorage(computedDays),
        updatedAt: new Date().toISOString(),
      };

      const mode = authModeRef.current;
      const user = firebaseUserRef.current;

      if (mode === 'signed-in' && user) {
        setSyncStatus('saving');
        setSyncErrorDetail(null);
        const knownExists = Boolean(savedWeeksRef.current[weekToSave.weekKey]);
        try {
          await saveWeekRecord(
            user.uid,
            weekToSave.weekKey,
            {
              baseWeeklyTarget: record.baseWeeklyTarget,
              overtimeTarget: record.overtimeTarget,
              days: record.days,
            },
            knownExists
          );
          // Optimistically update local map as well (onSnapshot will also confirm)
          setSavedWeeks((prev) => ({ ...prev, [record.weekKey]: record }));
          if (versionAtSchedule === undefined || versionAtSchedule === editVersionRef.current) {
            isDirtyRef.current = false;
            setSyncStatus('saved');
            setSyncErrorDetail(null);
          }
        } catch (err) {
          console.error('Auto-save failed:', err);
          const friendlyMsg = formatCloudSaveErrorDe(err);
          setSyncStatus('error');
          setSyncErrorDetail(friendlyMsg);
          showToast('error', friendlyMsg);
        }
      } else if (mode === 'guest') {
        setSavedWeeks((prev) => {
          const next = { ...prev, [record.weekKey]: record };
          try {
            localStorage.setItem(GUEST_WEEKS_KEY, JSON.stringify(next));
            localStorage.setItem(LEGACY_DAYS_KEY, JSON.stringify(record.days));
          } catch {
            // Ignore storage errors
          }
          return next;
        });
        isDirtyRef.current = false;
        setSyncStatus('local');
      }
    },
    [showToast]
  );

  const scheduleWeekSave = useCallback(
    (nextWeekState: ActiveWeekState, immediate = false) => {
      isDirtyRef.current = true;
      editVersionRef.current += 1;
      const capturedVersion = editVersionRef.current;

      if (saveDebounceRef.current !== null) {
        window.clearTimeout(saveDebounceRef.current);
        saveDebounceRef.current = null;
      }

      if (authModeRef.current === 'signed-in') {
        setSyncStatus('saving');
      }

      if (immediate) {
        void persistWeekNow(nextWeekState, capturedVersion);
        return;
      }

      saveDebounceRef.current = window.setTimeout(() => {
        saveDebounceRef.current = null;
        void persistWeekNow(nextWeekState, capturedVersion);
      }, 550);
    },
    [persistWeekNow]
  );

  const flushPendingSave = useCallback(async () => {
    if (saveDebounceRef.current !== null) {
      window.clearTimeout(saveDebounceRef.current);
      saveDebounceRef.current = null;
    }
    if (isDirtyRef.current) {
      await persistWeekNow(activeWeekRef.current, editVersionRef.current);
    }
  }, [persistWeekNow]);

  const handleRetrySave = useCallback(() => {
    if (saveDebounceRef.current !== null) {
      window.clearTimeout(saveDebounceRef.current);
      saveDebounceRef.current = null;
    }
    isDirtyRef.current = true;
    void persistWeekNow(activeWeekRef.current, editVersionRef.current);
  }, [persistWeekNow]);

  // Flush pending debounced edits immediately if tab is hidden or app goes to background
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        void flushPendingSave();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [flushPendingSave]);

  // -------------------------------------------------------------------------
  // Firebase Auth & Real-Time Firestore Subscriptions
  // -------------------------------------------------------------------------
  useEffect(() => {
    let unsubSettings: (() => void) | null = null;
    let unsubWeeks: (() => void) | null = null;
    let isCancelled = false;

    const cleanupSubs = () => {
      if (unsubSettings) {
        unsubSettings();
        unsubSettings = null;
      }
      if (unsubWeeks) {
        unsubWeeks();
        unsubWeeks = null;
      }
    };

    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      cleanupSubs();
      if (isCancelled) return;

      if (!user) {
        setFirebaseUser(null);
        setProfileDisplayName(null);
        setIsAccountModalOpen(false);
        setIsCloudInitialLoading(false);
        setAuthMode((prev) => (prev === 'guest' ? 'guest' : 'signed-out'));
        return;
      }

      setFirebaseUser(user);
      setProfileDisplayName(user.displayName || null);
      setAuthMode('signed-in');
      setIsCloudInitialLoading(true);
      setSyncStatus('idle');

      try {
        const localBeforeLogin = loadLocalGuestState();
        const initialSettings = await ensureUserProfile(user, localBeforeLogin.config);
        if (isCancelled) return;

        defaultConfigRef.current = initialSettings.defaultConfig;
        resetTemplateRef.current = initialSettings.resetTemplate;
        if (initialSettings.displayName) {
          setProfileDisplayName(initialSettings.displayName);
        }
        setDefaultConfig(initialSettings.defaultConfig);
        setPunchState(initialSettings.punchState);
        setResetTemplate(initialSettings.resetTemplate);

        let receivedInitialWeeks = false;

        unsubSettings = subscribeToUserSettings(
          user.uid,
          (settings) => {
            if (!settings || isCancelled) return;
            defaultConfigRef.current = settings.defaultConfig;
            resetTemplateRef.current = settings.resetTemplate;
            if (settings.displayName) {
              setProfileDisplayName(settings.displayName);
            }
            setDefaultConfig(settings.defaultConfig);
            setPunchState(settings.punchState);
            setResetTemplate(settings.resetTemplate);

            const curKey = activeWeekRef.current.weekKey;
            if (!isDirtyRef.current && !savedWeeksRef.current[curKey]) {
              setActiveWeek(
                buildInitialWeekState(
                  curKey,
                  savedWeeksRef.current,
                  settings.defaultConfig,
                  settings.resetTemplate
                )
              );
            }
          },
          (err) => {
            if (err instanceof Error) setFatalCloudError(err);
          }
        );

        unsubWeeks = subscribeToUserWeeks(
          user.uid,
          (weeksMap) => {
            if (isCancelled) return;
            setSavedWeeks(weeksMap);

            const curActiveKey = activeWeekRef.current.weekKey;
            if (!isDirtyRef.current) {
              setActiveWeek(
                buildInitialWeekState(
                  curActiveKey,
                  weeksMap,
                  defaultConfigRef.current,
                  resetTemplateRef.current
                )
              );
            }

            if (!receivedInitialWeeks) {
              receivedInitialWeeks = true;
              setIsCloudInitialLoading(false);
              setSyncStatus(weeksMap[curActiveKey] ? 'saved' : 'idle');

              // Offer 1-click migration if local browser data exists & hasn't been migrated for this user yet
              const migratedFlagKey = `CHRONO_GRID_MIGRATED_${user.uid}`;
              const alreadyHandled = localStorage.getItem(migratedFlagKey) === 'done';
              if (
                !alreadyHandled &&
                localBeforeLogin.hasLegacyData &&
                Object.keys(weeksMap).length === 0
              ) {
                setShowLocalMigrationBanner(true);
              }
            }
          },
          (err) => {
            if (err instanceof Error) setFatalCloudError(err);
          }
        );
      } catch (err) {
        setIsCloudInitialLoading(false);
        if (err instanceof Error) {
          setFatalCloudError(err);
        }
      }
    });

    return () => {
      isCancelled = true;
      cleanupSubs();
      unsubAuth();
    };
  }, []);

  // Guest Mode localStorage persistence for settings
  useEffect(() => {
    if (authMode !== 'guest') return;
    try {
      localStorage.setItem(LEGACY_CONFIG_KEY, JSON.stringify(defaultConfig));
      if (punchState) {
        localStorage.setItem(LEGACY_PUNCH_KEY, JSON.stringify(punchState));
      } else {
        localStorage.removeItem(LEGACY_PUNCH_KEY);
      }
      if (resetTemplate) {
        localStorage.setItem(LEGACY_TEMPLATE_KEY, JSON.stringify(resetTemplate));
      } else {
        localStorage.removeItem(LEGACY_TEMPLATE_KEY);
      }
    } catch {
      // Ignore
    }
  }, [authMode, defaultConfig, punchState, resetTemplate]);

  // -------------------------------------------------------------------------
  // Week Switching (Flushes outgoing save first!)
  // -------------------------------------------------------------------------
  const switchToWeek = useCallback(
    async (targetWeekKey: WeekKey) => {
      if (!isValidWeekKey(targetWeekKey)) return;
      if (targetWeekKey === activeWeekRef.current.weekKey) return;

      await flushPendingSave();

      setActiveWeekKey(targetWeekKey);
      const nextState = buildInitialWeekState(
        targetWeekKey,
        savedWeeksRef.current,
        defaultConfigRef.current,
        resetTemplateRef.current
      );
      setActiveWeek(nextState);
      isDirtyRef.current = false;

      if (authModeRef.current === 'signed-in') {
        setSyncStatus(savedWeeksRef.current[targetWeekKey] ? 'saved' : 'idle');
      } else {
        setSyncStatus('local');
      }
    },
    [flushPendingSave]
  );

  const handlePrevWeek = useCallback(() => {
    void switchToWeek(shiftIsoWeek(activeWeekRef.current.weekKey, -1));
  }, [switchToWeek]);

  const handleNextWeek = useCallback(() => {
    void switchToWeek(shiftIsoWeek(activeWeekRef.current.weekKey, 1));
  }, [switchToWeek]);

  const handleJumpToToday = useCallback(() => {
    const todayWeek = getIsoWeekKey(new Date());
    setCurrentWeekKey(todayWeek);
    void switchToWeek(todayWeek);
  }, [switchToWeek]);

  // -------------------------------------------------------------------------
  // Auth & Local Migration Actions
  // -------------------------------------------------------------------------
  const handleContinueAsGuest = useCallback(() => {
    const local = loadLocalGuestState();
    const curKey = getIsoWeekKey(new Date());
    setDefaultConfig(local.config);
    setSavedWeeks(local.weeks);
    setPunchState(local.punchState);
    setResetTemplate(local.resetTemplate);
    setActiveWeekKey(curKey);
    setActiveWeek(buildInitialWeekState(curKey, local.weeks, local.config, local.resetTemplate));
    setSyncStatus('local');
    setAuthMode('guest');
  }, []);

  const handleSignOut = useCallback(async () => {
    await flushPendingSave();
    try {
      await signOutUser();
      setSavedWeeks({});
      setShowLocalMigrationBanner(false);
      setAuthMode('signed-out');
      showToast('success', 'Erfolgreich abgemeldet.');
    } catch {
      showToast('error', 'Abmeldung fehlgeschlagen.');
    }
  }, [flushPendingSave, showToast]);

  const handleOpenSignIn = useCallback(() => {
    setAuthMode('signed-out');
  }, []);

  const handleMigrateLocalDataToCloud = useCallback(async () => {
    const user = firebaseUserRef.current;
    if (!user) return;
    setIsMigratingLocal(true);
    try {
      const local = loadLocalGuestState();
      await updateUserDefaultConfig(
        user.uid,
        local.config,
        user.displayName || '',
        user.email || ''
      );
      if (local.resetTemplate) {
        await updateUserResetTemplate(user.uid, local.resetTemplate);
      }
      if (local.punchState) {
        await updateUserPunchState(user.uid, local.punchState);
      }
      const weekEntries = Object.values(local.weeks);
      for (const w of weekEntries) {
        await saveWeekRecord(
          user.uid,
          w.weekKey,
          {
            baseWeeklyTarget: w.baseWeeklyTarget,
            overtimeTarget: w.overtimeTarget,
            days: w.days,
          },
          Boolean(savedWeeksRef.current[w.weekKey])
        );
      }
      localStorage.setItem(`CHRONO_GRID_MIGRATED_${user.uid}`, 'done');
      setShowLocalMigrationBanner(false);
      showToast(
        'success',
        `${weekEntries.length} lokale ${weekEntries.length === 1 ? 'Woche' : 'Wochen'} in Ihr Cloud-Konto übernommen.`
      );
    } catch {
      showToast('error', 'Übernahme der lokalen Daten fehlgeschlagen.');
    } finally {
      setIsMigratingLocal(false);
    }
  }, [showToast]);

  const handleDismissMigrationBanner = useCallback(() => {
    const user = firebaseUserRef.current;
    if (user) {
      try {
        localStorage.setItem(`CHRONO_GRID_MIGRATED_${user.uid}`, 'done');
      } catch {
        // Ignore
      }
    }
    setShowLocalMigrationBanner(false);
  }, []);

  // -------------------------------------------------------------------------
  // Config & Week Editing Handlers
  // -------------------------------------------------------------------------
  const updateActiveWeekAndSave = useCallback(
    (updater: (prev: ActiveWeekState) => ActiveWeekState, immediate = false) => {
      const next = updater(activeWeekRef.current);
      activeWeekRef.current = next;
      setActiveWeek(next);
      scheduleWeekSave(next, immediate);
    },
    [scheduleWeekSave]
  );

  const handleBaseTargetChange = useCallback(
    (newBase: number) => {
      const clamped = Math.min(168, Math.max(0, newBase));
      updateActiveWeekAndSave((prev) => ({ ...prev, baseWeeklyTarget: clamped }));
      const nextConfig: TrackerConfig = { ...defaultConfigRef.current, baseWeeklyTarget: clamped };
      defaultConfigRef.current = nextConfig;
      setDefaultConfig(nextConfig);
      const user = firebaseUserRef.current;
      if (authModeRef.current === 'signed-in' && user) {
        void updateUserDefaultConfig(user.uid, nextConfig).catch((err) => {
          console.error('Failed to sync base target default:', err);
        });
      }
    },
    [updateActiveWeekAndSave]
  );

  const handleOvertimeTargetChange = useCallback(
    (newOvertime: number) => {
      const clamped = Math.min(100, Math.max(-100, newOvertime));
      updateActiveWeekAndSave((prev) => ({ ...prev, overtimeTarget: clamped }));
    },
    [updateActiveWeekAndSave]
  );

  const handleToggleTimeFormat = useCallback(() => {
    const nextConfig: TrackerConfig = {
      ...defaultConfigRef.current,
      timeDisplayFormat:
        defaultConfigRef.current.timeDisplayFormat === 'decimal' ? 'hours-minutes' : 'decimal',
    };
    defaultConfigRef.current = nextConfig;
    setDefaultConfig(nextConfig);
    const user = firebaseUserRef.current;
    if (authModeRef.current === 'signed-in' && user) {
      void updateUserDefaultConfig(user.uid, nextConfig).catch((err) => {
        console.error('Failed to sync time format preference:', err);
      });
    }
  }, []);

  const handleUpdateStartTime = useCallback(
    (index: number, val: string) => {
      updateActiveWeekAndSave((prev) => {
        const nextDays = [...prev.days];
        nextDays[index] = { ...nextDays[index], startTime: val };
        return { ...prev, days: nextDays };
      });
    },
    [updateActiveWeekAndSave]
  );

  const handleUpdateEndTime = useCallback(
    (index: number, val: string) => {
      updateActiveWeekAndSave((prev) => {
        const nextDays = [...prev.days];
        nextDays[index] = { ...nextDays[index], endTime: val, isManualEnd: true };
        return { ...prev, days: nextDays };
      });
    },
    [updateActiveWeekAndSave]
  );

  const handleUpdateWorkWindow = useCallback(
    (index: number, field: 'windowStart' | 'windowEnd', val: string) => {
      updateActiveWeekAndSave((prev) => {
        const nextDays = [...prev.days];
        nextDays[index] = { ...nextDays[index], [field]: val };
        return { ...prev, days: nextDays };
      });
    },
    [updateActiveWeekAndSave]
  );

  const handleResetToAuto = useCallback(
    (index: number) => {
      updateActiveWeekAndSave((prev) => {
        const nextDays = [...prev.days];
        nextDays[index] = { ...nextDays[index], isManualEnd: false };
        return { ...prev, days: nextDays };
      });
    },
    [updateActiveWeekAndSave]
  );

  const handleToggleVacation = useCallback(
    (index: number, isChecked: boolean) => {
      updateActiveWeekAndSave((prev) => {
        const nextDays = [...prev.days];
        nextDays[index] = { ...nextDays[index], vacation: isChecked };
        return { ...prev, days: nextDays };
      });
    },
    [updateActiveWeekAndSave]
  );

  const handleAddBreak = useCallback(
    (dayIndex: number) => {
      updateActiveWeekAndSave((prev) => {
        const nextDays = [...prev.days];
        const targetDay = nextDays[dayIndex];
        if (!targetDay || targetDay.breaks.length >= 20) return prev;
        const newBreakId = `b_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
        nextDays[dayIndex] = {
          ...targetDay,
          breaks: [...targetDay.breaks, { id: newBreakId, start: '10:00', end: '10:15' }],
        };
        return { ...prev, days: nextDays };
      });
    },
    [updateActiveWeekAndSave]
  );

  const handleDeleteBreak = useCallback(
    (dayIndex: number, breakIndex: number) => {
      updateActiveWeekAndSave((prev) => {
        const nextDays = [...prev.days];
        const targetDay = nextDays[dayIndex];
        if (!targetDay) return prev;
        nextDays[dayIndex] = {
          ...targetDay,
          breaks: targetDay.breaks.filter((_, i) => i !== breakIndex),
        };
        return { ...prev, days: nextDays };
      });
    },
    [updateActiveWeekAndSave]
  );

  const handleUpdateBreak = useCallback(
    (dayIndex: number, breakIndex: number, field: 'start' | 'end', val: string) => {
      updateActiveWeekAndSave((prev) => {
        const nextDays = [...prev.days];
        const targetDay = nextDays[dayIndex];
        if (!targetDay) return prev;
        nextDays[dayIndex] = {
          ...targetDay,
          breaks: targetDay.breaks.map((b, i) => (i === breakIndex ? { ...b, [field]: val } : b)),
        };
        return { ...prev, days: nextDays };
      });
    },
    [updateActiveWeekAndSave]
  );

  // -------------------------------------------------------------------------
  // Reset Template & Week Reset Handlers
  // -------------------------------------------------------------------------
  const persistPunchState = useCallback((nextPunch: PunchState | null) => {
    setPunchState(nextPunch);
    const user = firebaseUserRef.current;
    if (authModeRef.current === 'signed-in' && user) {
      void updateUserPunchState(user.uid, nextPunch).catch(() => {});
    }
  }, []);

  const handleSaveAsResetTemplate = useCallback(() => {
    const snapshot: ResetTemplate = {
      savedAt: new Date().toISOString(),
      config: { ...activeConfig },
      days: sanitizeDaysForStorage(cloneDays(activeDaysWithSuggestions)),
    };
    setResetTemplate(snapshot);
    const user = firebaseUserRef.current;
    if (authModeRef.current === 'signed-in' && user) {
      void updateUserResetTemplate(user.uid, snapshot).catch(() => {
        showToast('error', 'Vorlage konnte nicht in der Cloud gespeichert werden.');
      });
    }
    showToast('success', 'Aktuelle Eingaben wurden als Standard-Vorlage für neue Wochen & Reset gespeichert.');
  }, [activeConfig, activeDaysWithSuggestions, showToast]);

  const handleClearResetTemplate = useCallback(() => {
    setResetTemplate(null);
    const user = firebaseUserRef.current;
    if (authModeRef.current === 'signed-in' && user) {
      void updateUserResetTemplate(user.uid, null).catch(() => {});
    }
    showToast('success', 'Eigene Vorlage gelöscht. Neue Wochen und Resets nutzen wieder Werkseinstellungen.');
  }, [showToast]);

  const handleConfirmResetWeek = useCallback(() => {
    if (resetTemplate) {
      updateActiveWeekAndSave(
        (prev) => ({
          ...prev,
          baseWeeklyTarget: resetTemplate.config.baseWeeklyTarget,
          overtimeTarget: resetTemplate.config.overtimeTarget,
          days: cloneDays(resetTemplate.days),
        }),
        true
      );
      if (isCurrentWeek) persistPunchState(null);
      showToast('success', `${weekMeta.kwLabel} auf Ihre gespeicherte Vorlage zurückgesetzt.`);
    } else {
      updateActiveWeekAndSave(
        (prev) => ({
          ...prev,
          days: createDefaultDays(),
        }),
        true
      );
      if (isCurrentWeek) persistPunchState(null);
      showToast('success', `${weekMeta.kwLabel} auf Werkseinstellungen zurückgesetzt.`);
    }
  }, [resetTemplate, updateActiveWeekAndSave, isCurrentWeek, persistPunchState, showToast, weekMeta.kwLabel]);

  const handleConfirmFactoryReset = useCallback(() => {
    updateActiveWeekAndSave(
      (prev) => ({
        ...prev,
        baseWeeklyTarget: 40,
        overtimeTarget: 0,
        days: createDefaultDays(),
      }),
      true
    );
    if (isCurrentWeek) persistPunchState(null);
    showToast('success', `${weekMeta.kwLabel} auf Werkseinstellungen zurückgesetzt.`);
  }, [updateActiveWeekAndSave, isCurrentWeek, persistPunchState, showToast, weekMeta.kwLabel]);

  // -------------------------------------------------------------------------
  // Stempeluhr (Kommt / Geht) — strictly tied to real current week
  // -------------------------------------------------------------------------
  const handleClockIn = useCallback(() => {
    const now = new Date();
    const realWeekKey = getIsoWeekKey(now);
    if (activeWeekRef.current.weekKey !== realWeekKey) {
      void switchToWeek(realWeekKey);
      showToast('success', 'Zur aktuellen Woche gewechselt. Bitte erneut Kommt drücken.');
      return;
    }

    const todayIdx = getTodayDayIndex(now);
    const timeStr = getCurrentTimeHHMM(now);
    const dateKey = getLocalDateKey(now);
    const targetDay = activeWeekRef.current.days[todayIdx];
    if (!targetDay) return;

    const isPunchFromToday = Boolean(
      punchState && punchState.dateKey === dateKey && punchState.dayId === targetDay.id
    );

    if (isPunchFromToday && punchState?.checkedInAt && !punchState?.checkedOutAt && !targetDay.vacation) {
      return;
    }

    // Returning after Geht on the same day -> add absence as break
    if (isPunchFromToday && punchState?.checkedOutAt && !targetDay.vacation) {
      const absenceStart = punchState.checkedOutAt;
      const absenceMinutes = timeToMinutes(timeStr) - timeToMinutes(absenceStart);

      updateActiveWeekAndSave((prev) => {
        const nextDays = [...prev.days];
        const current = nextDays[todayIdx];
        if (!current) return prev;

        let updatedBreaks = current.breaks;
        if (absenceMinutes > 0 && current.breaks.length < 20) {
          const newBreakId = `b_stamp_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
          updatedBreaks = [
            ...current.breaks,
            { id: newBreakId, start: absenceStart, end: timeStr },
          ].sort((a, b) => {
            const diff = timeToMinutes(a.start) - timeToMinutes(b.start);
            return diff !== 0 ? diff : timeToMinutes(a.end) - timeToMinutes(b.end);
          });
        }

        nextDays[todayIdx] = {
          ...current,
          vacation: false,
          isManualEnd: false,
          breaks: updatedBreaks,
        };
        return { ...prev, days: nextDays };
      }, true);

      persistPunchState({
        dateKey,
        dayId: targetDay.id,
        checkedInAt: punchState.checkedInAt || targetDay.startTime || timeStr,
        checkedOutAt: null,
      });

      if (absenceMinutes > 0) {
        showToast(
          'success',
          `Kommt (${targetDay.name}, ${timeStr} Uhr) · Abwesenheit ${absenceStart}–${timeStr} (${absenceMinutes} Min.) als Pause ergänzt`
        );
      } else {
        showToast(
          'success',
          `Kommt (${targetDay.name}, ${timeStr} Uhr) · Zeiterfassung läuft weiter`
        );
      }
      return;
    }

    const existingStart = (targetDay.startTime || '').trim();
    if (existingStart && existingStart !== timeStr) {
      setPendingClockIn({
        dayIndex: todayIdx,
        dayId: targetDay.id,
        dayName: targetDay.name,
        dateKey,
        existingStart,
        newTime: timeStr,
      });
      return;
    }

    updateActiveWeekAndSave((prev) => {
      const nextDays = [...prev.days];
      const current = nextDays[todayIdx];
      if (!current) return prev;
      nextDays[todayIdx] = {
        ...current,
        vacation: false,
        startTime: timeStr,
        isManualEnd: false,
      };
      return { ...prev, days: nextDays };
    }, true);

    persistPunchState({
      dateKey,
      dayId: targetDay.id,
      checkedInAt: timeStr,
      checkedOutAt: null,
    });
    showToast('success', `Kommt: ${targetDay.name} um ${timeStr} Uhr`);
  }, [punchState, switchToWeek, updateActiveWeekAndSave, persistPunchState, showToast]);

  const handleConfirmClockInOverwrite = useCallback(() => {
    if (!pendingClockIn) return;
    const { dayIndex, dayId, dayName, dateKey, newTime } = pendingClockIn;

    updateActiveWeekAndSave((prev) => {
      const nextDays = [...prev.days];
      const current = nextDays[dayIndex];
      if (!current) return prev;
      nextDays[dayIndex] = {
        ...current,
        vacation: false,
        startTime: newTime,
        isManualEnd: false,
      };
      return { ...prev, days: nextDays };
    }, true);

    persistPunchState({
      dateKey,
      dayId,
      checkedInAt: newTime,
      checkedOutAt: null,
    });
    setPendingClockIn(null);
    showToast('success', `Kommt: ${dayName} um ${newTime} Uhr (Beginn überschrieben)`);
  }, [pendingClockIn, updateActiveWeekAndSave, persistPunchState, showToast]);

  const handleConfirmClockInKeep = useCallback(() => {
    if (!pendingClockIn) return;
    const { dayIndex, dayId, dayName, dateKey, existingStart } = pendingClockIn;

    updateActiveWeekAndSave((prev) => {
      const nextDays = [...prev.days];
      const current = nextDays[dayIndex];
      if (!current) return prev;
      nextDays[dayIndex] = {
        ...current,
        vacation: false,
        isManualEnd: false,
      };
      return { ...prev, days: nextDays };
    }, true);

    persistPunchState({
      dateKey,
      dayId,
      checkedInAt: existingStart,
      checkedOutAt: null,
    });
    setPendingClockIn(null);
    showToast('success', `Kommt: ${dayName} · Bestehender Beginn (${existingStart} Uhr) beibehalten`);
  }, [pendingClockIn, updateActiveWeekAndSave, persistPunchState, showToast]);

  const handleClockOut = useCallback(() => {
    const now = new Date();
    const realWeekKey = getIsoWeekKey(now);
    if (activeWeekRef.current.weekKey !== realWeekKey) {
      void switchToWeek(realWeekKey);
      showToast('success', 'Zur aktuellen Woche gewechselt. Bitte erneut Geht drücken.');
      return;
    }

    const todayIdx = getTodayDayIndex(now);
    const timeStr = getCurrentTimeHHMM(now);
    const dateKey = getLocalDateKey(now);
    const targetDay = activeWeekRef.current.days[todayIdx];
    if (!targetDay) return;

    const isPunchFromToday = Boolean(
      punchState && punchState.dateKey === dateKey && punchState.dayId === targetDay.id
    );

    if (isPunchFromToday && punchState?.checkedOutAt && !targetDay.vacation) {
      return;
    }

    updateActiveWeekAndSave((prev) => {
      const nextDays = [...prev.days];
      const current = nextDays[todayIdx];
      if (!current) return prev;
      nextDays[todayIdx] = {
        ...current,
        vacation: false,
        endTime: timeStr,
        isManualEnd: true,
      };
      return { ...prev, days: nextDays };
    }, true);

    persistPunchState({
      dateKey,
      dayId: targetDay.id,
      checkedInAt:
        isPunchFromToday && punchState?.checkedInAt
          ? punchState.checkedInAt
          : targetDay.startTime || timeStr,
      checkedOutAt: timeStr,
    });

    if (timeToMinutes(timeStr) < timeToMinutes(targetDay.startTime)) {
      showToast(
        'error',
        `Geht (${timeStr} Uhr) liegt vor Beginn (${targetDay.startTime} Uhr) – bitte im Wochenplan prüfen.`
      );
    } else {
      showToast('success', `Geht: ${targetDay.name} um ${timeStr} Uhr`);
    }
  }, [punchState, switchToWeek, updateActiveWeekAndSave, persistPunchState, showToast]);

  // -------------------------------------------------------------------------
  // Navigation, Exports & Multi-Week JSON Backup
  // -------------------------------------------------------------------------
  const handleOpenWeekPlan = useCallback((dayId?: string) => {
    setActiveTab('weekplan');
    if (dayId) {
      window.setTimeout(() => {
        const el = document.getElementById(`day-card-${dayId}`);
        el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    }
  }, []);

  const handleDownloadHtml = useCallback(() => {
    downloadStandaloneHtml(activeConfig, activeDaysWithSuggestions, punchState, resetTemplate);
    showToast('success', `Offline-HTML für ${weekMeta.kwLabel} wurde heruntergeladen.`);
  }, [activeConfig, activeDaysWithSuggestions, punchState, resetTemplate, showToast, weekMeta.kwLabel]);

  const handleExportJson = useCallback(() => {
    const filename = exportBackupJson(
      activeConfig,
      activeWeekKey,
      activeDaysWithSuggestions,
      savedWeeks,
      resetTemplate
    );
    const totalCount = Object.keys({ ...savedWeeks, [activeWeekKey]: true }).length;
    showToast('success', `Multi-Wochen-Backup (${totalCount} Wochen) gespeichert: ${filename}`);
  }, [activeConfig, activeWeekKey, activeDaysWithSuggestions, savedWeeks, resetTemplate, showToast]);

  const handleImportJsonClick = useCallback(() => {
    jsonFileInputRef.current?.click();
  }, []);

  const handleImportJsonChange = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file) return;

      try {
        const text = await file.text();
        const parsed = parseBackupJson(text);
        const user = firebaseUserRef.current;
        const isCloud = authModeRef.current === 'signed-in' && Boolean(user);

        setDefaultConfig(parsed.config);
        if (isCloud && user) {
          await updateUserDefaultConfig(user.uid, parsed.config);
        }

        if (parsed.resetTemplate !== undefined) {
          setResetTemplate(parsed.resetTemplate);
          if (isCloud && user) {
            await updateUserResetTemplate(user.uid, parsed.resetTemplate);
          }
        }

        if (parsed.version === 2 && parsed.weeks && Object.keys(parsed.weeks).length > 0) {
          const importedEntries = Object.values(parsed.weeks);
          if (isCloud && user) {
            setSyncStatus('saving');
            for (const w of importedEntries) {
              await saveWeekRecord(
                user.uid,
                w.weekKey,
                {
                  baseWeeklyTarget: w.baseWeeklyTarget,
                  overtimeTarget: w.overtimeTarget,
                  days: w.days,
                },
                Boolean(savedWeeksRef.current[w.weekKey])
              );
            }
            setSyncStatus('saved');
          } else {
            const merged = { ...savedWeeksRef.current, ...parsed.weeks };
            setSavedWeeks(merged);
            try {
              localStorage.setItem(GUEST_WEEKS_KEY, JSON.stringify(merged));
            } catch {
              // Ignore
            }
          }

          const targetKey =
            parsed.activeWeekKey && parsed.weeks[parsed.activeWeekKey]
              ? parsed.activeWeekKey
              : importedEntries[0].weekKey;
          const targetRec = parsed.weeks[targetKey];
          setActiveWeekKey(targetKey);
          setActiveWeek({
            weekKey: targetKey,
            baseWeeklyTarget: targetRec.baseWeeklyTarget,
            overtimeTarget: targetRec.overtimeTarget,
            days: cloneDays(targetRec.days),
          });
          isDirtyRef.current = false;

          showToast(
            'success',
            `${importedEntries.length} ${importedEntries.length === 1 ? 'Woche' : 'Wochen'} aus Backup importiert.`
          );
        } else {
          // v1 single-week import into currently active week
          const nextState: ActiveWeekState = {
            weekKey: activeWeekRef.current.weekKey,
            baseWeeklyTarget: parsed.config.baseWeeklyTarget,
            overtimeTarget: parsed.config.overtimeTarget,
            days: cloneDays(parsed.days),
          };
          setActiveWeek(nextState);
          await persistWeekNow(nextState);
          showToast('success', `Einzelwochen-Backup in ${weekMeta.kwLabel} geladen: ${file.name}`);
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Fehler beim Einlesen der JSON-Datei.';
        showToast('error', msg);
      }
    },
    [persistWeekNow, showToast, weekMeta.kwLabel]
  );

  const handleReportDownloaded = useCallback(
    (filename: string) => {
      showToast('success', `Wochenbericht gespeichert: ${filename}`);
    },
    [showToast]
  );

  // -------------------------------------------------------------------------
  // Mobile Horizontal Swipe Gesture (Dashboard <-> Wochenplan)
  // -------------------------------------------------------------------------
  const [swipeOffsetX, setSwipeOffsetX] = useState(0);
  const swipeTouchRef = useRef<{
    startX: number;
    startY: number;
    axis: 'none' | 'x' | 'y';
    lastDx: number;
  } | null>(null);

  const handleTouchStart = useCallback(
    (e: React.TouchEvent<HTMLDivElement>) => {
      if (
        isExportModalOpen ||
        isResetModalOpen ||
        isGitHubUploadModalOpen ||
        isAccountModalOpen ||
        Boolean(pendingClockIn) ||
        e.touches.length !== 1
      ) {
        return;
      }
      const target = e.target as HTMLElement | null;
      if (target && target.closest('input, textarea, select, pre, button')) return;
      const touch = e.touches[0];
      swipeTouchRef.current = {
        startX: touch.clientX,
        startY: touch.clientY,
        axis: 'none',
        lastDx: 0,
      };
    },
    [
      isExportModalOpen,
      isResetModalOpen,
      isGitHubUploadModalOpen,
      isAccountModalOpen,
      pendingClockIn,
    ]
  );

  const handleTouchMove = useCallback(
    (e: React.TouchEvent<HTMLDivElement>) => {
      const st = swipeTouchRef.current;
      if (!st || e.touches.length !== 1) return;
      const touch = e.touches[0];
      const dx = touch.clientX - st.startX;
      const dy = touch.clientY - st.startY;

      if (st.axis === 'none') {
        if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
        st.axis = Math.abs(dx) > Math.abs(dy) * 1.35 ? 'x' : 'y';
      }
      if (st.axis !== 'x') return;

      st.lastDx = dx;
      const isValidDirection =
        (activeTab === 'dashboard' && dx < 0) || (activeTab === 'weekplan' && dx > 0);
      if (isValidDirection) {
        setSwipeOffsetX(Math.max(-72, Math.min(72, dx * 0.42)));
      } else {
        setSwipeOffsetX(Math.max(-16, Math.min(16, dx * 0.12)));
      }
    },
    [activeTab]
  );

  const handleTouchEnd = useCallback(() => {
    const st = swipeTouchRef.current;
    swipeTouchRef.current = null;
    setSwipeOffsetX(0);

    if (!st || st.axis !== 'x') return;
    const SWIPE_THRESHOLD = 55;
    if (activeTab === 'dashboard' && st.lastDx <= -SWIPE_THRESHOLD) {
      setActiveTab('weekplan');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (activeTab === 'weekplan' && st.lastDx >= SWIPE_THRESHOLD) {
      setActiveTab('dashboard');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [activeTab]);

  // -------------------------------------------------------------------------
  // Auth Gate Views
  // -------------------------------------------------------------------------
  if (authMode === 'loading') {
    return (
      <div className="min-h-screen bg-[#070913] text-slate-100 flex items-center justify-center p-4">
        <div className="flex flex-col items-center gap-3 text-center">
          <Loader2 className="w-8 h-8 text-cyan-400 animate-spin" />
          <div className="font-['Orbitron'] text-sm tracking-widest text-slate-300 uppercase">
            CHRONO // GRID wird geladen…
          </div>
        </div>
      </div>
    );
  }

  if (authMode === 'signed-out') {
    return (
      <>
        <AuthScreen
          onContinueAsGuest={handleContinueAsGuest}
          onOpenGitHubUpload={
            showGitHubUploadButton ? () => setIsGitHubUploadModalOpen(true) : undefined
          }
        />
        {showGitHubUploadButton && (
          <GitHubUploadModal
            isOpen={isGitHubUploadModalOpen}
            onClose={() => setIsGitHubUploadModalOpen(false)}
            onDownloaded={() =>
              showToast('success', 'Fertige index.html für GitHub Pages wurde heruntergeladen.')
            }
          />
        )}
      </>
    );
  }

  const todayIdx = getTodayDayIndex(new Date());

  return (
    <div
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
      className="relative min-h-screen bg-[#070913] text-slate-100 pt-[max(1.25rem,env(safe-area-inset-top))] sm:pt-8 pb-28 px-3 sm:px-6 overflow-x-hidden selection:bg-cyan-500/30 selection:text-cyan-200"
    >
      {/* Sci-Fi Ambient Glow Orbs */}
      <div className="fixed top-[-100px] left-[-100px] w-[500px] h-[500px] rounded-full bg-cyan-500/15 blur-[130px] pointer-events-none -z-10" />
      <div className="fixed bottom-[-120px] right-[-100px] w-[600px] h-[600px] rounded-full bg-purple-600/15 blur-[150px] pointer-events-none -z-10" />
      <div className="fixed top-1/2 left-1/3 w-[400px] h-[400px] rounded-full bg-rose-500/10 blur-[160px] pointer-events-none -z-10" />

      {/* Cyber Grid Overlay Effect */}
      <div
        className="fixed inset-0 pointer-events-none -z-10 opacity-[0.03]"
        style={{
          backgroundImage: `linear-gradient(#00f2fe 1px, transparent 1px), linear-gradient(90deg, #00f2fe 1px, transparent 1px)`,
          backgroundSize: '40px 40px',
        }}
      />

      <div className="max-w-5xl mx-auto">
        {/* Header with Account & Actions */}
        <Header
          timeFormat={defaultConfig.timeDisplayFormat}
          hasCustomResetTemplate={Boolean(resetTemplate)}
          userDisplayName={profileDisplayName || firebaseUser?.displayName || null}
          userEmail={firebaseUser?.email || null}
          isGuestMode={authMode === 'guest'}
          onSignOut={handleSignOut}
          onOpenSignIn={handleOpenSignIn}
          onOpenAccountModal={() => setIsAccountModalOpen(true)}
          onToggleTimeFormat={handleToggleTimeFormat}
          onOpenExportModal={() => setIsExportModalOpen(true)}
          onExportJson={handleExportJson}
          onImportJsonClick={handleImportJsonClick}
          onDownloadHtml={handleDownloadHtml}
          onOpenGitHubUpload={
            showGitHubUploadButton ? () => setIsGitHubUploadModalOpen(true) : undefined
          }
          onSaveAsResetTemplate={handleSaveAsResetTemplate}
          onOpenResetModal={() => setIsResetModalOpen(true)}
        />

        {/* Optional 1-Click Local Data Migration Banner on First Sign-In */}
        {showLocalMigrationBanner && (
          <div className="mb-4 sm:mb-5 glass-panel rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border border-cyan-400/40">
            <div className="flex items-start gap-3">
              <CloudUpload className="w-5 h-5 text-cyan-300 shrink-0 mt-0.5" />
              <div className="text-sm font-['Rajdhani'] text-slate-200 leading-snug">
                <strong className="text-white block">Lokale Zeiten in diesem Browser gefunden</strong>
                <span>
                  Möchten Sie Ihre bisherigen lokalen Eingaben direkt in Ihr neues Cloud-Konto
                  übernehmen?
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleDismissMigrationBanner}
                disabled={isMigratingLocal}
                className="px-3 py-2 min-h-[40px] rounded-xl text-xs font-['Orbitron'] text-slate-300 hover:text-white bg-white/[0.04] hover:bg-white/[0.08] cursor-pointer whitespace-nowrap"
              >
                Später
              </button>
              <button
                type="button"
                onClick={handleMigrateLocalDataToCloud}
                disabled={isMigratingLocal}
                className="px-4 py-2 min-h-[40px] rounded-xl text-xs font-['Orbitron'] font-bold bg-cyan-400 hover:bg-cyan-300 text-slate-950 cursor-pointer whitespace-nowrap disabled:opacity-60"
              >
                {isMigratingLocal ? 'Übernimmt…' : 'Jetzt übernehmen'}
              </button>
            </div>
          </div>
        )}

        {/* Week Navigation & Date Picker Jump Bar */}
        <WeekNavigator
          activeWeekKey={activeWeekKey}
          currentWeekKey={currentWeekKey}
          isCurrentWeek={isCurrentWeek}
          isActiveWeekSaved={isActiveWeekSaved}
          savedWeeks={savedWeeks}
          timeFormat={defaultConfig.timeDisplayFormat}
          syncStatus={syncStatus}
          syncErrorDetail={syncErrorDetail}
          isCloudMode={authMode === 'signed-in'}
          onPrevWeek={handlePrevWeek}
          onNextWeek={handleNextWeek}
          onJumpToWeek={(key) => void switchToWeek(key)}
          onJumpToToday={handleJumpToToday}
          onRetrySave={handleRetrySave}
        />

        {/* Hidden JSON file picker */}
        <input
          ref={jsonFileInputRef}
          type="file"
          accept=".json,application/json"
          onChange={handleImportJsonChange}
          className="hidden"
          aria-hidden="true"
        />

        {isCloudInitialLoading ? (
          <div className="glass-panel rounded-2xl p-8 flex flex-col items-center justify-center gap-3 min-h-[260px]">
            <Loader2 className="w-7 h-7 text-cyan-400 animate-spin" />
            <p className="text-sm font-['Rajdhani'] font-semibold text-slate-300">
              Ihre gespeicherten Wochenzeiten werden aus der Cloud geladen…
            </p>
          </div>
        ) : (
          <div
            style={{
              transform: swipeOffsetX !== 0 ? `translateX(${swipeOffsetX}px)` : undefined,
              transition: swipeOffsetX === 0 ? 'transform 180ms ease-out' : 'none',
            }}
          >
            {activeTab === 'dashboard' ? (
              <main>
                <DashboardView
                  activeWeekKey={activeWeekKey}
                  isCurrentWeek={isCurrentWeek}
                  weekDates={weekDates}
                  days={activeDaysWithSuggestions}
                  baseWeeklyTarget={activeWeek.baseWeeklyTarget}
                  overtimeTarget={activeWeek.overtimeTarget}
                  timeFormat={defaultConfig.timeDisplayFormat}
                  summary={summary}
                  punchState={punchState}
                  onClockIn={handleClockIn}
                  onClockOut={handleClockOut}
                  onOpenWeekPlan={handleOpenWeekPlan}
                  onJumpToCurrentWeek={handleJumpToToday}
                />
              </main>
            ) : (
              <>
                <ConfigStatsPanel
                  baseWeeklyTarget={activeWeek.baseWeeklyTarget}
                  overtimeTarget={activeWeek.overtimeTarget}
                  timeFormat={defaultConfig.timeDisplayFormat}
                  summary={summary}
                  onChangeBaseTarget={handleBaseTargetChange}
                  onChangeOvertimeTarget={handleOvertimeTargetChange}
                />

                <main>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-4 px-1">
                    <h2 className="font-['Orbitron'] text-xs sm:text-sm font-semibold tracking-widest text-slate-400 uppercase">
                      Wochenplan · {weekMeta.kwLabel} ({weekMeta.rangeLabel})
                    </h2>
                    <span className="text-xs font-['Rajdhani'] text-cyan-400/75 tracking-wider tabular-nums">
                      {activeDaysWithSuggestions.filter((d) => !d.vacation && d.isManualEnd).length} fixiert ·{' '}
                      {activeDaysWithSuggestions.filter((d) => !d.vacation && !d.isManualEnd).length} auto-berechnet
                    </span>
                  </div>

                  <div className="flex flex-col gap-1">
                    {activeDaysWithSuggestions.map((day, index) => (
                      <DayCard
                        key={`${activeWeekKey}-${day.id}`}
                        day={day}
                        index={index}
                        dateLabel={weekDates[index] ? formatShortDayDate(weekDates[index]) : undefined}
                        isToday={isCurrentWeek && index === todayIdx}
                        timeFormat={defaultConfig.timeDisplayFormat}
                        baseWeeklyTarget={activeWeek.baseWeeklyTarget}
                        onUpdateStartTime={handleUpdateStartTime}
                        onUpdateEndTime={handleUpdateEndTime}
                        onUpdateWorkWindow={handleUpdateWorkWindow}
                        onResetToAuto={handleResetToAuto}
                        onToggleVacation={handleToggleVacation}
                        onAddBreak={handleAddBreak}
                        onDeleteBreak={handleDeleteBreak}
                        onUpdateBreak={handleUpdateBreak}
                      />
                    ))}
                  </div>
                </main>
              </>
            )}
          </div>
        )}

        {/* Footer Note */}
        <footer className="mt-10 pt-6 border-t border-white/[0.06] text-center text-xs text-slate-500 font-['Rajdhani']">
          <p>
            CHRONO // GRID ·{' '}
            {authMode === 'signed-in'
              ? 'Änderungen werden automatisch in Ihrem persönlichen Cloud-Konto synchronisiert.'
              : 'Gastmodus: Änderungen werden nur lokal in diesem Browser gespeichert.'}
          </p>
        </footer>
      </div>

      {/* Export Report Modal */}
      <ExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        weekKey={activeWeekKey}
        days={activeDaysWithSuggestions}
        baseWeeklyTarget={activeWeek.baseWeeklyTarget}
        overtimeTarget={activeWeek.overtimeTarget}
        timeFormat={defaultConfig.timeDisplayFormat}
        summary={summary}
        onReportDownloaded={handleReportDownloaded}
      />

      {/* Reset Confirmation Modal */}
      <ResetConfirmModal
        isOpen={isResetModalOpen}
        weekLabel={weekMeta.kwLabel}
        hasCustomTemplate={Boolean(resetTemplate)}
        savedAt={resetTemplate?.savedAt}
        onClose={() => setIsResetModalOpen(false)}
        onConfirmReset={handleConfirmResetWeek}
        onConfirmFactoryReset={handleConfirmFactoryReset}
        onSaveCurrentAsReset={handleSaveAsResetTemplate}
        onClearResetTemplate={handleClearResetTemplate}
      />

      {/* Clock-In Existing Start Time Confirmation Modal */}
      <ClockInConfirmModal
        isOpen={Boolean(pendingClockIn)}
        dayName={pendingClockIn?.dayName || ''}
        existingStart={pendingClockIn?.existingStart || ''}
        newTime={pendingClockIn?.newTime || ''}
        onOverwrite={handleConfirmClockInOverwrite}
        onKeepExisting={handleConfirmClockInKeep}
        onCancel={() => setPendingClockIn(null)}
      />

      {/* Ready-to-Upload Single-File GitHub Pages Modal */}
      {showGitHubUploadButton && (
        <GitHubUploadModal
          isOpen={isGitHubUploadModalOpen}
          onClose={() => setIsGitHubUploadModalOpen(false)}
          onDownloaded={() =>
            showToast('success', 'Fertige index.html für GitHub Pages wurde heruntergeladen.')
          }
        />
      )}

      {/* Account & Password Linking Modal (Google + iPhone Email/Password) */}
      {authMode === 'signed-in' && (
        <AccountPasswordModal
          isOpen={isAccountModalOpen}
          user={firebaseUser}
          profileDisplayName={profileDisplayName}
          onClose={() => setIsAccountModalOpen(false)}
          onPasswordLinked={(updatedUser) => {
            setFirebaseUser(updatedUser);
            setAuthProviderVersion((v) => v + 1);
            showToast(
              'success',
              'Passwort verknüpft! Sie können sich jetzt auch am iPhone per E-Mail & Passwort anmelden.'
            );
          }}
          onPasswordChanged={() => {
            showToast('success', 'Ihr Passwort wurde aktualisiert.');
          }}
        />
      )}

      {/* Always-Visible Bottom Taskbar Navigation */}
      <nav
        aria-label="Hauptnavigation"
        className="fixed bottom-0 inset-x-0 z-40 bg-[#070b18]/88 backdrop-blur-xl border-t border-cyan-500/25 shadow-[0_-10px_34px_rgba(0,0,0,0.65)]"
      >
        <div
          aria-hidden="true"
          className="absolute top-0 inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-cyan-400/55 to-transparent pointer-events-none"
        />
        <div className="max-w-lg mx-auto grid grid-cols-2 gap-2 px-3 pt-2 pb-[max(0.6rem,env(safe-area-inset-bottom))]">
          <button
            type="button"
            onClick={() => {
              setActiveTab('dashboard');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            aria-current={activeTab === 'dashboard' ? 'page' : undefined}
            className={`relative flex flex-col items-center justify-center gap-1 py-2 px-3 rounded-xl transition-all cursor-pointer min-h-[52px] ${
              activeTab === 'dashboard'
                ? 'bg-cyan-400/14 text-cyan-200 border border-cyan-400/40 shadow-[0_0_18px_rgba(34,211,238,0.18)]'
                : 'text-slate-400 hover:text-slate-100 hover:bg-white/[0.04] border border-transparent'
            }`}
          >
            {activeTab === 'dashboard' && (
              <span
                aria-hidden="true"
                className="absolute top-0 left-1/2 -translate-x-1/2 w-10 h-[2px] rounded-full bg-cyan-400 shadow-[0_0_8px_#22d3ee]"
              />
            )}
            <LayoutDashboard
              className={`w-5 h-5 ${activeTab === 'dashboard' ? 'text-cyan-300' : 'text-slate-400'}`}
            />
            <span className="font-['Orbitron'] text-[11px] font-bold tracking-wider whitespace-nowrap">
              Dashboard
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('weekplan');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            aria-current={activeTab === 'weekplan' ? 'page' : undefined}
            className={`relative flex flex-col items-center justify-center gap-1 py-2 px-3 rounded-xl transition-all cursor-pointer min-h-[52px] ${
              activeTab === 'weekplan'
                ? 'bg-cyan-400/14 text-cyan-200 border border-cyan-400/40 shadow-[0_0_18px_rgba(34,211,238,0.18)]'
                : 'text-slate-400 hover:text-slate-100 hover:bg-white/[0.04] border border-transparent'
            }`}
          >
            {activeTab === 'weekplan' && (
              <span
                aria-hidden="true"
                className="absolute top-0 left-1/2 -translate-x-1/2 w-10 h-[2px] rounded-full bg-cyan-400 shadow-[0_0_8px_#22d3ee]"
              />
            )}
            <CalendarRange
              className={`w-5 h-5 ${activeTab === 'weekplan' ? 'text-cyan-300' : 'text-slate-400'}`}
            />
            <span className="font-['Orbitron'] text-[11px] font-bold tracking-wider whitespace-nowrap">
              Wochenplan
            </span>
          </button>
        </div>
      </nav>

      {/* Non-blocking Status Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-24 inset-x-3 sm:inset-x-auto sm:right-5 z-50 sm:max-w-md flex items-center gap-3 px-4 py-3 rounded-xl border backdrop-blur-xl shadow-2xl transition-all ${
            toast.type === 'success'
              ? 'bg-[#091822]/95 border-emerald-400/50 text-emerald-100 shadow-[0_0_24px_rgba(16,185,129,0.22)]'
              : 'bg-[#220a14]/95 border-rose-500/55 text-rose-100 shadow-[0_0_24px_rgba(244,63,94,0.25)]'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          )}
          <span className="text-sm font-['Rajdhani'] font-semibold tracking-wide break-words">
            {toast.message}
          </span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="text-slate-400 hover:text-white p-0.5 cursor-pointer shrink-0"
            aria-label="Hinweis schließen"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
