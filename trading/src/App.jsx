// Import lazy page loading and the loading boundary.
import { lazy, Suspense } from "react";
// Import route components and URL parameter hooks.
import { Navigate, Route, Routes, useParams, useSearchParams } from "react-router-dom";

// Import the public website layout.
import Layout from "./frontend/components/Layout";

// Load public pages only when their routes are opened.
const NewHome = lazy(() => import("./frontend/NewHomePage/NewHome"));
const ProductPage = lazy(() => import("./frontend/ProductPage/ProductPage"));
const DistributionPage = lazy(() => import("./frontend/DistributionPage/DistributionPage"));
const NewPreference = lazy(() => import("./frontend/NewProjectRreference/NewPreference"));
const ReferenceChint = lazy(() => import("./frontend/PrjectReferenceChint/ReferenceChint"));
const ReferenceHuawei = lazy(() => import("./frontend/ProjectReferenceHuawei/ReferenceHuawei"));
const AboutPage = lazy(() => import("./frontend/AboutPage/AboutPage"));
const ProfileCompanyTrading = lazy(() => import("./frontend/ProfileCompanyTrading/ProfileCompanyTrading"));
const ProfileCompanyMufacturing = lazy(() => import("./frontend/ProfileCompanyMufacturing/ProfileCompanyMufacturing"));
const ContactPage = lazy(() => import("./frontend/ContactPage/ContactPage"));
const CompliancePage = lazy(() => import("./frontend/CompliancePage/CompliancePage"));
const HomePage = lazy(() => import("./frontend/HomePage/HomePage"));
const CapabilitiesPage = lazy(() => import("./frontend/CapabilitiesPage/CapabilitiesPage"));
const ProductDetail = lazy(() => import("./frontend/ProductPage/ProductDetail"));
const ProductHuawei = lazy(() => import("./frontend/ProductHuawei/ProductHuawei"));
const ProductHuaweiDetail = lazy(() => import("./frontend/ProductHuawei/ProductHuaweiDetail"));
const SmartModuleController = lazy(() => import("./frontend/ProductHuawei/SmartModule/SmartModuleController"));
const SmartEnergyController = lazy(() => import("./frontend/ProductHuawei/SmartEnergy/SmartEnergyController"));
const SmartPVController = lazy(() => import("./frontend/ProductHuawei/SmartPVController/SmartPVController"));
const IHybridCoolingGridFormingESS = lazy(() => import("./frontend/ProductHuawei/IHybridCoolingGridFormingESS/IHybridCoolingGridFormingESS"));
const Accessories = lazy(() => import("./frontend/ProductHuawei/Accessories/Accessories"));
const MoreAccssorise = lazy(() => import("./frontend/ProductHuawei/moreAccssories/MoreAccssorise"));
const SmartStringESS = lazy(() => import("./frontend/ProductHuawei/SmartStringESS/SmartStringESS"));
const SmartGuard = lazy(() => import("./frontend/ProductHuawei/SmartGuard/SmartGuard"));
const Residentail = lazy(() => import("./frontend/ProductHuawei/Residentail/Residentail"));
const HuaweiShowcase = lazy(() => import("./frontend/ProductHuawei/HuaweiShowcase/HuaweiShowcase"));
const LowVoltage = lazy(() => import("./frontend/Low-voltage/Low-voltage"));
const InstrumentsandMeters = lazy(() => import("./frontend/InstrumentsandMeters/InstrumentsandMeters"));
const CommercialIndustrialSolutions = lazy(() => import("./frontend/Commercial&IndustrialSolutions/CommercialIndustrialSolutions"));
// Load each province page only when its province route is opened.
const DetailProvince = lazy(() => import("./frontend/25Provice/DetailProvince"));
const BanteayMeanchey = lazy(() => import("./frontend/25Provice/BanteayMeanchey"));
const Battambang = lazy(() => import("./frontend/25Provice/Battambang"));
const KampongCham = lazy(() => import("./frontend/25Provice/KampongCham"));
const KampongChhnang = lazy(() => import("./frontend/25Provice/KampongChhnang"));
const KampongSpeu = lazy(() => import("./frontend/25Provice/KampongSpeu"));
const KampongThom = lazy(() => import("./frontend/25Provice/KampongThom"));
const Kampot = lazy(() => import("./frontend/25Provice/Kampot"));
const Kandal = lazy(() => import("./frontend/25Provice/Kandal"));
const Kep = lazy(() => import("./frontend/25Provice/Kep"));
const KohKong = lazy(() => import("./frontend/25Provice/KohKong"));
const Kratie = lazy(() => import("./frontend/25Provice/Kratie"));
const Mondulkiri = lazy(() => import("./frontend/25Provice/Mondulkiri"));
const OddarMeanchey = lazy(() => import("./frontend/25Provice/OddarMeanchey"));
const Pailin = lazy(() => import("./frontend/25Provice/Pailin"));
const PhnomPenh = lazy(() => import("./frontend/25Provice/PhnomPenh"));
const PreahSihanouk = lazy(() => import("./frontend/25Provice/PreahSihanouk"));
const PreahVihear = lazy(() => import("./frontend/25Provice/PreahVihear"));
const PreyVeng = lazy(() => import("./frontend/25Provice/PreyVeng"));
const Pursat = lazy(() => import("./frontend/25Provice/Pursat"));
const Ratanakiri = lazy(() => import("./frontend/25Provice/Ratanakiri"));
const SiemReap = lazy(() => import("./frontend/25Provice/SiemReap"));
const StungTreng = lazy(() => import("./frontend/25Provice/StungTreng"));
const SvayRieng = lazy(() => import("./frontend/25Provice/SvayRieng"));
const Takeo = lazy(() => import("./frontend/25Provice/Takeo"));
const TboungKhmum = lazy(() => import("./frontend/25Provice/TboungKhmum"));
// Import the separate dashboard layout because it is not part of the public site layout.
import DashboardLayout from "./dashboard/components/Layout";
// Load the dashboard page lazily as well.
const DashboardPage = lazy(() => import("./dashboard/DashboardPage"));

