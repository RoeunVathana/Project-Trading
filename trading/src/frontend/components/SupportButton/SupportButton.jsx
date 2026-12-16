// Load support contacts and render a floating contact action.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { API_BASE_URL } from "../../../dashboard/dashboardApi";
import { fetchCachedJson } from "../../apiCache";
import { useLanguage } from "../LanguageContext";
import "./SupportButton.css";

// Use a safe fallback when the public support endpoint is unavailable.
const DEFAULT_TELEGRAM_USERNAME = "support";

// TelegramIcon renders or coordinates this feature's reusable process.
const TelegramIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path d="M21.6 3.3 18.3 20c-.25 1.18-.91 1.47-1.84.91l-5.08-3.75-2.45 2.36c-.27.27-.49.49-1 .49l.36-5.18 9.43-8.52c.41-.36-.09-.56-.64-.2L5.42 13.6.4 12.03c-1.09-.34-1.11-1.09.23-1.59L20.26 2.8c.91-.34 1.7.2 1.34.5Z" />
  </svg>
);

// SupportButton renders or coordinates this feature's reusable process.
const SupportButton = () => {
  const { translate: t } = useLanguage();
  const [support, setSupport] = useState(null);

  useEffect(() => {
    let mounted = true;

    fetchCachedJson(`${API_BASE_URL}/api/telegram-support`)
      .then((result) => {
        if (mounted) setSupport(result.data?.[0] || null);
      })
      .catch(() => {
        // Keep the contact form fallback when the support API is unavailable.
      });

    return () => {
      mounted = false;
    };
  }, []);

  const label = support?.label && support.label !== "Support"
    ? support.label
    : t("support.button", "Support");
  const username = support?.username?.replace(/^@/, "");
  const destination = support?.url
    || `https://t.me/${username || DEFAULT_TELEGRAM_USERNAME}`;
  const linkProps = {
    className: "support-floating-button",
    "aria-label": t("support.ariaLabel", "Contact support"),
  };
  const content = (
    <>
      <span className="support-floating-button__icon"><TelegramIcon /></span>
      <span>{label}</span>
    </>
  );

  if (/^https:\/\//i.test(destination)) {
    return <a {...linkProps} href={destination} target="_blank" rel="noreferrer">{content}</a>;
  }

  return <Link {...linkProps} to={destination}>{content}</Link>;
};

export default SupportButton;
