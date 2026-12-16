// Reuse the Huawei showcase for the Smart Guard route.
import { useLocation } from "react-router-dom";
import HuaweiShowcase from "../HuaweiShowcase/HuaweiShowcase";

// SmartGuard renders or coordinates this feature's reusable process.
const SmartGuard = () => {
  const location = useLocation();

  return (
    <HuaweiShowcase
      categorySlug="smart-guard"
      productOverride={location.state?.product || null}
    />
  );
};

export default SmartGuard;
