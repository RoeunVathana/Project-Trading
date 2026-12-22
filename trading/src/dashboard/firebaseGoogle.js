import { getApps, initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth';

const defaultFirebaseConfig = {
  apiKey: 'AIzaSyCl1xBSR1aJbhUzf1krfR2FsTP0wGzp2FQ',
  authDomain: 'trading-fd97f.firebaseapp.com',
  projectId: 'trading-fd97f',
  storageBucket: 'trading-fd97f.firebasestorage.app',
  messagingSenderId: '166814334644',
  appId: '1:166814334644:web:0bf449264e7cefd1c6e1e1',
  measurementId: 'G-VDTFW96MVY',
};

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || defaultFirebaseConfig.apiKey,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || defaultFirebaseConfig.authDomain,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || defaultFirebaseConfig.projectId,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || defaultFirebaseConfig.storageBucket,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || defaultFirebaseConfig.messagingSenderId,
  appId: import.meta.env.VITE_FIREBASE_APP_ID || defaultFirebaseConfig.appId,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || defaultFirebaseConfig.measurementId,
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
