# Dashboard Google sign-in setup

The dashboard accepts Google sign-in through Firebase Authentication. Firebase verifies the Google identity; the backend then looks up an **existing dashboard user with the same verified email** and issues the usual dashboard session. Google sign-in does not automatically create a dashboard account or grant permissions.

1. In Firebase Console, create or open the project, add a **Web app**, then open **Authentication** and click **Get started** if needed. Enable **Authentication > Sign-in method > Google**. Add `localhost`, `127.0.0.1`, and each deployed frontend domain to **Authentication > Settings > Authorized domains**.
2. Copy the Web app's `apiKey`, `authDomain`, `projectId`, and `appId` into `trading/.env` as `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, and `VITE_FIREBASE_APP_ID`.
3. Set `FIREBASE_PROJECT_ID` to the same project ID in `Project-backend/.env`. For a local or non-Google server, download a Firebase service-account JSON file from **Project settings > Service accounts**. Store it outside this repository and set `GOOGLE_APPLICATION_CREDENTIALS` in `Project-backend/.env` to its absolute path. Google-hosted servers may use their application default credentials.
4. An administrator must create a dashboard user whose email is the Google email. The user's existing role and permissions still control dashboard access.
5. Restart both servers after changing environment variables. Open `/dashboard` and choose **Continue with Google**.

If Google sign-in reports `CONFIGURATION_NOT_FOUND`, check that Firebase Authentication was started in the same project as the Web app, that Google is enabled under Sign-in method, and that the Web app's current API key is in `trading/.env`. If the frontend runs on `127.0.0.1:5173`, include that origin in the backend `CORS_ORIGINS` as well as `localhost:5173`.

The existing username/password sign-in remains available. Never put the service-account JSON or its private key in the frontend environment or in Git.