// Displayed while a lazy route component is being downloaded.
const RouteLoading = () => (
  <main className="route-loading" aria-live="polite">
    <span className="route-loading-spinner" aria-hidden="true" />
    <p>Loading page...</p>
  </main>
);

// Select the correct general product page from query parameters.
const ProductRoute = () => {
  // Read the current product query values.
  const [searchParams] = useSearchParams();
  // Open the meters page for the dedicated solution query.
  if (searchParams.get("solution") === "instruments-meters") return <InstrumentsandMeters />;

  // Redirect old Huawei collection URLs to the Huawei catalog route.
  return searchParams.get("collection") === "huawei"
    ? <Navigate to="/product-huawei" replace />
    : <ProductPage />;
};

// Select the correct project-reference division from query parameters.
const ReferenceRoute = () => {
  // Read the category query value.
  const [searchParams] = useSearchParams();
  // Render CHINT references when requested.
  if (searchParams.get("category") === "chint") return <ReferenceChint />;
  // Render Huawei references when requested.
  if (searchParams.get("category") === "huawei") return <ReferenceHuawei />;
  // Render the general reference page by default.
  return <NewPreference />;
};

// Select a specialized Huawei page from the URL product ID.
const HuaweiProductRoute = () => {
  // Read the dynamic :id route parameter.
  const { id } = useParams();

  // Match each known product slug to its specialized page.
  if (id === "smart-string-ess") return <SmartStringESS />;
  if (id === "smart-energy-controller") return <SmartEnergyController />;
  if (id === "smart-module-controller"
    || id === "commercial-industrial-smart-module-controller") {
    return <SmartModuleController />;
  }
  if (id === "smart-pv-controller" || id === "commercial-industrial-smart-pv-controller") {
    return <SmartPVController />;
  }
  if (id === "hybrid-cooling-grid-forming-ess"
    || id === "commercial-industrial-c-and-i-hybrid-grid-forming-ess"
    || id === "commercial-industrial-c-and-i-hybrid-cooling-grid-forming-ess") {
    return <IHybridCoolingGridFormingESS />;
  }
  if (id === "accessories" || id === "commercial-industrial-accessories") {
    return <Accessories />;
  }
  if (id === "smart-guard") return <SmartGuard />;
  // Non-numeric unknown slugs are treated as Huawei category showcases.
  if (id && !/^\d+$/.test(id)) return <HuaweiShowcase categorySlug={id} />;

  // Fall back to the Huawei catalog when no specialized ID matches.
  return <ProductHuawei />;
};

