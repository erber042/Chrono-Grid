import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  Unsubscribe,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  db,
  getPendingRegistrationDisplayName,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import {
  DayData,
  PunchState,
  ResetTemplate,
  TrackerConfig,
  UserSettingsData,
  WeekKey,
  WeekRecord,
} from '../types';
import {
  DEFAULT_CONFIG,
  isValidCanonicalTime,
  isValidWeekKey,
  sanitizeConfigForStorage,
  sanitizeDaysForStorage,
} from './timeCalculations';

const VALID_DAY_IDS = new Set(['mo', 'di', 'mi', 'do', 'fr', 'sa', 'so']);
const DATE_KEY_REGEX = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;

export function sanitizePunchState(raw: unknown): PunchState | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const dateKey = typeof r.dateKey === 'string' && DATE_KEY_REGEX.test(r.dateKey) ? r.dateKey : null;
  const dayId = typeof r.dayId === 'string' && VALID_DAY_IDS.has(r.dayId) ? r.dayId : null;
  if (!dateKey || !dayId) return null;

  const checkedInAt = isValidCanonicalTime(r.checkedInAt) ? r.checkedInAt : null;
  const checkedOutAt = isValidCanonicalTime(r.checkedOutAt) ? r.checkedOutAt : null;
  return { dateKey, dayId, checkedInAt, checkedOutAt };
}

export function sanitizeResetTemplate(raw: unknown): ResetTemplate | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (!r.config || typeof r.config !== 'object' || !Array.isArray(r.days)) return null;

  const rawSavedAt = typeof r.savedAt === 'string' ? r.savedAt.trim() : '';
  const savedAt =
    rawSavedAt.length >= 10 && rawSavedAt.length <= 40
      ? rawSavedAt
      : new Date().toISOString();

  return {
    savedAt,
    config: sanitizeConfigForStorage(r.config as Partial<TrackerConfig>),
    days: sanitizeDaysForStorage(r.days),
  };
}

function timestampToIso(val: unknown): string | undefined {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string') return val;
  return undefined;
}

