import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User as FirebaseUser,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

export interface AppUser {
  id: string;
  email: string;
  displayName: string;
  photoUrl?: string;
}

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);

const WORKSPACE_SCOPES = [
  'https://www.googleapis.com/auth/calendar.events',
  'https://www.googleapis.com/auth/gmail.send',
  'https://www.googleapis.com/auth/contacts.readonly',
];

// Kept strictly in memory — never written to localStorage or sessionStorage.
let inMemoryWorkspaceToken: string | null = null;

export function getFirebaseWorkspaceToken(): string | null {
  return inMemoryWorkspaceToken;
}

export function clearFirebaseWorkspaceToken(): void {
  inMemoryWorkspaceToken = null;
}

function mapFirebaseUser(user: FirebaseUser | null): AppUser | null {
  if (!user) return null;
  const email = user.email || '';
  return {
    id: user.uid,
    email,
    displayName: user.displayName || (email ? email.split('@')[0] : 'NightPulse User'),
    photoUrl: user.photoURL || undefined,
  };
}

export function subscribeFirebaseAuth(onUser: (user: AppUser | null) => void): () => void {
  return onAuthStateChanged(auth, (fbUser) => {
    onUser(mapFirebaseUser(fbUser));
  });
}

export async function signInWithFirebaseGoogle(includeWorkspaceScopes = false): Promise<{
  user: AppUser;
  accessToken: string | null;
}> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  if (includeWorkspaceScopes) {
    for (const scope of WORKSPACE_SCOPES) {
      provider.addScope(scope);
    }
  }
  const result = await signInWithPopup(auth, provider);
  const credential = GoogleAuthProvider.credentialFromResult(result);
  if (credential?.accessToken && includeWorkspaceScopes) {
    inMemoryWorkspaceToken = credential.accessToken;
  }
  const mapped = mapFirebaseUser(result.user);
  if (!mapped) {
    throw new Error('Unable to read signed-in Firebase user profile.');
  }
  return {
    user: mapped,
    accessToken: inMemoryWorkspaceToken,
  };
}

export async function logoutFirebase(): Promise<void> {
  inMemoryWorkspaceToken = null;
  await signOut(auth);
}

/**
 * Authenticated fetch helper sending a short-lived Firebase ID token on demand.
 * Never persists raw ID tokens to localStorage or sessionStorage.
 */
export async function authFetch(input: string, init: RequestInit = {}): Promise<Response> {
  await auth.authStateReady();
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('Sign in with Google (Firebase Auth) to access saved records.');
  }
  const idToken = await currentUser.getIdToken();
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${idToken}`);
  if (typeof init.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  return fetch(input, { ...init, headers });
}
