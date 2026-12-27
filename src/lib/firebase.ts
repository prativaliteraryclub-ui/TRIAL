import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithPhoneNumber,
  RecaptchaVerifier,
  GoogleAuthProvider,
  signOut,
  sendEmailVerification,
  deleteUser,
  type ConfirmationResult,
  type User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import type {
  DataDumpItem,
  PlanTier,
  SharedSpreadsheet,
  UserProfile,
  UsernameEntry,
  WorkbookProject,
} from '../types/sheetcraft';

// Firebase Authentication ONLY — Firestore and Storage are intentionally disabled.
const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
export const auth = getAuth(app);

export class EmailNotVerifiedError extends Error {
  email: string;
  constructor(email: string) {
    super(`We have sent you a verification email to ${email}. Please verify it and log in.`);
    this.name = 'EmailNotVerifiedError';
    this.email = email;
  }
}

export async function signUpEmailUser(
  email: string,
  password: string,
  _displayName?: string
): Promise<{ email: string }> {
  const cleanEmail = email.trim();
  const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
  await sendEmailVerification(cred.user);
  const userEmail = cred.user.email || cleanEmail;
  // Do not keep newly registered users signed in until they verify their email.
  await signOut(auth);
  return { email: userEmail };
}

export async function signInEmailUser(email: string, password: string): Promise<User> {
  const cleanEmail = email.trim();
  const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
  await cred.user.reload().catch(() => {});
  if (!cred.user.emailVerified) {
    const userEmail = cred.user.email || cleanEmail;
    await sendEmailVerification(cred.user).catch(() => {});
    await signOut(auth);
    throw new EmailNotVerifiedError(userEmail);
  }
  return cred.user;
}

export async function signInWithGoogleUser(): Promise<User> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(auth, provider);
  return cred.user;
}

let activeRecaptcha: RecaptchaVerifier | null = null;
let activeRecaptchaContainerId: string | null = null;

export function clearPhoneRecaptcha(): void {
  if (activeRecaptcha) {
    try {
      activeRecaptcha.clear();
    } catch {
      // ignore teardown errors
    }
    activeRecaptcha = null;
  }
  if (activeRecaptchaContainerId && typeof document !== 'undefined') {
    const el = document.getElementById(activeRecaptchaContainerId);
    if (el) el.innerHTML = '';
    activeRecaptchaContainerId = null;
  }
}

export async function sendPhoneOtp(e164Phone: string, containerId: string): Promise<ConfirmationResult> {
  clearPhoneRecaptcha();
  const container = document.getElementById(containerId);
  if (!container) {
    throw new Error('Verification container is not ready. Please try again.');
  }
  activeRecaptchaContainerId = containerId;
  const verifier = new RecaptchaVerifier(auth, containerId, {
    size: 'invisible',
  });
  activeRecaptcha = verifier;
  try {
    await verifier.render();
    return await signInWithPhoneNumber(auth, e164Phone, verifier);
  } catch (err) {
    clearPhoneRecaptcha();
    throw err;
  }
}

export async function confirmPhoneOtp(confirmation: ConfirmationResult, rawCode: string): Promise<User> {
  const code = rawCode.replace(/\D/g, '').slice(0, 6);
  if (code.length < 6) {
    throw new Error('Please enter the 6-digit verification code.');
  }
  const cred = await confirmation.confirm(code);
  clearPhoneRecaptcha();
  return cred.user;
}

export async function resendVerificationEmail(): Promise<void> {
  if (!auth.currentUser) throw new Error('No signed-in user.');
  await sendEmailVerification(auth.currentUser);
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

export async function deleteAuthUserOnly(): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('You must be signed in to delete your account.');
  await deleteUser(user);
}

// Pure handle helpers (no database calls)
export function normalizeHandle(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/^@+/, '')
    .replace(/[^a-z0-9_]/g, '')
    .slice(0, 28);
}

export function generateCandidateHandle(displayName: string): string {
  const base =
    displayName
      .toLowerCase()
      .split(/\s+/)[0]
      ?.replace(/[^a-z0-9]/g, '')
      .slice(0, 14) || 'sheet';
  const suffix = Math.floor(100 + Math.random() * 899);
  return `${base}${suffix}`;
}

// Auth-only no-op stubs for secondary pages (Firestore/Storage disabled by request)
export async function testConnection(): Promise<void> {}

export async function isHandleAvailable(handle: string, _currentUid?: string): Promise<boolean> {
  return normalizeHandle(handle).length >= 3;
}

export async function findAvailableHandle(displayName: string, _currentUid?: string): Promise<string> {
  return generateCandidateHandle(displayName);
}

export async function claimUsername(
  _uid: string,
  _displayName: string,
  rawHandle: string,
  _previousHandle?: string
): Promise<string> {
  const clean = normalizeHandle(rawHandle);
  if (clean.length < 3) {
    throw new Error('Username must be at least 3 characters (letters, numbers, underscores).');
  }
  return clean;
}

export async function searchUsers(_term: string, _excludeUid?: string): Promise<UsernameEntry[]> {
  return [];
}

export async function loadUserProfile(_uid: string): Promise<UserProfile | null> {
  return null;
}

export async function saveUserProfile(_profile: UserProfile): Promise<void> {}

export async function getUserPlanFromCloud(_uid: string): Promise<PlanTier> {
  return 'free';
}

export async function loadProjects(_uid: string): Promise<WorkbookProject[]> {
  return [];
}

export async function saveProjectToCloud(_project: WorkbookProject): Promise<void> {}

export async function deleteProjectFromCloud(_uid: string, _projectId: string): Promise<void> {}

export async function loadDataDumps(_uid: string): Promise<DataDumpItem[]> {
  return [];
}

export async function saveDataDumpToCloud(_dump: DataDumpItem): Promise<void> {}

export async function deleteDataDumpFromCloud(_uid: string, _dumpId: string): Promise<void> {}

export async function sendSharedSpreadsheet(
  _share: Omit<SharedSpreadsheet, 'id' | 'status' | 'createdAt' | 'updatedAt'>
): Promise<SharedSpreadsheet> {
  throw new Error('Cloud sharing is disabled while using Firebase Authentication only.');
}

export async function loadSharedSpreadsheets(
  _uid: string
): Promise<{ inbox: SharedSpreadsheet[]; sent: SharedSpreadsheet[] }> {
  return { inbox: [], sent: [] };
}

export async function updateSharedStatus(_shareId: string, _status: 'accepted' | 'declined'): Promise<void> {}

export async function deleteSharedRecord(_shareId: string): Promise<void> {}

export async function deleteCurrentAccount(_profile: UserProfile | null): Promise<void> {
  await deleteAuthUserOnly();
}
