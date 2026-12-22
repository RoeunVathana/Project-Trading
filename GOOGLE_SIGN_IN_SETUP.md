# Dashboard Google sign-in setup

The dashboard accepts Google sign-in through Firebase Authentication. Firebase verifies the Google identity; the backend then looks up an **existing dashboard user with the same verified email** and issues the usual dashboard session. Google sign-in does not automatically create a dashboard account or grant permissions.

1. In Firebase Console, create or open the project, add a **Web app**, then open **Authentication** and click **Get started** if needed. Enable **Authentication > Sign-in method > Google**. Add `localhost`, `127.0.0.1`, and each deployed frontend domain to **Authentication > Settings > Authorized domains**.
2. The dashboard includes the `trading-fd97f` Web app config by default. For a different Firebase project, set its `apiKey`, `authDomain`, `projectId`, and `appId` as `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, and `VITE_FIREBASE_APP_ID` in the frontend build environment. Optional storage, messaging, and measurement settings can also be overridden with the matching `VITE_FIREBASE_*` variables.
3. Set `FIREBASE_PROJECT_ID` to the same project ID in `Project-backend/.env`. This dashboard route only verifies Firebase ID tokens and uses Firebase's public signing keys, so it does not need a service-account key. Keep service-account credentials out of this project unless another backend feature needs privileged Firebase Admin operations.
4. An administrator must create a dashboard user whose email is the Google email. The user's existing role and permissions still control dashboard access.
5. For production, set `VITE_API_URL` to the deployed backend URL before building the frontend. Add the production hostname to Firebase Authentication's authorized domains and add the frontend origin to backend `CORS_ORIGINS`. Set the same `FIREBASE_PROJECT_ID` on the backend host. Restart local servers after changing local environment variables. Open `/dashboard` and choose **Continue with Google**.

If Google sign-in reports `CONFIGURATION_NOT_FOUND`, check that Firebase Authentication was started in the same project as the Web app and that Google is enabled under Sign-in method. The dashboard defaults to the `trading-fd97f` config; verify any `VITE_FIREBASE_*` overrides point to the intended project. If the frontend runs on `127.0.0.1:5173`, include that origin in backend `CORS_ORIGINS` as well as `localhost:5173`.

The existing username/password sign-in remains available. Never put the service-account JSON or its private key in the frontend environment or in Git.