// Keep province route slugs in one map so every navbar link opens its matching page file.
const provincePages = {
  "phnom-penh": PhnomPenh,
  "banteay-meanchey": BanteayMeanchey,
  battambang: Battambang,
  "kampong-cham": KampongCham,
  "kampong-chhnang": KampongChhnang,
  "kampong-speu": KampongSpeu,
  "kampong-thom": KampongThom,
  kampot: Kampot,
  kandal: Kandal,
  kep: Kep,
  "koh-kong": KohKong,
  kratie: Kratie,
  mondulkiri: Mondulkiri,
  "oddar-meanchey": OddarMeanchey,
  pailin: Pailin,
  "preah-vihear": PreahVihear,
  "prey-veng": PreyVeng,
  pursat: Pursat,
  ratanakiri: Ratanakiri,
  "siem-reap": SiemReap,
  "preah-sihanouk": PreahSihanouk,
  "stung-treng": StungTreng,
  "svay-rieng": SvayRieng,
  takeo: Takeo,
  "tbong-khmum": TboungKhmum,
};

// Render the province page selected by the URL slug.
const ProvinceRoute = () => {
  const { provinceSlug } = useParams();
  const ProvinceComponent = provincePages[provinceSlug];

  return ProvinceComponent
    ? <ProvinceComponent />
    : <Navigate to="/distribution" replace />;
};

// Render one partner detail page while keeping the province route as its parent context.
const ProvinceDetailRoute = () => {
  const { provinceSlug, partnerId } = useParams();

  return provincePages[provinceSlug]
    ? <DetailProvince provinceSlug={provinceSlug} partnerId={partnerId} />
    : <Navigate to="/distribution" replace />;
};

// Define the complete application route tree.
const App = () => {
  return (
    // Keep all lazy pages inside one loading boundary.
    <Suspense fallback={<RouteLoading />}>
      {/* Match the current browser URL to one route. */}
      <Routes>
        {/* Dashboard routes use the private dashboard layout. */}
        <Route path="/dashboard" element={<DashboardLayout />}>
          {/* The index route displays the main dashboard page. */}
          <Route index element={<DashboardPage />} />
        </Route>

        {/* Public routes use the navbar/footer layout. */}
        <Route element={<Layout />}>
          <Route path="/" element={<NewHome />} />

          <Route path="/product" element={<ProductRoute />} />
          <Route
            path="/product/:id"
            element={<ProductDetail />}
          />
          <Route path="/product-huawei" element={<ProductHuawei />} />
          <Route path="/product-huawei/:id/downloads" element={<ProductHuaweiDetail />} />
          <Route path="/product-huawei/:id/learn-more-smart-guard" element={<SmartGuard />} />
          <Route path="/product-huawei/:id/learn-more" element={<SmartModuleController />} />
          <Route path="/product-huawei/:id/learn-more-energy" element={<SmartEnergyController />} />
          <Route path="/product-huawei/:id/learn-more-string-ess" element={<SmartStringESS />} />
          <Route path="/product-huawei/residential-solution" element={<Residentail />} />
          <Route path="/product-huawei/success-stories" element={<MoreAccssorise />} />
          <Route path="/product-huawei/:id" element={<HuaweiProductRoute />} />

          <Route path="/distribution" element={<DistributionPage />} />
          <Route path="/province/:provinceSlug/partner/:partnerId" element={<ProvinceDetailRoute />} />
          <Route path="/province/:provinceSlug" element={<ProvinceRoute />} />

          <Route path="/low-voltage" element={<LowVoltage />} />
          <Route path="/power-transmission-distribution" element={<AboutPage />} />
          <Route path="/instruments-and-meters" element={<InstrumentsandMeters />} />
          <Route path="/commercial-industrial-solutions" element={<CommercialIndustrialSolutions />} />

          <Route path="/reference" element={<ReferenceRoute />} />
          <Route path="/reference-chint" element={<ReferenceChint />} />
          <Route path="/reference-huawei" element={<ReferenceHuawei />} />

          <Route path="/about" element={<AboutPage />} />
          <Route path="/profile-company-trading" element={<ProfileCompanyTrading />} />
          <Route path="/profile-company-manufacturing" element={<ProfileCompanyMufacturing />} />

          <Route path="/contact" element={<ContactPage />} />

          <Route path="/compliance" element={<CompliancePage />} />

          <Route path="/get-started" element={<HomePage />} />

          <Route path="/capabilities/5" element={<CapabilitiesPage />} />

          <Route path="/resources" element={<Navigate to="/reference" replace />} />
        </Route>

        {/* Keep Home as the default destination for unknown public URLs. */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
};

export default App;
