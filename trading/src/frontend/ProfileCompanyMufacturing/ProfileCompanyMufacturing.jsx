// Render the manufacturing profile, factory gallery, product images, and videos.
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useLanguage } from "../components/LanguageContext";
import "./ProfileCompanyMufacturing.css";

// Static factory facts are mapped into the overview cards.
const factoryFacts = [
  {
    label: "Location",
    value: "Pursat, Cambodia",
    icon: "location",
  },
  {
    label: "Area",
    value: "200,000 m²",
    icon: "area",
  },
  {
    label: "Products",
    value: "MV Switchgear, RMU, MV distribution transformer and capacitor bank",
    icon: "products",
  },
  {
    label: "Keywords",
    value: "Full Industry Chain, Technical Support",
    icon: "keywords",
  },
];

// Images shown in the clickable factory lightbox gallery.
const factoryImages = [
  {
    src: "/factory/factory-front-aerial.jpg",
    alt: "Aerial view of the SchneiTec CHINT factory",
    altKey: "factory.imageAlt.aerial",
  },
  {
    src: "/factory/factory-front.jpg",
    alt: "Front view of the SchneiTec CHINT factory",
    altKey: "factory.imageAlt.front",
  },
  {
    src: "/factory/factory-aerial.jpg",
    alt: "SchneiTec CHINT factory and surrounding site",
    altKey: "factory.imageAlt.site",
  },
];

// Product images shown below the factory overview.
const factoryProductImages = [
  {
    src: "/factory/all-mv-v1.png",
    alt: "Medium-voltage product range",
    altKey: "factory.productAlt.range",
  },
  {
    src: "/factory/all-mv.png",
    alt: "Medium-voltage switchgear and equipment",
    altKey: "factory.productAlt.equipment",
  },
];

// Use one ordered list so intro, gallery, and product images share the same viewer.
const factoryLightboxImages = [...factoryImages, ...factoryProductImages];

// Serve the actual Git LFS media objects directly so deployments that copy LFS
// pointer files into the public folder still load the video binaries.
const factoryVideoBaseUrl = "https://media.githubusercontent.com/media/RoeunVathana/Project-Trading/main/trading/public/factory";
const factoryVideos = [
  {
    src: `${factoryVideoBaseUrl}/electrical-panel-v4.mp4`,
    title: "Electrical panel production",
    titleKey: "factory.video.electricalPanel",
  },
  {
    src: `${factoryVideoBaseUrl}/factory-7.mp4`,
    title: "Factory production and facilities",
    titleKey: "factory.video.facilities",
  },
];

