import { Outlet, useLocation } from "react-router-dom";

const DashboardLayout = () => {
  const location = useLocation();

  return (
    <div className="dashboard-route">
      <Outlet key={`${location.pathname}${location.search}`} />
    </div>
  );
};

export default DashboardLayout;
