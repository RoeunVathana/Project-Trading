// Import the shared route link and province styles.
import { Link } from "react-router-dom";
import "./Province.css";

// ProvincePage renders the reusable base content for each province route.
const ProvincePage = ({ provinceName }) => (
  <main className="province-page">
    <section className="province-page__content" aria-labelledby="province-page-title">
      <p className="province-page__eyebrow">Depot / Location</p>
      <h1 id="province-page-title">{provinceName}</h1>
      <p className="province-page__description">
        Sales, service, and support contacts for {provinceName}.
      </p>
      <Link className="province-page__back-link" to="/distribution">
        View all locations <span aria-hidden="true">→</span>
      </Link>
    </section>
  </main>
);

export default ProvincePage;
