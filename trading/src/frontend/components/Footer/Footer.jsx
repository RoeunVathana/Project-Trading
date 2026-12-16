// Build footer navigation links and show the company contact information.
import { NavLink } from "react-router-dom";
import SnttLogo from "../../../assets/SNTT.png";
import { useLanguage } from "../LanguageContext";
import "./Footer.css";

const productLinks = [
  ["footer.products.lowVoltage", "Low-voltage", "/low-voltage"],
  ["footer.products.powerTransmissionDistribution", "Power Transmission and Distribution", "/product?division=trd&collection=chint&solution=power-transmission-distribution"],
  ["footer.products.lowVoltageSwitchgear", "Low-voltage Switchgear and Software", "/product?division=trd&collection=chint"],
  ["footer.products.instrumentsMeters", "Instruments and Meters", "/instruments-and-meters"],
  ["footer.products.evCharging", "EV Charging", "/product?division=trd&collection=chint"],
];

const solutionLinks = [
  ["footer.solutions.transmissionGrid", "Transmission Grid"],
  ["footer.solutions.distributionGrid", "Distribution Grid"],
  ["footer.solutions.generatorEquipment", "Generator Equipment"],
  ["footer.solutions.modernLogistics", "Modern Logistics Equipment"],
  ["footer.solutions.pumpsVacuum", "Pumps and Vacuum Equipment"],
  ["footer.solutions.foodBeverage", "Food and Beverage"],
  ["footer.solutions.miningMachinery", "Mining Machinery"],
  ["footer.solutions.hvac", "HVAC"],
  ["footer.solutions.elevator", "Elevator"],
  ["footer.solutions.dataCenter", "Data Center"],
  ["footer.solutions.residentialPvEss", "Residential PV & ESS"],
  ["footer.solutions.utilityPvEss", "Utility PV & ESS"],
  ["footer.solutions.commercialIndustryPv", "Commercial and Industry PV"],
  ["footer.solutions.oilGas", "Oil & Gas"],
  ["footer.solutions.metallurgical", "Metallurgical"],
  ["footer.solutions.railTransportation", "Rail Transportation"],
  ["footer.solutions.buildings", "Buildings"],
].map(([key, label]) => [key, label, "/product?division=trd&collection=chint"]);

const aboutLinks = [
  ["footer.about.chintGlobal", "CHINT Global", "/about"],
  ["footer.about.blog", "Blog", "/resources"],
  ["footer.about.news", "News", "/resources"],
  ["footer.about.careers", "Careers", "/get-started"],
  ["footer.about.locateUs", "Locate Us", "/distribution"],
  ["footer.about.contactUs", "Contact Us", "/contact"],
  ["footer.about.privacyPolicy", "Privacy Policy", "/contact#privacy-policy"],
];

const serviceLinks = [
  ["footer.services.products", "Products", "/product"],
  ["footer.services.solutions", "Solutions", "/product"],
  ["footer.services.projectReference", "Projects", "/reference"],
  ["footer.services.corporateReports", "Corporate Reports", "/resources"],
];

// FooterColumn renders or coordinates this feature's reusable process.
const FooterColumn = ({ title, titleKey, links, translate }) => (
  <div className="footer-column">
    <h3>{translate(titleKey, title)}</h3>
    <nav aria-label={translate(titleKey, title)}>
      {links.map(([labelKey, label, to]) => (
        <NavLink to={to} key={`${label}-${to}`}>
          {translate(labelKey, label)}
        </NavLink>
      ))}
    </nav>
  </div>
);

// Footer renders or coordinates this feature's reusable process.
const Footer = () => {
  const { translate: t } = useLanguage();

  return (
    <footer className="footer">
    <div className="footer-container">
      <FooterColumn title="Products" titleKey="footer.columns.products" links={productLinks} translate={t} />
      <FooterColumn title="Solutions" titleKey="footer.columns.solutions" links={solutionLinks} translate={t} />
      <FooterColumn title="About Us" titleKey="footer.columns.about" links={aboutLinks} translate={t} />
      <FooterColumn title="Services" titleKey="footer.columns.services" links={serviceLinks} translate={t} />

      <aside className="footer-contact-panel" aria-label={t("footer.contact.ariaLabel", "SchneiTec Trading contact information")}>
        <div className="footer-brand-mark">
          <img src={SnttLogo} alt="SchneiTec Trading" />
        </div>

        <div className="footer-contact-grid">
          <div className="footer-contact-item">
            <span>{t("footer.contact.phone", "Phone")}</span>
            <a href="tel:+85593305040">093 30 50 40</a>
            <a href="tel:+85561277881">061 277 881</a>
          </div>
          <div className="footer-contact-item">
            <span>{t("footer.contact.mailbox", "Email")}</span>
            <a href="mailto:trading@schneitec.com.kh">trading@schneitec.com.kh</a>
          </div>
          <div className="footer-contact-item">
            <span>{t("footer.contact.website", "Website")}</span>
            <a href="https://trading.schneitec.com.kh/" target="_blank" rel="noreferrer">
              trading.schneitec.com.kh
            </a>
          </div>
        </div>

        <div className="footer-socials">
          <h3>{t("footer.contact.followUs", "Follow us")}</h3>
          <div className="footer-social-links">
            <a href="https://www.linkedin.com" target="_blank" rel="noreferrer" aria-label="LinkedIn">in</a>
            <a href="https://www.facebook.com/schneitecbrandshop" target="_blank" rel="noreferrer" aria-label="Facebook">f</a>
            <a href="https://www.youtube.com" target="_blank" rel="noreferrer" aria-label="YouTube">▶</a>
          </div>
        </div>
      </aside>
    </div>

    <div className="footer-bottom">
      <p>{t("footer.bottom.rights", "© 2026 SCHNEITEC TRADING. ALL RIGHTS RESERVED.")}</p>
      <p>{t("footer.bottom.powerSystems", "SchneiTec Trading / Power Systems")}</p>
    </div>
  </footer>
  );
};

export default Footer;
