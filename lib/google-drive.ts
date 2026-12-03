'use client';

import { GoogleAuthProvider, onAuthStateChanged, signInWithPopup } from 'firebase/auth';
import { auth } from '@/lib/firebase';

export const SCOPES = ['https://www.googleapis.com/auth/drive.readonly'] as const;

let cachedAccessToken: string | null = null;
let cachedAccountEmail: string | null = null;
let cachedAccountName: string | null = null;
let authListenerInitialized = false;

function ensureAuthListener() {
  if (authListenerInitialized || typeof window === 'undefined') return;
  authListenerInitialized = true;
  onAuthStateChanged(auth, (user) => {
    if (!user) {
      cachedAccessToken = null;
      cachedAccountEmail = null;
      cachedAccountName = null;
    }
  });
}

export function getGoogleDriveConnectionState(): {
  connected: boolean;
  accessToken: string | null;
  accountLabel: string | null;
} {
  ensureAuthListener();
  return {
    connected: Boolean(cachedAccessToken),
    accessToken: cachedAccessToken,
    accountLabel: cachedAccountEmail || cachedAccountName,
  };
}

export function clearGoogleDriveConnection(): void {
  cachedAccessToken = null;
  cachedAccountEmail = null;
  cachedAccountName = null;
}

export async function connectGoogleDriveWithPopup(): Promise<{
  accessToken: string;
  accountLabel: string;
}> {
  ensureAuthListener();

  const provider = new GoogleAuthProvider();
  for (const scope of SCOPES) {
    provider.addScope(scope);
  }
  const params: Record<string, string> = {
    prompt: 'select_account consent',
  };
  if (auth.currentUser?.email) {
    params.login_hint = auth.currentUser.email;
  }
  provider.setCustomParameters(params);

  const result = await signInWithPopup(auth, provider);
  const credential = GoogleAuthProvider.credentialFromResult(result);
  if (!credential?.accessToken) {
    throw new Error('Unable to obtain Google Drive access token. Please try again and grant Drive permission.');
  }

  cachedAccessToken = credential.accessToken;
  cachedAccountEmail = result.user.email || null;
  cachedAccountName = result.user.displayName || 'Google Drive Account';

  return {
    accessToken: cachedAccessToken,
    accountLabel: cachedAccountEmail || cachedAccountName,
  };
}
