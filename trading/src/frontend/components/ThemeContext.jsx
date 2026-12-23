/* eslint-disable react-refresh/only-export-components */
// Import React context and state/effect hooks.
import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

// Create the private context object used by ThemeProvider and useTheme.
const ThemeContext = createContext(null);
// Use one stable browser-storage key for the user's theme choice.
const THEME_STORAGE_KEY = "efs-machine-theme";
const isEditorPreview = () => new URLSearchParams(window.location.search).has("cmsPreview");

// Read the editor's requested preview theme, then the saved visitor preference.
const readSavedTheme = () => {
  const params = new URLSearchParams(window.location.search);
  if (params.has("cmsPreview")) {
    const previewTheme = params.get("cmsTheme");
    return previewTheme === "light" || previewTheme === "dark" ? previewTheme : "dark";
  }
  try {
    // Read the previously selected theme from localStorage.
    const savedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
    // Accept only the two supported theme values.
    if (savedTheme === "light" || savedTheme === "dark") {
      return savedTheme;
    }

    // New visitors start in dark mode; an explicit saved choice still wins.
    return "dark";
  } catch {
    // Use dark mode when browser storage is unavailable.
    return "dark";
  }
};

// Provide theme state and actions to child components.
export const ThemeProvider = ({ children }) => {
  // Initialize state from the saved browser preference.
  const [theme, setTheme] = useState(readSavedTheme);
  // Keep the short visual transition timer outside React state.
  const themeTransitionTimer = useRef(null);

  // Apply theme changes to the document and save them.
  useLayoutEffect(() => {
    // Let CSS select theme variables through the data attribute.
    document.documentElement.dataset.theme = theme;
    // Tell the browser which native color scheme to use.
    document.documentElement.style.colorScheme = theme;

    if (!isEditorPreview()) {
      try {
        // Persist the user's theme choice for the next visit.
        window.localStorage.setItem(THEME_STORAGE_KEY, theme);
      } catch {
        // The selected theme still applies for this session if storage is unavailable.
      }
    }
  }, [theme]);

  // Clear the animation timer when the provider is removed.
  useEffect(() => () => {
    if (themeTransitionTimer.current) {
      window.clearTimeout(themeTransitionTimer.current);
    }
  }, []);

  // Switch between the two supported themes.
  const toggleTheme = () => {
    const root = document.documentElement;
    const nextTheme = theme === "dark" ? "light" : "dark";
    const currentBackground = getComputedStyle(root)
      .getPropertyValue("--theme-surface-0")
      .trim();

    // Keep the old surface above the new theme so the switch becomes a true cross-fade.
    root.style.setProperty("--theme-switch-overlay", currentBackground);

    root.classList.remove("theme-is-switching");
    // Force a reflow so repeated clicks restart the same animation reliably.
    void root.offsetWidth;
    root.classList.add("theme-is-switching");
    window.clearTimeout(themeTransitionTimer.current);
    themeTransitionTimer.current = window.setTimeout(() => {
      root.classList.remove("theme-is-switching");
      root.style.removeProperty("--theme-switch-overlay");
    }, 360);

    setTheme(nextTheme);
  };

  return (
    // Share theme data and the toggle action with descendants.
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

// Read the nearest ThemeProvider value from a component.
export const useTheme = () => {
  // Retrieve the current context value.
  const context = useContext(ThemeContext);

  // Fail early when a component is used outside the provider.
  if (!context) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }

  return context;
};
