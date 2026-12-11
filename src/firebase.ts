import { initializeApp } from 'firebase/app';
import {
  browserLocalPersistence,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  getAuth,
  GoogleAuthProvider,
  linkWithCredential,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updatePassword,
  updateProfile,
  User,
} from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

let pendingRegistrationDisplayName: string | null = null;

export function getPendingRegistrationDisplayName(): string | null {
  return pendingRegistrationDisplayName;
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

testConnection();

async function applyAuthPersistence(rememberDevice: boolean): Promise<void> {
  await setPersistence(
    auth,
    rememberDevice ? browserLocalPersistence : browserSessionPersistence
  );
}

export async function signInWithGoogle(rememberDevice: boolean): Promise<User> {
  await applyAuthPersistence(rememberDevice);
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signInWithEmail(
  email: string,
  password: string,
  rememberDevice: boolean
): Promise<User> {
  await applyAuthPersistence(rememberDevice);
  const result = await signInWithEmailAndPassword(auth, email.trim(), password);
  return result.user;
}

export async function registerWithEmail(
  email: string,
  password: string,
  displayName: string,
  rememberDevice: boolean
): Promise<User> {
  const cleanName = displayName.trim().slice(0, 100);
  pendingRegistrationDisplayName = cleanName || null;
  try {
    await applyAuthPersistence(rememberDevice);
    const result = await createUserWithEmailAndPassword(auth, email.trim(), password);
    if (cleanName) {
      try {
        await updateProfile(result.user, { displayName: cleanName });
        await result.user.reload();
      } catch (profileErr) {
        console.warn('Could not update auth displayName:', profileErr);
      }
    }
    return auth.currentUser || result.user;
  } finally {
    window.setTimeout(() => {
      pendingRegistrationDisplayName = null;
    }, 3000);
  }
}

export async function requestPasswordReset(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim());
}

export async function linkPasswordToCurrentUser(newPassword: string): Promise<User> {
  const user = auth.currentUser;
  if (!user || !user.email) {
    throw new Error('Kein angemeldetes Konto mit E-Mail-Adresse gefunden.');
  }
  const credential = EmailAuthProvider.credential(user.email, newPassword);
  const result = await linkWithCredential(user, credential);
  await result.user.reload();
  return auth.currentUser || result.user;
}

export async function changeCurrentUserPassword(newPassword: string): Promise<void> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Kein angemeldetes Konto gefunden.');
  }
  await updatePassword(user, newPassword);
}

export async function reauthenticateWithGoogle(): Promise<User> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Kein angemeldetes Konto gefunden.');
  }
  const result = await reauthenticateWithPopup(user, googleProvider);
  return result.user;
}

export async function reauthenticateWithPassword(currentPassword: string): Promise<User> {
  const user = auth.currentUser;
  if (!user || !user.email) {
    throw new Error('Kein angemeldetes Konto mit E-Mail-Adresse gefunden.');
  }
  const credential = EmailAuthProvider.credential(user.email, currentPassword);
  const result = await reauthenticateWithCredential(user, credential);
  return result.user;
}

export function getUserProviderInfo(user: User | null): {
  hasGoogle: boolean;
  hasPassword: boolean;
} {
  if (!user) {
    return { hasGoogle: false, hasPassword: false };
  }
  const providers = user.providerData || [];
  return {
    hasGoogle: providers.some((p) => p.providerId === 'google.com'),
    hasPassword: providers.some((p) => p.providerId === 'password'),
  };
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

export const FIREBASE_PROJECT_ID = firebaseConfig.projectId;
export const FIREBASE_AUTH_SETTINGS_URL = `https://console.firebase.google.com/project/${firebaseConfig.projectId}/authentication/settings`;
export const FIREBASE_AUTH_PROVIDERS_URL = `https://console.firebase.google.com/project/${firebaseConfig.projectId}/authentication/providers`;

function extractAuthErrorCode(error: unknown): string {
  return typeof error === 'object' && error !== null && 'code' in error
    ? String((error as { code?: unknown }).code)
    : '';
}

export function isUnauthorizedDomainError(error: unknown): boolean {
  return extractAuthErrorCode(error) === 'auth/unauthorized-domain';
}

export function isOperationNotAllowedError(error: unknown): boolean {
  return extractAuthErrorCode(error) === 'auth/operation-not-allowed';
}

export function isRequiresRecentLoginError(error: unknown): boolean {
  return extractAuthErrorCode(error) === 'auth/requires-recent-login';
}

export function formatAuthErrorDe(error: unknown): string {
  const code = extractAuthErrorCode(error);

  switch (code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Anmeldung wurde abgebrochen.';
    case 'auth/popup-blocked':
      return 'Das Anmeldefenster wurde vom Browser blockiert. Bitte Pop-ups für diese Seite erlauben.';
    case 'auth/unauthorized-domain':
      return 'Diese GitHub-Pages-Domain muss einmalig in Firebase freigegeben werden.';
    case 'auth/operation-not-allowed':
      return 'Die Anmeldung per E-Mail & Passwort ist in Firebase noch nicht eingeschaltet.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'E-Mail-Adresse oder Passwort stimmt nicht. Falls Sie bisher nur Google genutzt haben, legen Sie erst im Profil ein Passwort fest.';
    case 'auth/email-already-in-use':
      return 'Diese E-Mail-Adresse hat bereits ein Konto. Bitte wechseln Sie auf „Anmelden“ oder nutzen Sie Google.';
    case 'auth/weak-password':
      return 'Das Passwort ist zu kurz. Bitte verwenden Sie mindestens 6 Zeichen.';
    case 'auth/invalid-email':
      return 'Bitte geben Sie eine gültige E-Mail-Adresse ein.';
    case 'auth/too-many-requests':
      return 'Zu viele Versuche in kurzer Zeit. Bitte warten Sie kurz und versuchen Sie es erneut.';
    case 'auth/requires-recent-login':
      return 'Aus Sicherheitsgründen müssen Sie Ihre Anmeldung kurz bestätigen, bevor das Passwort geändert wird.';
    case 'auth/provider-already-linked':
      return 'Für dieses Konto ist bereits ein Passwort eingerichtet.';
    case 'auth/credential-already-in-use':
      return 'Diese E-Mail/Passwort-Anmeldung gehört bereits zu einem anderen Konto.';
    case 'auth/network-request-failed':
      return 'Netzwerkfehler bei der Anmeldung. Bitte Internetverbindung prüfen.';
    default:
      return error instanceof Error
        ? `Anmeldung fehlgeschlagen: ${error.message}`
        : 'Anmeldung fehlgeschlagen. Bitte erneut versuchen.';
  }
}
