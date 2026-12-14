// Import React's development checks.
import { StrictMode } from 'react'
// Import the React DOM root creator.
import { createRoot } from 'react-dom/client'
// Import browser URL routing support.
import {BrowserRouter} from "react-router-dom"
// Load global reset and base styles.
import './index.css'
// Load the application route tree.
import App from './App.jsx'
// Load the theme context provider.
import { ThemeProvider } from "./frontend/components/ThemeContext.jsx"
// Load the language context provider.
import { LanguageProvider } from "./frontend/components/LanguageContext.jsx"
// Load shared theme variables and component styles.
import './frontend/theme.css'
// Find the HTML element where React should render.
createRoot(document.getElementById('root')).render(
  // Enable extra development checks without changing production behavior.
  <StrictMode>
    {/* Enable client-side routing for the whole application. */}
    <BrowserRouter>
      {/* Make theme state available to every child component. */}
      <ThemeProvider>
        {/* Make language state available to every child component. */}
        <LanguageProvider>
          {/* Render the route-based application. */}
          <App />
        </LanguageProvider>
      </ThemeProvider>
    </BrowserRouter>
  </StrictMode>,
)
