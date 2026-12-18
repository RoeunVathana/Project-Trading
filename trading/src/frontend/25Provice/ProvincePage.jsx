// Import state helpers and shared route links used by the province page.
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { fetchProvinceRecords, formatPartnerAddress, getProvinceProfile, getProvinceRecords } from "./provinceData";
import { useLanguage } from "../components/LanguageContext";
import "./Province.css";

// Hide a remote image and reveal the built-in placeholder when the URL fails.
const hideBrokenImage = (event) => {
  event.currentTarget.style.display = "none";
  event.currentTarget.parentElement.classList.add("is-fallback");
};

// Define the filter labels and their matching record statuses.
const filterOptions = [
  { id: "all", label: "All" },
  { id: "active", label: "Still have" },
  { id: "closed", label: "Closed shop" },
  { id: "moved", label: "Needs action" },
  { id: "unchecked", label: "Not checked" },
];

// Keep the partner grid readable while allowing every province to show all records.
const PARTNERS_PER_PAGE = 6;

// Return the number of records included in a filter chip.
const countForFilter = (records, filterId) => (
  filterId === "all"
    ? records.length
    : records.filter((record) => record.status === filterId).length
);

// ProvincePage renders the shared sign-board dashboard for every province route.
const ProvincePage = ({ provinceName }) => {
  const { translateText: t } = useLanguage();
  // Track the selected status chip without changing the route or page layout.
  const [activeFilter, setActiveFilter] = useState("all");
  // Resolve the page's province-specific project type and description.
  const provinceProfile = useMemo(() => getProvinceProfile(provinceName), [provinceName]);

  // Keep the bundled records visible while the dashboard records are loading.
  const fallbackRecords = useMemo(
    () => getProvinceRecords(provinceName),
    [provinceName],
  );
  const [provinceRecords, setProvinceRecords] = useState(fallbackRecords);

  // Replace the fallback records with the published records maintained in the dashboard.
  useEffect(() => {
    const controller = new AbortController();

    fetchProvinceRecords(provinceName, { signal: controller.signal })
      .then(setProvinceRecords)
      .catch((error) => {
        if (error.name !== "AbortError") console.warn("Unable to load province partner records.", error);
      });

    return () => controller.abort();
  }, [fallbackRecords, provinceName]);

  // Show all records or only records matching the selected status chip.
  const visibleRecords = useMemo(
    () => activeFilter === "all"
      ? provinceRecords
      : provinceRecords.filter((record) => record.status === activeFilter),
    [activeFilter, provinceRecords],
  );

  // Store pagination with its province and filter context so both changes reset to page one.
  const [paginationState, setPaginationState] = useState({ provinceName: "", filter: "all", page: 1 });
  const currentPage = paginationState.provinceName === provinceName
    && paginationState.filter === activeFilter
    ? paginationState.page
    : 1;

  const pageCount = Math.max(1, Math.ceil(visibleRecords.length / PARTNERS_PER_PAGE));
  const safePage = Math.min(currentPage, pageCount);
  const paginatedRecords = visibleRecords.slice(
    (safePage - 1) * PARTNERS_PER_PAGE,
    safePage * PARTNERS_PER_PAGE,
  );

  // Keep pagination controls inside the valid page range.
  const goToPage = (page) => {
    setPaginationState({
      provinceName,
      filter: activeFilter,
      page: Math.min(pageCount, Math.max(1, page)),
    });
  };

  return (
    <main className="province-page">
      {/* The dark hero introduces the selected province and page purpose. */}
      <section className="province-page__hero" aria-labelledby="province-page-title">
        <div className="province-page__container province-page__hero-content">
          <p className="province-page__eyebrow">{t("Sign board confirmation / 2026")}</p>
          <h1 id="province-page-title">
            {t("Distribution Partner")}
            <br />
            {t("Sign Board List")}
          </h1>
          <p className="province-page__hero-description">
            {t(provinceProfile.projectFocus)}. {t("Review sign board status, location, responsible sales representative, and map link for this province.")}
          </p>
          <span className="province-page__province-tag">
            {t(provinceProfile.name)} · {t(provinceProfile.projectType)}
          </span>
        </div>
      </section>

      {/* The representative cards summarize who manages the partner records. */}
      <section className="province-page__section province-page__section--representatives">
        <div className="province-page__container">
          <p className="province-page__eyebrow">{t("Sales representatives")}</p>
          <h2>{t("Who covers which partners")}</h2>
          <div className="province-page__representative-grid">
            <article className="province-page__representative-card">
              <span className="province-page__avatar">L</span>
              <div>
                <h3>Long Sara</h3>
                <p>L-Sara</p>
              </div>
              <strong>17</strong>
              <span>{t("sign board partners · 10 depots")}</span>
              <small>{t(provinceName)} · Meanchey · Dokor</small>
            </article>
            <article className="province-page__representative-card">
              <span className="province-page__avatar">C</span>
              <div>
                <h3>Choeurn Veasna</h3>
                <p>C-Veasna</p>
              </div>
              <strong>10</strong>
              <span>{t("sign board partners · 10 depots")}</span>
              <small>{t(provinceName)} · Chamkar Morn · Kandal</small>
            </article>
            <article className="province-page__representative-card">
              <span className="province-page__avatar">S</span>
              <div>
                <h3>San Sothea</h3>
                <p>S-Sothea</p>
              </div>
              <strong>13</strong>
              <span>{t("sign board partners · 10 depots")}</span>
              <small>{t(provinceName)} · Russey Keo · Prey Veng</small>
            </article>
          </div>
        </div>
      </section>

      {/* The partner section provides the same searchable status view for every province. */}
      <section className="province-page__section province-page__section--partners">
        <div className="province-page__container">
          <p className="province-page__eyebrow">{t("Partner list / sign board status")}</p>
          <div className="province-page__partners-heading">
            <div>
              <h2>{t("All")} {t(provinceName)} {t("Distribution Partners")}</h2>
              <p>{t("Review sign-board status and contact coverage for this province.")}</p>
            </div>
            <Link className="province-page__back-link" to="/distribution">
              {t("All locations")} <span aria-hidden="true">→</span>
            </Link>
          </div>

          <div className="province-page__filters" aria-label={t("Filter distribution partners")}>
            {filterOptions.map((filter) => (
              <button
                className={`province-page__filter province-page__filter--${filter.id}${activeFilter === filter.id ? " is-active" : ""}`}
                key={filter.id}
                type="button"
                aria-pressed={activeFilter === filter.id}
                onClick={() => setActiveFilter(filter.id)}
              >
                {t(filter.label)} <span>{countForFilter(provinceRecords, filter.id)}</span>
              </button>
            ))}
          </div>

          <div className="province-page__partner-grid">
            {paginatedRecords.map((record) => (
              <article className="province-page__partner-card" key={record.id}>
                <div className="province-page__partner-card-topline">
                  <small>#{record.id}</small>
                  <span className={`province-page__status province-page__status--${record.status}`}>
                    {t(record.statusLabel)}
                  </span>
                </div>
                <div className="province-page__photo-placeholder">
                  <img
                    src={record.image}
                    alt={`${record.name} sign board`}
                    loading="lazy"
                    onError={hideBrokenImage}
                  />
                  <span>Sign board photo</span>
                </div>
                <h3>{record.name}</h3>
                <small className="province-page__project-type">{t(record.projectType)}</small>
                <strong>{record.representative}</strong>
                <p>{t(formatPartnerAddress(record))}</p>
                <Link className="province-page__detail-link" to={`/province/${record.provinceSlug}/partner/${record.id}`}>
                  {t("View on detail")} <span aria-hidden="true">→</span>
                </Link>
              </article>
            ))}
          </div>

          {pageCount > 1 && (
            <nav className="province-page__pagination" aria-label={`${provinceProfile.name} partner pages`}>
              <button
                type="button"
                className="province-page__pagination-button"
                disabled={safePage === 1}
                onClick={() => goToPage(safePage - 1)}
              >
                {t("Previous")}
              </button>
              <div className="province-page__pagination-pages">
                {Array.from({ length: pageCount }, (_, index) => index + 1).map((page) => (
                  <button
                    type="button"
                    className={`province-page__pagination-button${safePage === page ? " is-active" : ""}`}
                    aria-current={safePage === page ? "page" : undefined}
                    key={page}
                    onClick={() => goToPage(page)}
                  >
                    {page}
                  </button>
                ))}
              </div>
              <button
                type="button"
                className="province-page__pagination-button"
                disabled={safePage === pageCount}
                onClick={() => goToPage(safePage + 1)}
              >
                {t("Next")}
              </button>
              <span className="province-page__pagination-status">
                {t("Page")} {safePage} {t("of")} {pageCount}
              </span>
            </nav>
          )}
        </div>
      </section>
    </main>
  );
};

export default ProvincePage;
