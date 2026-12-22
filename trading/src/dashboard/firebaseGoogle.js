import { getApps, initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth';

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export const googleSignInConfigured = Object.values(config).every((value) => typeof value === 'string' && value.trim());

const getDashboardAuth = () => {
  const app = getApps().find((entry) => entry.name === 'dashboard-google-sign-in')
    || initializeApp(config, 'dashboard-google-sign-in');
  return getAuth(app);
};

export const getGoogleIdToken = async () => {
  if (!googleSignInConfigured) throw new Error('Google sign-in needs Firebase configuration.');
  const auth = getDashboardAuth();
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const result = await signInWithPopup(auth, provider);
  try {
    return await result.user.getIdToken();
  } finally {
    // The dashboard uses its own short-lived session after the backend verifies this token.
    await signOut(auth).catch(() => {});
  }
};
