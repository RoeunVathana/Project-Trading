import { Outlet, useLocation } from "react-router-dom";

const DashboardLayout = () => {
  const location = useLocation();

  return (
    <div className="dashboard-route page-transition" key={`${location.pathname}${location.search}`}>
      <Outlet key={`${location.pathname}${location.search}`} />
    </div>
  );
};

export default DashboardLayout;
