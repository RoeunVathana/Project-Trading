// Keep submenu expansion local to the sidebar.
import { useState } from "react";
// Import API and display helpers used by the account/navigation area.
import { API_BASE_URL } from "../dashboardApi";
import { displayAccountName, publicFileUrl } from "../dashboardUtils";
import { NAV_ITEMS } from "../dashboardConfig";
import SnttLogo from "../../assets/SNTT.png";
import LanguageFlag from "../../frontend/components/LanguageFlag";
import { useLanguage } from "../../frontend/components/LanguageContext";

// Define SVG paths for catalog submenu icons.
const SUBMENU_ICON_PATHS = {
  machines: <><path d="m4 7 8-4 8 4v10l-8 4-8-4V7Z" /><path d="m4 7 8 4 8-4M12 11v10" /></>,
  huawei: <><path d="m4 6 16 0 2 12H2L4 6Z" /><path d="M7 6 6 18m6-12v12m6-12 1 12M3 12h18" /></>,
  categories: <><path d="m12 3 8 4-8 4-8-4 8-4Z" /><path d="m4 11 8 4 8-4M4 16l8 4 8-4" /></>,
  huaweiCategories: <><path d="m12 3 8 4-8 4-8-4 8-4Z" /><path d="m4 11 8 4 8-4M4 16l8 4 8-4" /></>,
  gallery: <><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="8" cy="9" r="1.5" /><path d="m5 17 4-4 3 3 2-2 5 5" /></>,
  huaweiImages: <><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="8" cy="9" r="1.5" /><path d="m5 17 4-4 3 3 2-2 5 5" /></>,
  specs: <><path d="M6 3h9l3 3v15H6z" /><path d="M14 3v4h4M9 12h6M9 16h6" /></>,
  pdfs: <><path d="M6 3h9l3 3v15H6z" /><path d="M14 3v4h4M9 12h6M9 16h6M12 11v7m-2-2 2 2 2-2" /></>,
  huaweiPdfs: <><path d="M6 3h9l3 3v15H6z" /><path d="M14 3v4h4M9 12h6M9 16h4" /></>,
};

// Define SVG paths for top-level dashboard navigation icons.
const NAV_ICON_PATHS = {
  overview: <><path d="M4 10.5 12 4l8 6.5" /><path d="M6.5 9.5V20h11V9.5M10 20v-5h4v5" /></>,
  machines: <><rect x="4" y="4" width="16" height="16" rx="2" /><path d="M8 8h8M8 12h8M8 16h5" /></>,
  huawei: <><path d="M12 3v18M3 12h18" /><circle cx="12" cy="12" r="7" /><path d="m7 7 10 10M17 7 7 17" /></>,
  chintReferences: <><path d="M4 20V8l8-5 8 5v12" /><path d="M8 20v-6h8v6M8 10h.01M12 10h.01M16 10h.01" /></>,
  huaweiReferences: <><circle cx="12" cy="12" r="8" /><path d="M4 12h16M12 4c2 2.2 3 4.8 3 8s-1 5.8-3 8c-2-2.2-3-4.8-3-8s1-5.8 3-8Z" /></>,
  distributionPartners: <><path d="M4 20V8l8-5 8 5v12" /><path d="M8 20v-6h8v6M8 10h.01M12 10h.01M16 10h.01" /></>,
  telegram: <><path d="m21 4-3 16-6-5-3 3v-5L21 4Z" /><path d="m3 11 18-7-9 11" /></>,
  inquiries: <><path d="M5 5h14v10H9l-4 4V5Z" /><path d="M8 9h8M8 12h5" /></>,
  users: <><circle cx="9" cy="8" r="3" /><path d="M3.5 20c.4-3.4 2.2-5 5.5-5s5.1 1.6 5.5 5M16 5.5a3 3 0 0 1 0 5.8M16 15c2.4.2 3.8 1.8 4.2 5" /></>,
  permissions: <><path d="M12 3 19 6v5c0 4.5-2.8 7.8-7 10-4.2-2.2-7-5.5-7-10V6l7-3Z" /><path d="m9 12 2 2 4-4" /></>,
};

// Render one top-level navigation icon.
const DashboardNavIcon = ({ item }) => (
  <span className="dashboard-nav-icon" aria-hidden="true">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      {NAV_ICON_PATHS[item.key] || <circle cx="12" cy="12" r="5" />}
    </svg>
  </span>
);

// Render one catalog submenu icon.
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
          const groupOpen = Boolean(openGroups[item.key] || childActive);

          return (
            <div
              className={`dashboard-nav-group ${item.children ? "has-submenu" : ""} ${groupOpen ? "is-open" : ""}`}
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
                aria-expanded={item.children ? groupOpen : undefined}
              >
                <DashboardNavIcon item={item} />
                <span>{t(`dashboard.nav.${item.key}`, item.label)}</span>
                {item.children && (
                  <svg className="dashboard-nav-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="m7 10 5 5 5-5" />
                  </svg>
                )}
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
