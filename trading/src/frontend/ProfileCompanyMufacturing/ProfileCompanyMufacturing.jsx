import { useEffect, useState } from "react";
import "./ProfileCompanyMufacturing.css";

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

const factoryImages = [
  {
    src: "/factory/factory-front-aerial.jpg",
    alt: "Aerial view of the SchneiTec CHINT factory",
  },
  {
    src: "/factory/factory-front.jpg",
    alt: "Front view of the SchneiTec CHINT factory",
  },
  {
    src: "/factory/factory-aerial.jpg",
    alt: "SchneiTec CHINT factory and surrounding site",
  },
];

const factoryProductImages = [
  { src: "/factory/all-mv-v1.png", alt: "Medium-voltage product range" },
  { src: "/factory/all-mv.png", alt: "Medium-voltage switchgear and equipment" },
];

const factoryVideos = [
  { src: "/factory/electrical-panel-v4.mp4", title: "Electrical panel production" },
  { src: "/factory/factory-7.mp4", title: "Factory production and facilities" },
];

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

const ProfileCompanyMufacturing = () => {
  const [activeImage, setActiveImage] = useState(null);

  useEffect(() => {
    if (activeImage === null) return undefined;

    const closeWithEscape = (event) => {
      if (event.key === "Escape") setActiveImage(null);
    };

    document.addEventListener("keydown", closeWithEscape);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", closeWithEscape);
      document.body.style.overflow = "";
    };
  }, [activeImage]);

  const showPreviousImage = () => {
    setActiveImage((current) => (current - 1 + factoryImages.length) % factoryImages.length);
  };

  const showNextImage = () => {
    setActiveImage((current) => (current + 1) % factoryImages.length);
  };

  return (
    <main className="factory-profile-page">
      <section className="factory-hero" aria-labelledby="factory-title">
        <img
          className="factory-hero__image"
          src="/factory/factory-front.jpg"
          alt="SchneiTec CHINT factory entrance"
        />
        <div className="factory-hero__overlay" aria-hidden="true" />
        <div className="factory-profile-container factory-hero__inner">
          <h1 id="factory-title">SchneiTec CHINT Factory</h1>
        </div>
      </section>

      <div className="factory-profile-container">
        <nav className="factory-breadcrumb" aria-label="Breadcrumb">
          <a href="/" className="factory-breadcrumb__home" aria-label="Home">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1V10Z" /></svg>
          </a>
          <span aria-hidden="true">›</span>
          <a href="/about">About Us</a>
          <span aria-hidden="true">›</span>
          <span>Factory</span>
          <span aria-hidden="true">›</span>
          <span>MV and LV Panel Factories</span>
          <span aria-hidden="true">›</span>
          <strong>SchneiTec CHINT Factory</strong>
        </nav>

        <section className="factory-intro" aria-label="Factory overview">
          <div className="factory-intro__grid">
            <div className="factory-intro__copy">
              <p>
                SchneiTec CHINT Co., LTD was founded in March 2021, which is a Joint Venture company that under SchneiTec Group and CHINT Group respectively. The factory is built to focus on MV Products, gradually realize the design ability, local manufacturing ability, installation and after sales ability, and cultivate the local sales, management and technical team.
              </p>
              <p><strong>Vision:</strong> To provide the safer, green, convenient and efficient for Cambodia energy.</p>
              <p><strong>Mission:</strong> To become the strategic partner with EDC (Electricite Du Cambodge) and become the market leader in Cambodian power industry.</p>
            </div>
            <figure className="factory-intro__image">
              <img src="/factory/factory-front-aerial.jpg" alt="SchneiTec CHINT manufacturing facility" />
            </figure>
          </div>
        </section>

        <section className="factory-facts" aria-labelledby="factory-facts-title">
          <h2 id="factory-facts-title">Explore our factories</h2>
          <div className="factory-facts__grid">
            {factoryFacts.map((fact) => (
              <article className="factory-fact-card" key={fact.label}>
                <div className="factory-fact-card__icon"><FactoryFactIcon type={fact.icon} /></div>
                <h3>{fact.label}</h3>
                <p>{fact.value}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="factory-gallery" id="factory-images" aria-labelledby="factory-gallery-title">
          <h2 id="factory-gallery-title">Factory Image</h2>
          <div className="factory-gallery__grid">
            {factoryImages.map((image, index) => (
              <button
                className="factory-gallery__item"
                type="button"
                key={image.src}
                onClick={() => setActiveImage(index)}
                aria-label={`Open factory image ${index + 1}`}
              >
                <img src={image.src} alt={image.alt} />
              </button>
            ))}
          </div>
        </section>

        <section className="factory-products" aria-labelledby="factory-products-title">
          <h2 id="factory-products-title">MV Products</h2>
          <div className="factory-products__grid">
            {factoryProductImages.map((image) => (
              <figure className="factory-product-card" key={image.src}>
                <img src={image.src} alt={image.alt} />
              </figure>
            ))}
          </div>
        </section>

        <section className="factory-videos" aria-labelledby="factory-videos-title">
          <h2 id="factory-videos-title">Factory Videos</h2>
          <div className="factory-videos__grid">
            {factoryVideos.map((video) => (
              <figure className="factory-video-card" key={video.src}>
                <video controls preload="metadata" poster="/factory/factory-front.jpg">
                  <source src={video.src} type="video/mp4" />
                  Your browser does not support the video tag.
                </video>
                <figcaption>{video.title}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      </div>

      {activeImage !== null && (
        <div
          className="factory-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label="Factory image viewer"
          onClick={(event) => {
            if (event.target === event.currentTarget) setActiveImage(null);
          }}
        >
          <button className="factory-lightbox__close" type="button" onClick={() => setActiveImage(null)} aria-label="Close image viewer">×</button>
          <button className="factory-lightbox__arrow factory-lightbox__arrow--left" type="button" onClick={showPreviousImage} aria-label="Previous image">←</button>
          <img src={factoryImages[activeImage].src} alt={factoryImages[activeImage].alt} />
          <button className="factory-lightbox__arrow factory-lightbox__arrow--right" type="button" onClick={showNextImage} aria-label="Next image">→</button>
        </div>
      )}
    </main>
  );
};

export default ProfileCompanyMufacturing;