export async function ensureUserProfile(
  user: User,
  fallbackConfig: TrackerConfig = DEFAULT_CONFIG
): Promise<UserSettingsData> {
  const path = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);

  try {
    const snap = await getDoc(userRef);
    const cleanDisplayName = (user.displayName || getPendingRegistrationDisplayName() || '')
      .trim()
      .slice(0, 100);
    const cleanEmail = (user.email || '').trim().slice(0, 254);

    if (!snap.exists()) {
      const initialConfig = sanitizeConfigForStorage(fallbackConfig);
      const createPayload = {
        ownerId: user.uid,
        displayName: cleanDisplayName,
        email: cleanEmail,
        defaultConfig: initialConfig,
        punchState: null,
        resetTemplate: null,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(userRef, createPayload);
      return {
        ownerId: user.uid,
        displayName: cleanDisplayName,
        email: cleanEmail,
        defaultConfig: initialConfig,
        punchState: null,
        resetTemplate: null,
      };
    }

    const data = snap.data();
    return {
      ownerId: user.uid,
      displayName: typeof data.displayName === 'string' ? data.displayName : cleanDisplayName,
      email: typeof data.email === 'string' ? data.email : cleanEmail,
      defaultConfig: sanitizeConfigForStorage(data.defaultConfig),
      punchState: sanitizePunchState(data.punchState),
      resetTemplate: sanitizeResetTemplate(data.resetTemplate),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserDefaultConfig(
  uid: string,
  defaultConfig: TrackerConfig,
  displayName?: string,
  email?: string
): Promise<void> {
  const path = `users/${uid}`;
  const userRef = doc(db, 'users', uid);
  const cleanConfig = sanitizeConfigForStorage(defaultConfig);

  const payload: Record<string, unknown> = {
    defaultConfig: cleanConfig,
    updatedAt: serverTimestamp(),
  };
  if (typeof displayName === 'string') {
    payload.displayName = displayName.trim().slice(0, 100);
  }
  if (typeof email === 'string') {
    payload.email = email.trim().slice(0, 254);
  }

  try {
    await updateDoc(userRef, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateUserPunchState(
  uid: string,
  punchState: PunchState | null
): Promise<void> {
  const path = `users/${uid}`;
  const userRef = doc(db, 'users', uid);
  try {
    await updateDoc(userRef, {
      punchState: sanitizePunchState(punchState),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateUserResetTemplate(
  uid: string,
  resetTemplate: ResetTemplate | null
): Promise<void> {
  const path = `users/${uid}`;
  const userRef = doc(db, 'users', uid);
  try {
    await updateDoc(userRef, {
      resetTemplate: sanitizeResetTemplate(resetTemplate),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveWeekRecord(
  uid: string,
  weekKey: WeekKey,
  data: {
    baseWeeklyTarget: number;
    overtimeTarget: number;
    days: DayData[];
  },
  knownExistsInCloud: boolean
): Promise<void> {
  if (!isValidWeekKey(weekKey)) {
    throw new Error(`Ungültige Kalenderwoche: ${weekKey}`);
  }

  const path = `users/${uid}/weeks/${weekKey}`;
  const weekRef = doc(db, 'users', uid, 'weeks', weekKey);
  const cleanConfig = sanitizeConfigForStorage({
    baseWeeklyTarget: data.baseWeeklyTarget,
    overtimeTarget: data.overtimeTarget,
    timeDisplayFormat: 'decimal',
  });
  const cleanDays = sanitizeDaysForStorage(data.days);

  try {
    let exists = knownExistsInCloud;
    if (!exists) {
      const existingSnap = await getDoc(weekRef);
      exists = existingSnap.exists();
    }

    if (exists) {
      try {
        await updateDoc(weekRef, {
          baseWeeklyTarget: cleanConfig.baseWeeklyTarget,
          overtimeTarget: cleanConfig.overtimeTarget,
          days: cleanDays,
          updatedAt: serverTimestamp(),
        });
        return;
      } catch (err) {
        const code =
          typeof err === 'object' && err !== null && 'code' in err
            ? String((err as { code?: unknown }).code)
            : '';
        if (code !== 'not-found') {
          throw err;
        }
      }
    }

    await setDoc(weekRef, {
      ownerId: uid,
      weekKey,
      baseWeeklyTarget: cleanConfig.baseWeeklyTarget,
      overtimeTarget: cleanConfig.overtimeTarget,
      days: cleanDays,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteWeekRecord(uid: string, weekKey: WeekKey): Promise<void> {
  if (!isValidWeekKey(weekKey)) return;
  const path = `users/${uid}/weeks/${weekKey}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'weeks', weekKey));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeToUserSettings(
  uid: string,
  onData: (settings: UserSettingsData | null) => void,
  onError: (err: unknown) => void
): Unsubscribe {
  const path = `users/${uid}`;
  const userRef = doc(db, 'users', uid);

  return onSnapshot(
    userRef,
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      const data = snap.data();
      onData({
        ownerId: uid,
        displayName: typeof data.displayName === 'string' ? data.displayName : '',
        email: typeof data.email === 'string' ? data.email : '',
        defaultConfig: sanitizeConfigForStorage(data.defaultConfig),
        punchState: sanitizePunchState(data.punchState),
        resetTemplate: sanitizeResetTemplate(data.resetTemplate),
      });
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        onError(wrapped);
      }
    }
  );
}

export function subscribeToUserWeeks(
  uid: string,
  onData: (weeksMap: Record<WeekKey, WeekRecord>) => void,
  onError: (err: unknown) => void
): Unsubscribe {
  const path = `users/${uid}/weeks`;
  const weeksQuery = query(
    collection(db, 'users', uid, 'weeks'),
    where('ownerId', '==', uid)
  );

  return onSnapshot(
    weeksQuery,
    (snapshot) => {
      const nextMap: Record<WeekKey, WeekRecord> = {};
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        const key = isValidWeekKey(data.weekKey)
          ? data.weekKey
          : isValidWeekKey(docSnap.id)
            ? docSnap.id
            : null;
        if (!key) return;
        const cleanCfg = sanitizeConfigForStorage({
          baseWeeklyTarget: data.baseWeeklyTarget,
          overtimeTarget: data.overtimeTarget,
          timeDisplayFormat: 'decimal',
        });
        nextMap[key] = {
          weekKey: key,
          baseWeeklyTarget: cleanCfg.baseWeeklyTarget,
          overtimeTarget: cleanCfg.overtimeTarget,
          days: sanitizeDaysForStorage(data.days),
          updatedAt: timestampToIso(data.updatedAt),
        };
      });
      onData(nextMap);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped);
      }
    }
  );
}
