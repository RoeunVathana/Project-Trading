// Import the nested-route outlet and current URL location.
import { Outlet, useLocation } from 'react-router-dom'
// Import the effect used to reset the page viewport after route changes.
import { useEffect } from 'react'
// Import shared public-site navigation.
import Navbar from './Navbar/Navbar'
// Import shared public-site footer.
import Footer from './Footer/Footer'
// Import the page scroll animation wrapper.
import ScrollReveal from './ScrollReveal/ScrollReveal'
// Import the floating support contact button.
import SupportButton from './SupportButton/SupportButton'
import SiteContentLayer from './SiteContentLayer'
import SiteSections from './SiteSections'

// Render the shared layout used by public pages.
const Layout = () => {
  // Read the current path so page transitions restart after navigation.
  const location = useLocation()

  // Start every public page at the top so detail headers are never clipped by the previous page scroll.
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
  }, [location.pathname, location.search])

  return (
    <>
      <SiteContentLayer />
      {/* Display the public navigation bar. */}
      <Navbar />
      {/* Recreate this wrapper when path or query parameters change. */}
      <div className="page-transition" key={`${location.pathname}${location.search}`}>
        {/* Apply reveal animations around the active nested route. */}
        <ScrollReveal>
          {/* Render the page selected by App.jsx. */}
          <Outlet />
        </ScrollReveal>
        <SiteSections />
      </div>
      {/* Display the public footer. */}
      <Footer />
      {/* Display the configurable Telegram support button. */}
      <SupportButton />
    </>
  )
}

export default Layout
