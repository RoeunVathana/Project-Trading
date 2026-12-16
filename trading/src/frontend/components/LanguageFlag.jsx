// Render the English flag used by the language toggle.
const BritishFlag = () => (
  <svg viewBox="0 0 60 40" focusable="false" aria-hidden="true">
    <rect width="60" height="40" fill="#012169" />
    <path d="M0 0 60 40M60 0 0 40" stroke="#fff" strokeWidth="10" />
    <path d="M0 0 60 40M60 0 0 40" stroke="#c8102e" strokeWidth="4" />
    <path d="M30 0v40M0 20h60" stroke="#fff" strokeWidth="16" />
    <path d="M30 0v40M0 20h60" stroke="#c8102e" strokeWidth="8" />
  </svg>
);

// CambodiaFlag renders or coordinates this feature's reusable process.
const CambodiaFlag = () => (
  <svg viewBox="0 0 60 40" focusable="false" aria-hidden="true">
    <rect width="60" height="40" fill="#032ea1" />
    <rect y="10" width="60" height="20" fill="#e00025" />
    <path d="M14 29V18l4-4 4 4v11h-2v-6h-4v6Zm8 0V16l8-7 8 7v13h-3v-8h-10v8Zm16 0V18l4-4 4 4v11h-2v-6h-4v6Z" fill="#fff" />
    <path d="M21 19h18v2H21Zm-2-4h22v2H19Z" fill="#fff" />
  </svg>
);

// LanguageFlag renders or coordinates this feature's reusable process.
const LanguageFlag = ({ country, active = false }) => (
  <span className={`language-flag language-flag--${country} ${active ? "is-active" : ""}`}>
    {country === "kh" ? <CambodiaFlag /> : <BritishFlag />}
  </span>
);

export default LanguageFlag;
