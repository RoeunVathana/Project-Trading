// Render the active dashboard route inside a shared transition wrapper.
import { Outlet, useLocation } from "react-router-dom";

// DashboardLayout renders or coordinates this feature's reusable process.
const DashboardLayout = () => {
  // Use the URL as a stable key so route changes restart the page transition.
  const location = useLocation();

  return (
    <div className="dashboard-route page-transition" key={`${location.pathname}${location.search}`}>
      <Outlet key={`${location.pathname}${location.search}`} />
    </div>
  );
};

export default DashboardLayout;
