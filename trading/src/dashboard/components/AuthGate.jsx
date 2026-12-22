// Use local state for password visibility in the authentication form.
import { useState } from "react";
// Reuse the brand logo and shared language/configuration helpers.
import SnttLogo from "../../assets/SNTT.png";
import LanguageFlag from "../../frontend/components/LanguageFlag";
import { useLanguage } from "../../frontend/components/LanguageContext";
import { UPLOAD_LIMITS } from "../dashboardConfig";

// Show an eye icon that reflects whether the password is visible.
const PasswordVisibilityIcon = ({ visible }) => (
  <svg viewBox="0 0 24 24" focusable="false" aria-hidden="true">
    {visible ? (
      <>
        <path d="M2.06 12.35a1 1 0 0 1 0-.7 10.75 10.75 0 0 1 19.88 0 1 1 0 0 1 0 .7 10.75 10.75 0 0 1-19.88 0Z" />
        <circle cx="12" cy="12" r="3" />
      </>
    ) : (
      <>
        <path d="M10.73 5.08A10.74 10.74 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
        <path d="M6.61 6.61A13.53 13.53 0 0 0 2 12s3 7 10 7a9.75 9.75 0 0 0 5.39-1.61" />
        <line x1="2" y1="2" x2="22" y2="22" />
      </>
    )}
  </svg>
);

