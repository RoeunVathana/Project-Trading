import { useState } from "react";
import { API_BASE_URL } from "../dashboardApi";
import { displayAccountName, publicFileUrl } from "../dashboardUtils";
import { NAV_ITEMS } from "../dashboardConfig";
import SnttLogo from "../../assets/SNTT.png";
import LanguageFlag from "../../frontend/components/LanguageFlag";
import { useLanguage } from "../../frontend/components/LanguageContext";

const SUBMENU_ICON_PATHS = {
  machines: <><rect x="4" y="5" width="16" height="14" rx="2" /><path d="M8 9h8M8 13h5" /></>,
  huawei: <><rect x="4" y="5" width="16" height="14" rx="2" /><path d="M8 9h8M8 13h5" /></>,
  categories: <><path d="m12 3 8 4-8 4-8-4 8-4Z" /><path d="m4 11 8 4 8-4M4 16l8 4 8-4" /></>,
  huaweiCategories: <><path d="m12 3 8 4-8 4-8-4 8-4Z" /><path d="m4 11 8 4 8-4M4 16l8 4 8-4" /></>,
  gallery: <><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="8" cy="9" r="1.5" /><path d="m5 17 4-4 3 3 2-2 5 5" /></>,
  huaweiImages: <><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="8" cy="9" r="1.5" /><path d="m5 17 4-4 3 3 2-2 5 5" /></>,
  specs: <><path d="M6 3h9l3 3v15H6z" /><path d="M14 3v4h4M9 12h6M9 16h6" /></>,
  pdfs: <><path d="M6 3h9l3 3v15H6z" /><path d="M14 3v4h4M9 12h6M9 16h4" /></>,
  huaweiPdfs: <><path d="M6 3h9l3 3v15H6z" /><path d="M14 3v4h4M9 12h6M9 16h4" /></>,
};

const DashboardNavSubIcon = ({ item }) => (
  <span className="dashboard-nav-submark" aria-hidden="true">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      {SUBMENU_ICON_PATHS[item.key] || <circle cx="12" cy="12" r="5" />}
    </svg>
  </span>
);

const DashboardSidebar = ({
  activeSection,
  setCurrentSection,
  sidebarOpen,
  setSidebarOpen,
  loadIssues,
  account,
}) => {
  const { language, toggleLanguage, translate: t } = useLanguage();
  const nextLanguage = language === "en" ? "km" : "en";
  const [openGroups, setOpenGroups] = useState({
    machines: ["machines", "categories", "gallery", "specs", "pdfs"].includes(activeSection),
    huawei: activeSection.startsWith("huawei"),
  });
  const accountName = displayAccountName(account, t("dashboard.inventoryManagement", "EFSAN Workspace"));
  const canAccessResource = (resource) => account?.role === "admin"
    || Array.isArray(account?.permissions)
      && account.permissions.some((permission) => String(permission).toLowerCase().startsWith(`${resource}:`.toLowerCase()));
  const visibleNavItems = NAV_ITEMS
    .map((item) => item.children
      ? { ...item, children: item.children.filter((child) => canAccessResource(child.key)) }
      : item)
    .filter((item) => item.key === "overview"
      || item.key === "users" && account?.role === "admin"
      || item.key === "permissions" && account?.role === "admin"
      || item.children?.length
      || canAccessResource(item.key));

  return (
  <>
    {sidebarOpen && (
      <button
        type="button"
        className="dashboard-scrim"
        aria-label="Close navigation"
        onClick={() => setSidebarOpen(false)}
      />
    )}

    <aside className={`dashboard-sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
      <div className="dashboard-brand">
        <img className="dashboard-brand-logo" src={SnttLogo} alt="SNTT Power Systems" />
        <button
          type="button"
          className="sidebar-close"
          aria-label="Close navigation"
          onClick={() => setSidebarOpen(false)}
        >×</button>
      </div>

      <div className="dashboard-profile">
        {account?.profileImage ? (
          <img className="profile-avatar" src={publicFileUrl(account.profileImage)} alt={`${accountName} profile`} />
        ) : (
          <span className="profile-avatar">{accountName.slice(0, 1).toUpperCase()}</span>
        )}
        <div>
          <strong>{accountName}</strong>
          <span>{account?.email || t("dashboard.inventoryManagement", "Inventory management")}</span>
        </div>
      </div>

      <button
        type="button"
        className="dashboard-sidebar-language"
        onClick={toggleLanguage}
        aria-label={t(
          nextLanguage === "km" ? "language.switchToKhmer" : "language.switchToEnglish",
          nextLanguage === "km" ? "Switch to Khmer" : "Switch to English",
        )}
        title={t(
          nextLanguage === "km" ? "language.switchToKhmer" : "language.switchToEnglish",
          nextLanguage === "km" ? "Switch to Khmer" : "Switch to English",
        )}
      >
        <LanguageFlag country="gb" active={language === "en"} />
        <span className={language === "en" ? "is-active" : ""}>{language === "en" ? "EN" : "ខ្មែរ"}</span>
        <span aria-hidden="true">/</span>
        <LanguageFlag country="kh" active={language === "km"} />
        <span className={language === "km" ? "is-active" : ""}>{language === "km" ? "EN" : "ខ្មែរ"}</span>
      </button>

      <div className="dashboard-nav-label">{t("dashboard.mainMenu", "MAIN MENU")}</div>
      <nav className="dashboard-nav" aria-label={t("dashboard.dashboard", "Dashboard sections")}>
        {visibleNavItems.map((item) => {
          const childActive = item.children?.some((child) => child.key === activeSection);
          const itemActive = activeSection === item.key || childActive;

          return (
            <div
              className={`dashboard-nav-group ${item.children ? "has-submenu" : ""} ${openGroups[item.key] || childActive ? "is-open" : ""}`}
              key={item.key}
            >
              <button
                type="button"
                className={`dashboard-nav-item ${itemActive ? "active" : ""} ${item.children ? "has-children" : ""}`}
                onClick={() => {
                  if (item.children) {
                    setOpenGroups((groups) => ({ ...groups, [item.key]: !groups[item.key] }));
                    if (!itemActive) setCurrentSection(item.children[0]?.key || item.key, { closeSidebar: false });
                    return;
                  }
                  setCurrentSection(item.key);
                }}
                aria-expanded={item.children ? Boolean(openGroups[item.key]) : undefined}
              >
                <span className="dashboard-nav-icon">{item.icon}</span>
                <span>{t(`dashboard.nav.${item.key}`, item.label)}</span>
              </button>

              {item.children && (
                <div className="dashboard-nav-submenu">
                  {item.children.map((child) => (
                    <button
                      type="button"
                      key={child.key}
                      className={`dashboard-nav-subitem ${activeSection === child.key ? "active" : ""}`}
                      onClick={() => setCurrentSection(child.key)}
                    >
                      <DashboardNavSubIcon item={child} />
                      <span>{t(`dashboard.nav.${child.key}`, child.label)}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      <div className="dashboard-sidebar-foot">
        <span className={loadIssues.length ? "connection-dot connection-warning" : "connection-dot"} />
        <div>
          <strong>{loadIssues.length ? t("dashboard.apiAttention", "API NEEDS ATTENTION") : t("dashboard.apiConnection", "API CONNECTION")}</strong>
          <span>{API_BASE_URL}</span>
        </div>
      </div>
    </aside>
  </>
  );
};

export default DashboardSidebar;
