// Format the account label and profile image URL shown in the top bar.
import { useEffect, useRef, useState } from "react";
import { displayAccountName, publicFileUrl } from "../dashboardUtils";
import LanguageFlag from "../../frontend/components/LanguageFlag";
import { useLanguage } from "../../frontend/components/LanguageContext";

// Render the mobile menu, search box, language/theme controls, and profile menu.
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
  // Resolve account display data and translated labels.
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const accountMenuRef = useRef(null);
  const accountTriggerRef = useRef(null);
  const accountName = displayAccountName(account, "back");
  const { language, toggleLanguage, translate: t } = useLanguage();
  const accountRole = account?.role === "admin"
    ? t("dashboard.admin", "Admin")
    : t("dashboard.staff", "Staff");
  const nextLanguage = language === "en" ? "km" : "en";
  // Choose a search placeholder based on the active resource section.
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
    distributionPartners: ["province projects", "dashboard.search.distributionPartners"],
    users: ["users", "dashboard.search.users"],
    permissions: ["staff permissions", "dashboard.search.permissions"],
  }[activeSection] || ["records", "dashboard.search.records"];
  const searchScopeLabel = t(searchScope[1], searchScope[0]);

  useEffect(() => {
    if (!accountMenuOpen) return undefined;
    const closeOutside = (event) => {
      if (!accountMenuRef.current?.contains(event.target)) setAccountMenuOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key !== "Escape") return;
      setAccountMenuOpen(false);
      accountTriggerRef.current?.focus();
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [accountMenuOpen]);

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
        className={`dashboard-global-search${mobileSearchOpen ? " is-mobile-open" : ""}`}
        onSubmit={(event) => {
          event.preventDefault();
          if (activeSection === "overview") setActiveSection("machines");
          setMobileSearchOpen(false);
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
        className={`dashboard-mobile-search-toggle${mobileSearchOpen ? " is-active" : ""}`}
        onClick={() => setMobileSearchOpen((isOpen) => !isOpen)}
        aria-label={t(mobileSearchOpen ? "dashboard.closeSearch" : "dashboard.openSearch", mobileSearchOpen ? "Close search" : "Open search")}
        title={t(mobileSearchOpen ? "dashboard.closeSearch" : "dashboard.openSearch", mobileSearchOpen ? "Close search" : "Open search")}
        aria-expanded={mobileSearchOpen}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <circle cx="10.8" cy="10.8" r="6.2" />
          <path d="m16 16 4.5 4.5" />
        </svg>
      </button>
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
      <div className="dashboard-account" ref={accountMenuRef}>
        <button
          type="button"
          className="dashboard-account-trigger"
          ref={accountTriggerRef}
          aria-expanded={accountMenuOpen}
          aria-controls="dashboard-account-menu"
          aria-label={t("dashboard.accountMenu", "Account menu")}
          onClick={() => setAccountMenuOpen((open) => !open)}
        >
          {account?.profileImage ? (
            <img className="account-avatar" src={publicFileUrl(account.profileImage)} alt="" />
          ) : (
            <span className="account-avatar" aria-hidden="true">{accountName.slice(0, 1).toUpperCase()}</span>
          )}
          <span className="account-name">{accountName}</span>
          <svg className="dashboard-account-chevron" viewBox="0 0 20 20" aria-hidden="true"><path d="m5 7.5 5 5 5-5" /></svg>
        </button>
        {accountMenuOpen && <div className="dashboard-account-menu" id="dashboard-account-menu">
          <div className="dashboard-account-menu-heading">
            <strong>{accountName}</strong>
            {account?.email && <small>{account.email}</small>}
            <span className="account-role">{accountRole}</span>
          </div>
          <button type="button" onClick={() => { setAccountMenuOpen(false); openProfile(); }}>{t("dashboard.profile", "Profile")}</button>
          <button type="button" onClick={() => { setAccountMenuOpen(false); signOut(); }}>{t("dashboard.signOut", "Sign out")}</button>
        </div>}
      </div>
    </div>
  </header>
  );
};

export default DashboardTopbar;