// Select the small SVG icon that matches each factory fact type.
const FactoryFactIcon = ({ type }) => {
  if (type === "location") {
    return (
      <svg viewBox="0 0 48 48" role="img" aria-hidden="true">
        <path d="M24 42s12-11.2 12-22A12 12 0 1 0 12 20c0 10.8 12 22 12 22Z" />
        <circle cx="24" cy="19" r="4" />
        <path d="M8 36c4 3 10 4.5 16 4.5S36 39 40 36" />
      </svg>
    );
  }

  if (type === "area") {
    return (
      <svg viewBox="0 0 48 48" role="img" aria-hidden="true">
        <path d="m8 13 12-6 12 6 8-4v26l-12 6-12-6-8 4V13Z" />
        <path d="M20 7v26M32 13v28" />
        <path d="m13 17 5-2m16 7 5-2" />
      </svg>
    );
  }

  if (type === "products") {
    return (
      <svg viewBox="0 0 48 48" role="img" aria-hidden="true">
        <path d="m24 7 14 8v16l-14 9-14-9V15l14-8Z" />
        <path d="m10 15 14 9 14-9M24 24v16" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 48 48" role="img" aria-hidden="true">
      <path d="M24 39c-8-5-14-12-14-20 0-6 4-10 9-10 3 0 5 1 5 4 0-3 2-4 5-4 5 0 9 4 9 10 0 8-6 15-14 20Z" />
      <path d="M24 35c0-8-3-14-9-19M24 35c0-7 4-13 10-18M24 26c-3-3-6-4-9-4M24 24c3-3 6-4 9-4" />
    </svg>
  );
};

// ProfileCompanyMufacturing renders or coordinates this feature's reusable process.
const ProfileCompanyMufacturing = () => {
  // Use the shared language state so every factory-page label updates immediately.
  const { translate: t } = useLanguage();
  // Store the selected gallery index; null means that the lightbox is closed.
  const [activeImage, setActiveImage] = useState(null);
  // Track the navigation direction so the next image can slide in naturally.
  const [lightboxDirection, setLightboxDirection] = useState("next");
  // Keep a per-video error state so one unsupported file does not break the whole page.
  const [videoErrors, setVideoErrors] = useState({});

  // Lock page scrolling and support Escape/arrow-key controls while the lightbox is open.
  useEffect(() => {
    if (activeImage === null) return undefined;

    const handleLightboxKey = (event) => {
      if (event.key === "Escape") {
        setActiveImage(null);
        return;
      }

      if (event.key === "ArrowLeft") {
        setLightboxDirection("previous");
        setActiveImage((current) => (current - 1 + factoryLightboxImages.length) % factoryLightboxImages.length);
      }

      if (event.key === "ArrowRight") {
        setLightboxDirection("next");
        setActiveImage((current) => (current + 1) % factoryLightboxImages.length);
      }
    };

    document.addEventListener("keydown", handleLightboxKey);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleLightboxKey);
      document.body.style.overflow = "";
    };
  }, [activeImage]);

  // Move backward through the gallery and wrap at the first image.
  const showPreviousImage = () => {
    setLightboxDirection("previous");
    setActiveImage((current) => (current - 1 + factoryLightboxImages.length) % factoryLightboxImages.length);
  };

  // Move forward through the gallery and wrap at the last image.
  const showNextImage = () => {
    setLightboxDirection("next");
    setActiveImage((current) => (current + 1) % factoryLightboxImages.length);
  };

  // Open any factory image and start the viewer animation from the right.
  const openImage = (index) => {
    setLightboxDirection("next");
    setActiveImage(index);
  };

  return (
    <>
      <main className="factory-profile-page">
      {/* Hero identifies the factory profile page. */}
      <section className="factory-hero" aria-labelledby="factory-title">
        <img
          className="factory-hero__image"
          src="/factory/factory-front.jpg"
          alt={t("factory.imageAlt.entrance", "SchneiTec CHINT factory entrance")}
        />
        <div className="factory-hero__overlay" aria-hidden="true" />
        <div className="factory-profile-container factory-hero__inner">
          <h1 id="factory-title">{t("factory.title", "SchneiTec CHINT Factory")}</h1>
        </div>
      </section>

      <div className="factory-profile-container">
        {/* Breadcrumb gives the user a route back to the public company pages. */}
        <nav className="factory-breadcrumb" aria-label={t("factory.breadcrumb", "Breadcrumb")}>
          <a href="/" className="factory-breadcrumb__home" aria-label={t("nav.home", "Home")}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1V10Z" /></svg>
          </a>
          <span aria-hidden="true">›</span>
          <a href="/about">{t("nav.about", "About Us")}</a>
          <span aria-hidden="true">›</span>
          <span>{t("factory.breadcrumbFactory", "Factory")}</span>
          <span aria-hidden="true">›</span>
          <span>{t("factory.breadcrumbPanels", "MV and LV Panel Factories")}</span>
          <span aria-hidden="true">›</span>
          <strong>{t("factory.title", "SchneiTec CHINT Factory")}</strong>
        </nav>

        {/* Intro explains the factory purpose, vision, and mission. */}
        <section className="factory-intro" aria-label={t("factory.overview", "Factory overview")}>
          <div className="factory-intro__grid">
            <div className="factory-intro__copy">
              <p>{t("factory.intro", "SchneiTec CHINT Co., LTD was founded in March 2021, which is a Joint Venture company that under SchneiTec Group and CHINT Group respectively. The factory is built to focus on MV Products, gradually realize the design ability, local manufacturing ability, installation and after sales ability, and cultivate the local sales, management and technical team.")}</p>
              <p><strong>{t("factory.visionLabel", "Vision:")}</strong> {t("factory.vision", "To provide the safer, green, convenient and efficient for Cambodia energy.")}</p>
              <p><strong>{t("factory.missionLabel", "Mission:")}</strong> {t("factory.mission", "To become the strategic partner with EDC (Electricite Du Cambodge) and become the market leader in Cambodian power industry.")}</p>
            </div>
            <button
              className="factory-intro__image factory-image-button"
              type="button"
              onClick={() => openImage(0)}
              aria-haspopup="dialog"
              aria-expanded={activeImage === 0}
              aria-label={t("factory.openOverviewImage", "Open factory overview image")}
            >
              <img src="/factory/factory-front-aerial.jpg" alt={t("factory.imageAlt.aerial", "Aerial view of the SchneiTec CHINT factory")} loading="lazy" decoding="async" />
            </button>
          </div>
        </section>

        {/* Factory facts are generated from the data array above. */}
        <section className="factory-facts" aria-labelledby="factory-facts-title">
          <h2 id="factory-facts-title">{t("factory.factsTitle", "Explore our factories")}</h2>
          <div className="factory-facts__grid">
            {factoryFacts.map((fact) => (
              <article className="factory-fact-card" key={fact.label}>
                <div className="factory-fact-card__icon"><FactoryFactIcon type={fact.icon} /></div>
                <h3>{t(`factory.fact.${fact.icon}.label`, fact.label)}</h3>
                <p>{t(`factory.fact.${fact.icon}.value`, fact.value)}</p>
              </article>
            ))}
          </div>
        </section>

        {/* Clicking a gallery item opens the selected image in the lightbox. */}
        <section className="factory-gallery" id="factory-images" aria-labelledby="factory-gallery-title">
          <h2 id="factory-gallery-title">{t("factory.galleryTitle", "Factory Image")}</h2>
          <div className="factory-gallery__grid">
            {factoryImages.map((image, index) => (
              <button
                className="factory-gallery__item"
                type="button"
                key={image.src}
                onClick={() => openImage(index)}
                aria-haspopup="dialog"
                aria-expanded={activeImage === index}
                aria-label={`${t("factory.openImage", "Open factory image")} ${index + 1}`}
              >
                <img src={image.src} alt={t(image.altKey, image.alt)} loading="lazy" decoding="async" />
              </button>
            ))}
          </div>
        </section>

        {/* Product images are presentation-only and do not change page state. */}
        <section className="factory-products" aria-labelledby="factory-products-title">
          <h2 id="factory-products-title">{t("factory.productsTitle", "MV Products")}</h2>
          <div className="factory-products__grid">
            {factoryProductImages.map((image, index) => (
              <button
                className="factory-product-card factory-image-button"
                type="button"
                key={image.src}
                onClick={() => openImage(factoryImages.length + index)}
                aria-haspopup="dialog"
                aria-expanded={activeImage === factoryImages.length + index}
                aria-label={`${t("factory.openImage", "Open factory image")}: ${t(image.altKey, image.alt)}`}
              >
                <img src={image.src} alt={t(image.altKey, image.alt)} loading="lazy" decoding="async" />
              </button>
            ))}
          </div>
        </section>

        {/* Videos use native controls so playback remains accessible. */}
        <section className="factory-videos" aria-labelledby="factory-videos-title">
          <h2 id="factory-videos-title">{t("factory.videosTitle", "Factory Videos")}</h2>
          <div className="factory-videos__grid">
            {factoryVideos.map((video) => (
              <figure className="factory-video-card" key={video.src}>
                {videoErrors[video.src] ? (
                  <div className="factory-video-fallback" role="status">
                    <p>{t("factory.videoUnsupported", "This video cannot play in the current browser.")}</p>
                    <a href={video.src} target="_blank" rel="noreferrer">{t("factory.openVideo", "Open video directly")}</a>
                  </div>
                ) : (
                  <video
                    controls
                    playsInline
                    preload="metadata"
                    poster="/factory/factory-front.jpg"
                    onError={() => setVideoErrors((current) => ({ ...current, [video.src]: true }))}
                  >
                    <source src={video.src} type="video/mp4" />
                    {t("factory.videoTagUnsupported", "Your browser does not support the video tag.")}
                  </video>
                )}
                <figcaption>{t(video.titleKey, video.title)}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      </div>

      {/* The lightbox is mounted only while an image is selected. */}
      {activeImage !== null && createPortal(
        <div
          className="factory-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={t("factory.imageViewer", "Factory image viewer")}
          onClick={(event) => {
            if (event.target === event.currentTarget) setActiveImage(null);
          }}
        >
          <button className="factory-lightbox__close" type="button" onClick={() => setActiveImage(null)} aria-label={t("factory.closeImageViewer", "Close image viewer")}>×</button>
          <button className="factory-lightbox__arrow factory-lightbox__arrow--left" type="button" onClick={showPreviousImage} aria-label={t("factory.previousImage", "Previous image")}>←</button>
          <img
            key={factoryLightboxImages[activeImage].src}
            className={`factory-lightbox__image factory-lightbox__image--${lightboxDirection}`}
            src={factoryLightboxImages[activeImage].src}
            alt={t(factoryLightboxImages[activeImage].altKey, factoryLightboxImages[activeImage].alt)}
            loading="eager"
            decoding="async"
            onClick={(event) => event.stopPropagation()}
          />
          <button className="factory-lightbox__arrow factory-lightbox__arrow--right" type="button" onClick={showNextImage} aria-label={t("factory.nextImage", "Next image")}>→</button>
        </div>,
        document.body,
      )}
      </main>
    </>
  );
};

export default ProfileCompanyMufacturing;
