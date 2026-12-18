// Import the state helper and shared route links used by the detail page.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  fetchAllProvinceRecords,
  fetchProvinceRecords,
  formatPartnerAddress,
  getProvinceProfile,
  getProvinceRecords,
  projectImages,
  toProvinceSlug,
} from "./provinceData";
import { useLanguage } from "../components/LanguageContext";
import "./DetailProvince.css";

// Turn a route slug into a readable province label when no label is supplied.
const formatProvinceName = (provinceSlug) => provinceSlug
  .split("-")
  .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
  .join(" ");

// Hide a remote image and reveal the built-in placeholder when the URL fails.
const hideBrokenImage = (event) => {
  event.currentTarget.style.display = "none";
  event.currentTarget.parentElement.classList.add("is-fallback");
};

// DetailProvince renders one sign-board partner and its supporting information.
const DetailProvince = ({ provinceName, provinceSlug, partnerId }) => {
  const { translateText: t } = useLanguage();
  // Resolve the route first so every province detail page gets its own project data.
  const resolvedProvinceSlug = provinceSlug || toProvinceSlug(provinceName || "province");
  const provinceProfile = getProvinceProfile(resolvedProvinceSlug);
  const fallbackProvinceRecords = getProvinceRecords(resolvedProvinceSlug);
  const [provinceRecords, setProvinceRecords] = useState(fallbackProvinceRecords);
  const [allPartnerRecords, setAllPartnerRecords] = useState([]);

  // Read the published partner record created in the dashboard so map fields stay current.
  useEffect(() => {
    const controller = new AbortController();

    fetchProvinceRecords(resolvedProvinceSlug, { signal: controller.signal })
      .then(setProvinceRecords)
      .catch((error) => {
        if (error.name !== "AbortError") console.warn("Unable to load province partner detail.", error);
      });

    return () => controller.abort();
  }, [fallbackProvinceRecords, resolvedProvinceSlug]);

  // Load representative projects across provinces for the related-project section.
  useEffect(() => {
    const controller = new AbortController();

    fetchAllProvinceRecords({ signal: controller.signal })
      .then(setAllPartnerRecords)
      .catch((error) => {
        if (error.name !== "AbortError") console.warn("Unable to load related province projects.", error);
      });

    return () => controller.abort();
  }, []);

  // Find the selected partner; the first record keeps the page usable for an old URL.
  const selectedPartner = provinceRecords.find((record) => (
    [record.id, record.backendId, record.partnerCode]
      .some((value) => String(value) === String(partnerId))
  )) || provinceRecords[0] || fallbackProvinceRecords[0];
  const resolvedProvinceName = provinceProfile.name || provinceName || formatProvinceName(provinceSlug);
  const selectedProvinceSlug = toProvinceSlug(resolvedProvinceName);
  const partnerStatus = t(selectedPartner.statusLabel);
  const partnerAddress = formatPartnerAddress(selectedPartner);
  const hasCoordinates = Number.isFinite(selectedPartner.latitude) && Number.isFinite(selectedPartner.longitude);
  const mapQuery = hasCoordinates
    ? `${selectedPartner.latitude},${selectedPartner.longitude}`
    : `${partnerAddress}, Cambodia`;
  const mapEmbedUrl = `https://www.google.com/maps?q=${encodeURIComponent(mapQuery)}&z=${hasCoordinates ? 17 : 11}&output=embed`;
  const mapExternalUrl = selectedPartner.mapUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}`;
  const detailImages = (selectedPartner.isBackendRecord
    ? [selectedPartner.image, ...(selectedPartner.galleryImages || [])]
    : [selectedPartner.image, ...projectImages])
    .filter((image, index, images) => image && images.indexOf(image) === index)
    .slice(0, 4);
  const [gallerySelection, setGallerySelection] = useState({ partnerId, imageIndex: 0 });
  const activeImageIndex = gallerySelection.partnerId === partnerId
    ? gallerySelection.imageIndex
    : 0;

  const activeImage = detailImages[activeImageIndex] || detailImages[0];

  // Switch the selected image while keeping a route change on the first image.
  const selectImage = (imageIndex) => {
    setGallerySelection({ partnerId, imageIndex });
  };

  // Move through the gallery in a loop so the last image links back to the first.
  const moveImage = (step) => {
    const nextIndex = (activeImageIndex + step + detailImages.length) % detailImages.length;
    selectImage(nextIndex);
  };

  // Show other records assigned to the same sales representative below the map.
  const relatedRecords = allPartnerRecords.length ? allPartnerRecords : provinceRecords;
  const otherPartners = relatedRecords
    .filter((record) => record.representative === selectedPartner.representative)
    .filter((record) => selectedPartner.backendId
      ? record.backendId !== selectedPartner.backendId
      : !(record.provinceSlug === selectedPartner.provinceSlug && record.id === selectedPartner.id))
    .slice(0, 6);

  return (
    <main className="province-detail-page">
      {/* The detail header identifies the selected partner and provides a return path. */}
      <header className="province-detail-page__header">
        <div className="province-detail-page__container province-detail-page__header-inner">
          <p className="province-detail-page__breadcrumb">
            {t("Distribution Partner")} <span>/</span> {t("Sign Board List")} <span>/</span> #{selectedPartner.id}
          </p>
          <div className="province-detail-page__title-row">
            <div>
              <div className="province-detail-page__title-line">
                <h1>{selectedPartner.name}</h1>
                <span className={`province-detail-page__status province-detail-page__status--${selectedPartner.status}`}>
                  {partnerStatus}
                </span>
              </div>
              <p>
                {t(selectedPartner.projectType)}&nbsp; · &nbsp;{t("Sales rep")}: {selectedPartner.representative}
              </p>
            </div>
            <Link className="province-detail-page__back-link" to={`/province/${selectedProvinceSlug}`}>
              {t("Back to list")}
            </Link>
          </div>
        </div>
      </header>

      {/* The photo and information columns form the main partner detail process. */}
      <section className="province-detail-page__section province-detail-page__section--photos">
        <div className="province-detail-page__container province-detail-page__photo-layout">
          <div>
            <p className="province-detail-page__eyebrow">{t("Sign board photos")}</p>
            <div className="province-detail-page__main-photo">
              <img src={activeImage} alt={`${selectedPartner.name} selected sign board`} onError={hideBrokenImage} />
              <span>{t("Main sign board photo")}</span>
              <button
                className="province-detail-page__gallery-arrow province-detail-page__gallery-arrow--previous"
                type="button"
                aria-label="Show previous project image"
                onClick={() => moveImage(-1)}
              >
                ←
              </button>
              <button
                className="province-detail-page__gallery-arrow province-detail-page__gallery-arrow--next"
                type="button"
                aria-label="Show next project image"
                onClick={() => moveImage(1)}
              >
                →
              </button>
            </div>
            <div className="province-detail-page__thumbnail-grid">
              {detailImages.slice(1).map((image, index) => (
                <button
                  className={activeImageIndex === index + 1 ? "is-active" : ""}
                  key={image}
                  type="button"
                  aria-label={`Show ${selectedPartner.name} photo ${index + 1}`}
                  aria-pressed={activeImageIndex === index + 1}
                  onClick={() => selectImage(index + 1)}
                >
                  <img src={image} alt={`${selectedPartner.name} photo ${index + 1}`} onError={hideBrokenImage} />
                  <span>Photo {index + 1}</span>
                </button>
              ))}
            </div>
          </div>

          <aside className="province-detail-page__aside">
            <div className="province-detail-page__details-card">
            <p className="province-detail-page__eyebrow">{t("Partner details")}</p>
              <dl>
                <div><dt>{t("Partner No.")}</dt><dd>#{selectedPartner.id}</dd></div>
                <div><dt>{t("Sales rep")}</dt><dd>{selectedPartner.representative} · Long Sara</dd></div>
                <div><dt>{t("Sign board status")}</dt><dd className="is-green">{partnerStatus}</dd></div>
                <div><dt>{t("Project type")}</dt><dd>{t(selectedPartner.projectType)}</dd></div>
                <div><dt>{t("Date installed")}</dt><dd>{t("Not recorded")}</dd></div>
                <div><dt>{t("Region")}</dt><dd>{t(resolvedProvinceName)} · City center</dd></div>
                <div><dt>{t("Map link")}</dt><dd className="is-green">{t("Province map available")}</dd></div>
              </dl>
            </div>
            <div className="province-detail-page__representative-card">
              <span className="province-detail-page__avatar">{selectedPartner.representative.charAt(0)}</span>
              <div>
                <strong>Long Sara</strong>
                <small>{t("Responsible sales representative · 17 partners")}</small>
              </div>
            </div>
          </aside>
        </div>
      </section>

      {/* The location block keeps the address and future map integration together. */}
      <section className="province-detail-page__section province-detail-page__section--location" id="province-detail-map">
        <div className="province-detail-page__container">
          <p className="province-detail-page__eyebrow">{t("Location")}</p>
          <div className="province-detail-page__location-card">
            <p className="province-detail-page__field-label">{t("Address")}</p>
            <p className="province-detail-page__address">
              {t(partnerAddress)}
            </p>
            <div className="province-detail-page__map-placeholder">
              <iframe
                className="province-detail-page__map-frame"
                title={`${resolvedProvinceName} location map`}
                src={mapEmbedUrl}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
              />
            </div>
            <a
              className="province-detail-page__map-link"
              href={mapExternalUrl}
              target="_blank"
              rel="noreferrer"
            >
              {t("Open in Google Maps")} <span aria-hidden="true">↗</span>
            </a>
          </div>
        </div>
      </section>

      {/* Related partner cards continue the sales-representative workflow. */}
      <section className="province-detail-page__section province-detail-page__section--related">
        <div className="province-detail-page__container">
          <p className="province-detail-page__eyebrow">{t("More from")} {selectedPartner.representative}</p>
          <h2>{t("Other partners of this sales rep")}</h2>
          <div className="province-detail-page__related-grid">
            {otherPartners.map((record) => (
              <article className="province-detail-page__related-card" key={record.id}>
                <div className="province-detail-page__related-topline">
                  <small>#{record.id}</small>
                  <span className={`province-detail-page__status province-detail-page__status--${record.status}`}>
                    {t(record.statusLabel)}
                  </span>
                </div>
                <div className="province-detail-page__related-photo">
                  <img src={record.image} alt={`${record.name} sign board`} loading="lazy" onError={hideBrokenImage} />
                  <span>{t("Sign board photo")}</span>
                </div>
                <h3>{record.name}</h3>
                <strong>{record.representative}</strong>
                <p>{t(formatPartnerAddress(record))}</p>
                <Link to={`/province/${selectedProvinceSlug}/partner/${record.id}`}>
                  {t("View on map")} <span aria-hidden="true">→</span>
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
};

export default DetailProvince
