import { displayAccountName, publicFileUrl } from "../dashboardUtils";
import LanguageFlag from "../../frontend/components/LanguageFlag";
import { useLanguage } from "../../frontend/components/LanguageContext";

const DashboardTopbar = ({
  account,
  activeSection,
  setActiveSection,
  search,
  setSearch,
  theme,
  toggleTheme,
  signOut,
  openProfile,
  setSidebarOpen,
}) => {
  const accountName = displayAccountName(account, "back");
  const { language, toggleLanguage, translate: t } = useLanguage();
  const accountRole = account?.role === "admin"
    ? t("dashboard.admin", "Admin")
    : t("dashboard.staff", "Staff");
  const nextLanguage = language === "en" ? "km" : "en";
  const searchScope = {
    overview: ["inventory", "dashboard.search.overview"],
    machines: ["CHINT", "dashboard.search.machines"],
    categories: ["categories", "dashboard.search.categories"],
    gallery: ["gallery", "dashboard.search.gallery"],
    specs: ["specifications", "dashboard.search.specs"],
    pdfs: ["PDF library", "dashboard.search.pdfs"],
    huawei: ["Huawei products", "dashboard.search.huawei"],
    huaweiCategories: ["Huawei categories", "dashboard.search.huaweiCategories"],
    huaweiImages: ["Huawei gallery", "dashboard.search.huaweiImages"],
    huaweiPdfs: ["Huawei PDF library", "dashboard.search.huaweiPdfs"],
    telegram: ["Telegram support", "dashboard.search.telegram"],
    inquiries: ["technical inquiries", "dashboard.search.inquiries"],
    users: ["users", "dashboard.search.users"],
    permissions: ["staff permissions", "dashboard.search.permissions"],
  }[activeSection] || ["records", "dashboard.search.records"];
  const searchScopeLabel = t(searchScope[1], searchScope[0]);

  return (
    <header className="dashboard-topbar">
    <div className="dashboard-topbar-left">
      <button
        type="button"
        className="dashboard-menu-button"
        aria-label="Open navigation"
        onClick={() => setSidebarOpen(true)}
      >
        <svg className="dashboard-menu-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
      </button>
      <div className="dashboard-welcome">
        <span>{t("dashboard.dashboard", "Dashboard")}</span>
        <strong>{t("dashboard.welcome", "Welcome")} {accountName}!</strong>
      </div>
    </div>

    <div className="dashboard-topbar-actions">
      <form
        className="dashboard-global-search"
        onSubmit={(event) => {
          event.preventDefault();
          if (activeSection === "overview") setActiveSection("machines");
        }}
      >
        <input
          value={search}
          onFocus={() => activeSection === "overview" && setActiveSection("machines")}
          onChange={(event) => {
            setSearch(event.target.value);
            if (activeSection === "overview") setActiveSection("machines");
          }}
          placeholder={`${t("dashboard.search", "Search")} ${searchScopeLabel}...`}
          aria-label={`${t("dashboard.search", "Search")} ${searchScopeLabel}`}
        />
        <button type="submit" className="dashboard-search-button" aria-label={`${t("dashboard.search", "Search")} ${searchScopeLabel}`} title={`${t("dashboard.search", "Search")} ${searchScopeLabel}`}>⌕</button>
      </form>
      <button
        type="button"
        className="dashboard-language-switch"
        onClick={toggleLanguage}
        aria-label={t(
          nextLanguage === "km" ? "language.switchToKhmer" : "language.switchToEnglish",
          nextLanguage === "km" ? "Switch to Khmer" : "Switch to English",
        )}
        title={t(
          nextLanguage === "km" ? "language.switchToKhmer" : "language.switchToEnglish",
          nextLanguage === "km" ? "Switch to Khmer" : "Switch to English",
        )}
        aria-pressed={language === "km"}
        data-language-switch="dashboard"
      >
        <LanguageFlag country="gb" active={language === "en"} />
        <span className={language === "en" ? "is-active" : ""}>{language === "en" ? "EN" : "ខ្មែរ"}</span>
        <span aria-hidden="true">/</span>
        <LanguageFlag country="kh" active={language === "km"} />
        <span className={language === "km" ? "is-active" : ""}>{language === "km" ? "EN" : "ខ្មែរ"}</span>
      </button>
      <button
        type="button"
        className="dashboard-icon-button theme-switch"
        onClick={toggleTheme}
        aria-label={t(
          theme === "dark" ? "dashboard.themeSwitchToLight" : "dashboard.themeSwitchToDark",
          `Switch to ${theme === "dark" ? "light" : "dark"} mode`,
        )}
        title={t(
          theme === "dark" ? "dashboard.themeSwitchToLight" : "dashboard.themeSwitchToDark",
          `Switch to ${theme === "dark" ? "light" : "dark"} mode`,
        )}
        aria-pressed={theme === "dark"}
      >
        <span className="dashboard-theme-icon" aria-hidden="true">
          {theme === "dark" ? (
            <svg viewBox="0 0 24 24" focusable="false">
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" focusable="false">
              <path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5 8.5 8.5 0 1 0 20.5 14.5Z" />
            </svg>
          )}
        </span>
      </button>
      <div className="dashboard-account">
        {account?.profileImage ? (
          <img className="account-avatar" src={publicFileUrl(account.profileImage)} alt={`${accountName} profile`} />
        ) : (
          <span className="account-avatar">{accountName.slice(0, 1).toUpperCase()}</span>
        )}
        <span className="account-name">{accountName}</span>
        <span className="account-role">{accountRole}</span>
        <button type="button" className="account-action account-profile-action" onClick={openProfile}>{t("dashboard.profile", "Profile")}</button>
        <button type="button" className="account-action" onClick={signOut}>{t("dashboard.signOut", "Sign out")}</button>
      </div>
    </div>
  </header>
  );
};

export default DashboardTopbar;
