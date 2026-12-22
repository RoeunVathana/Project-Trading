const { getApps, initializeApp } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');

const APP_NAME = 'dashboard-google-sign-in';

const verifyFirebaseIdToken = async (idToken) => {
  const projectId = process.env.FIREBASE_PROJECT_ID?.trim();
  if (!projectId) {
    const error = new Error('Firebase Google sign-in is not configured.');
    error.code = 'FIREBASE_NOT_CONFIGURED';
    throw error;
  }

  // ID-token verification only needs the Firebase project ID and public signing keys.
  const app = getApps().find((entry) => entry.name === APP_NAME)
    || initializeApp({ projectId }, APP_NAME);
  return getAuth(app).verifyIdToken(idToken);
};

const verifiedGoogleEmail = (claims) => {
  if (claims?.firebase?.sign_in_provider !== 'google.com' || claims.email_verified !== true
    || typeof claims.email !== 'string') return null;
  const email = claims.email.trim().toLowerCase();
  return email && email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;
};

module.exports = { verifyFirebaseIdToken, verifiedGoogleEmail };