// Render login, registration, loading, and authentication messages.
const AuthGate = ({
  checking = false,
  accountMode,
  setAccountMode,
  accountForm,
  setAccountForm,
  submitAccount,
  signInWithGoogle,
  googleConfigured,
  busy,
  error,
  success,
  theme,
  toggleTheme,
}) => {
  // Keep the password field hidden by default.
  const [showPassword, setShowPassword] = useState(false);
  const { language, toggleLanguage, translate: t } = useLanguage();

  // Translate common backend authentication messages for Khmer users.
  const translateAuthMessage = (message) => {
    if (language !== "km" || !message) return message;

    const messages = {
      "Account created successfully. Please sign in to continue.": t(
        "dashboard.auth.accountCreated",
        "Account created successfully. Please sign in to continue.",
      ),
      "Signed in successfully.": t("dashboard.auth.signedIn", "Signed in successfully."),
      "Unable to sign in.": t("dashboard.auth.unableToSignIn", "Unable to sign in."),
    };

    return messages[message] || message;
  };

  const handleProfileImageChange = (event) => {
    const input = event.target;
    const file = input.files?.[0] || null;
    if (file && file.size > UPLOAD_LIMITS.image.bytes) {
      const message = t(
        "dashboard.auth.profileImageTooLarge",
        "Profile image must be {size} or smaller.",
      ).replace("{size}", UPLOAD_LIMITS.image.label);
      input.setCustomValidity(message);
      input.value = "";
      setAccountForm((current) => ({ ...current, profileImage: null }));
      return;
    }

    input.setCustomValidity("");
    setAccountForm((current) => ({ ...current, profileImage: file }));
  };

  if (checking) {
    return (
      <main className="dashboard-auth-screen" data-theme={theme} aria-busy="true">
        <section className="dashboard-auth-loading">
          <img className="dashboard-auth-loading-logo" src={SnttLogo} alt="SNTT Power Systems" />
          <span className="dashboard-spinner" />
          <strong>{t("dashboard.authChecking", "Checking your account...")}</strong>
        </section>
      </main>
    );
  }

  return (
    <main className="dashboard-auth-screen" data-theme={theme}>
      <div className="dashboard-auth-controls">
        <button type="button" className="dashboard-auth-language" onClick={toggleLanguage}>
        <LanguageFlag country="gb" active={language === "en"} />
        <span>{language === "en" ? "EN" : "ខ្មែរ"}</span>
        <span aria-hidden="true">/</span>
        <LanguageFlag country="kh" active={language === "km"} />
        <span>{language === "km" ? "EN" : "ខ្មែរ"}</span>
        </button>
        <button type="button" className="dashboard-auth-theme" onClick={toggleTheme}>
        {t(
          theme === "dark" ? "dashboard.themeSwitchToLight" : "dashboard.themeSwitchToDark",
          `Switch to ${theme === "dark" ? "light" : "dark"} mode`,
        )}
        </button>
      </div>
      <section className="dashboard-auth-card">
        <aside className="dashboard-auth-aside">
          <div className="dashboard-auth-brand">
            <img className="dashboard-auth-logo" src={SnttLogo} alt="SNTT Power Systems" />
          </div>
          <div className="dashboard-auth-aside-copy">
            <span>{t("dashboard.secureWorkspace", "SECURE WORKSPACE")}</span>
            <h1>{t("dashboard.inventoryManagementTitle", "Inventory management")}</h1>
            <p>{t("dashboard.signInCatalog", "Sign in to manage CHINT, technical resources, and your catalog.")}</p>
          </div>
          <div className="dashboard-auth-aside-foot">
            {t("dashboard.auth.machineCatalogAdministration", "MACHINE CATALOG · ADMINISTRATION")}
          </div>
        </aside>

        <section className="dashboard-auth-form-panel">
          <div className="dashboard-auth-form-heading">
            <span className="dashboard-eyebrow">
              {t("dashboard.auth.controlDesk", "SNTT CONTROL DESK")}
            </span>
            <h2>
              {accountMode === "login"
                ? t("dashboard.auth.welcomeBack", "Welcome back")
                : t("dashboard.auth.createYourAccount", "Create your account")}
            </h2>
            <p>
              {accountMode === "login"
                ? t("dashboard.auth.signInDashboard", "Sign in to continue to your dashboard.")
                : t("dashboard.auth.registerWorkspace", "Register to get access to the inventory workspace.")}
            </p>
          </div>

          {error && <div className="dashboard-auth-error" role="alert">{translateAuthMessage(error)}</div>}
          {success && <div className="dashboard-auth-success" role="status">{translateAuthMessage(success)}</div>}

          {accountMode === 'login' && <div className="dashboard-google-signin">
            <button type="button" className="dashboard-google-button" onClick={signInWithGoogle}
              disabled={busy || !googleConfigured}>
              <span className="dashboard-google-mark" aria-hidden="true">G</span>
              {t('dashboard.auth.continueWithGoogle', 'Continue with Google')}
            </button>
            {!googleConfigured && <small>{t('dashboard.auth.googleNeedsSetup', 'Google sign-in will be available after Firebase setup.')}</small>}
            <div className="dashboard-auth-divider"><span>{t('dashboard.auth.orUsePassword', 'or use your password')}</span></div>
          </div>}

          <form className="dashboard-auth-form" onSubmit={submitAccount}>
            {accountMode === "register" ? (
              <>
                <label className="dashboard-field">
                  <span>{t("dashboard.auth.name", "Name")}</span>
                  <input required placeholder={t("dashboard.auth.enterName", "Enter your name")} value={accountForm.name} onChange={(event) => setAccountForm((current) => ({ ...current, name: event.target.value }))} autoComplete="username" />
                </label>
                <label className="dashboard-field">
                  <span>{t("dashboard.auth.email", "Email")}</span>
                  <input type="email" required placeholder="name@example.com" value={accountForm.email} onChange={(event) => setAccountForm((current) => ({ ...current, email: event.target.value }))} autoComplete="email" />
                </label>
              </>
            ) : (
              <label className="dashboard-field">
                <span>{t("dashboard.auth.nameOrEmail", "Name or email")}</span>
                <input required placeholder={t("dashboard.auth.enterNameOrEmail", "Enter your name or email")} value={accountForm.identifier} onChange={(event) => setAccountForm((current) => ({ ...current, identifier: event.target.value }))} autoComplete="username" />
              </label>
            )}
            <label className="dashboard-field">
              <span>{t("dashboard.auth.password", "Password")}</span>
              <div className="dashboard-password-input">
                <input id="dashboard-auth-password" type={showPassword ? "text" : "password"} required minLength={accountMode === "register" ? 15 : undefined} placeholder={accountMode === "login" ? t("dashboard.auth.enterPassword", "Enter your password") : t("dashboard.auth.createPassword", "Create a password (15+ characters)")} value={accountForm.password} onChange={(event) => setAccountForm((current) => ({ ...current, password: event.target.value }))} autoComplete={accountMode === "login" ? "current-password" : "new-password"} />
                <button
                  type="button"
                  className={`dashboard-password-toggle ${showPassword ? "is-visible" : ""}`}
                  aria-label={showPassword ? t("dashboard.auth.hidePassword", "Hide password") : t("dashboard.auth.showPassword", "Show password")}
                  aria-pressed={showPassword}
                  aria-controls="dashboard-auth-password"
                  title={showPassword ? t("dashboard.auth.hidePassword", "Hide password") : t("dashboard.auth.showPassword", "Show password")}
                  onClick={() => setShowPassword((visible) => !visible)}
                >
                  <PasswordVisibilityIcon visible={showPassword} />
                </button>
              </div>
              {accountMode === "register" && <small className="dashboard-field-hint">{t("dashboard.auth.passwordHelp", "Use 15 or more characters. A passphrase is welcome.")}</small>}
            </label>

            {accountMode === "register" && (
              <label className="dashboard-field">
                <span>
                  {t("dashboard.auth.profileImage", "Profile image")}{" "}
                  <small>({t("dashboard.auth.optional", "optional")})</small>
                </span>
                <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={handleProfileImageChange} />
                <small>{t("dashboard.auth.maximum", "Maximum")} {UPLOAD_LIMITS.image.label}</small>
              </label>
            )}

            <button type="submit" className="dashboard-primary-button dashboard-auth-submit" disabled={busy}>
              {busy
                ? t("dashboard.auth.pleaseWait", "Please wait...")
                : accountMode === "login"
                  ? t("dashboard.auth.signIn", "Sign in")
                  : t("dashboard.auth.createAccount", "Create account")}
            </button>
          </form>

          <div className="dashboard-auth-mode-switch">
            {accountMode === "login"
              ? t("dashboard.auth.newToEfsan", "New to EFSAN?")
              : t("dashboard.auth.alreadyHaveAccount", "Already have an account?")}
            <button type="button" onClick={() => {
              setAccountMode((mode) => mode === "login" ? "register" : "login");
            }}>
              {accountMode === "login"
                ? t("dashboard.auth.createAccount", "Create an account")
                : t("dashboard.auth.signIn", "Sign in")}
            </button>
          </div>
          <a className="dashboard-auth-back" href="/">{t("dashboard.returnToWebsite", "Return to website")}</a>
        </section>
      </section>
    </main>
  );
};

export default AuthGate;
