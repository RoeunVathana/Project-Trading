// Load one CHINT product and manage its gallery/specification state.
import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import DataProduct from "./DataProduct";
import { fetchCachedJson } from "../apiCache";
import {
  formatSpecificationSection,
  groupSpecificationEntries,
  splitSpecificationValue,
  toSpecificationEntries,
} from "./specificationUtils";
import "./style/ProductDetail.css";

const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:3000"
).replace(/\/$/, "");

// toMediaUrl converts or prepares input for the next process step.
const toMediaUrl = (path) => {
  if (!path) return "";
  if (/^https?:\/\//i.test(path)) return path;
  return `${API_BASE_URL}${path.startsWith("/") ? "" : "/"}${path}`;
};

// formatFileSize converts or prepares input for the next process step.
const formatFileSize = (bytes) => {
  const size = Number(bytes);
  if (!Number.isFinite(size) || size < 0) return "—";
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)}KB`;
  return `${(size / (1024 * 1024)).toFixed(2)}MB`;
};

// formatReleaseTime converts or prepares input for the next process step.
const formatReleaseTime = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toISOString().slice(0, 10);
};

// deduplicateSpecificationEntries renders or coordinates this feature's reusable process.
const deduplicateSpecificationEntries = (entries) => {
  const uniqueEntries = new Map();
  entries.forEach((entry) => {
    const key = JSON.stringify([entry.section, entry.label, entry.value].map((cell) =>
      String(cell ?? "").trim().replace(/\s+/g, " ").toLowerCase(),
    ));
    if (!uniqueEntries.has(key)) uniqueEntries.set(key, entry);
  });
  return [...uniqueEntries.values()];
};

const INFO_TABS = [
  ["overview", "Overview"],
  ["catalog", "Catalog"],
  ["manual", "Manual"],
  ["certificate", "Certificate"],
  ["drawing", "Drawing"],
  ["video", "Video"],
];

const SIMILAR_PRODUCTS_PER_SLIDE = 4;

// normalizeApiProduct converts or prepares input for the next process step.
const normalizeApiProduct = (machine) => {
  const image = toMediaUrl(machine.image);
  const gallery = Array.isArray(machine.gallery)
    ? machine.gallery
        .map((item) => (typeof item === "string" ? item : item?.imageUrl))
        .map(toMediaUrl)
        .filter(Boolean)
    : [];
  const specificationEntries = toSpecificationEntries(machine.specs);
  const pdfs = Array.isArray(machine.pdfs)
    ? machine.pdfs
        .map((pdf) => {
          if (typeof pdf === "string") {
            return { filePath: toMediaUrl(pdf) };
          }

          return {
            ...pdf,
            filePath: toMediaUrl(pdf?.filePath),
          };
        })
        .filter((pdf) => pdf.filePath)
    : [];
  const specs = specificationEntries
    .map((entry) => [entry.label || entry.section, entry.value])
    .filter(([, value]) => value);

  return {
    ...machine,
    image,
    video: toMediaUrl(machine.video),
    gallery: [...new Set([image, ...gallery].filter(Boolean))],
    category: machine.category?.name || "UNCATEGORIZED",
    pdfs,
    specificationRows: specificationEntries,
    specificationEntries,
    specs,
  };
};

// ProductDetail renders or coordinates this feature's reusable process.
const ProductDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const routeProduct = location.state?.product;

  const [apiProduct, setApiProduct] = useState(null);
  const [apiStatus, setApiStatus] = useState("loading");
  const [activeInfoTab, setActiveInfoTab] = useState(() => {
    const requestedTab = location.state?.initialTab;
    return INFO_TABS.some(([tabKey]) => tabKey === requestedTab)
      ? requestedTab
      : "overview";
  });
  const [similarProducts, setSimilarProducts] = useState([]);
  const [similarPage, setSimilarPage] = useState(0);
  const [similarSlideDirection, setSimilarSlideDirection] = useState("next");
  const viewRequestRef = useRef("");

  useEffect(() => {
    if (!id || viewRequestRef.current === id) return undefined;
    viewRequestRef.current = id;

    const viewStorageKey = `efs-machine-view-${id}`;
    let shouldRecordView = true;

    try {
      const lastViewAt = Number(
        window.sessionStorage.getItem(viewStorageKey) || 0,
      );
      shouldRecordView = !lastViewAt || Date.now() - lastViewAt > 2000;
    } catch {
      // Analytics should continue even when browser storage is unavailable.
    }

    if (!shouldRecordView) return undefined;

    fetch(`${API_BASE_URL}/api/machines/${id}/view`, {
      method: "POST",
      keepalive: true,
    })
      .then((response) => {
        if (!response.ok) throw new Error("Unable to record product view.");
        try {
          window.sessionStorage.setItem(viewStorageKey, String(Date.now()));
        } catch {
          // Analytics can still work when browser storage is unavailable.
        }
      })
      .catch((error) => {
        if (error.name !== "AbortError") {
          // View analytics should never prevent customers from reading details.
        }
      });

    return undefined;
  }, [id]);

  useEffect(() => {
    let active = true;

    Promise.allSettled([
      fetchCachedJson(`${API_BASE_URL}/api/machines/${id}`),
      fetchCachedJson(`${API_BASE_URL}/api/machine-specs?machineId=${id}`),
      fetchCachedJson(`${API_BASE_URL}/api/machine-pdfs?machineId=${id}`),
    ])
      .then(([productResult, specificationResult, pdfResult]) => {
        if (!active) return;
        if (productResult.status !== "fulfilled" || !productResult.value?.data) {
          throw productResult.reason || new Error("Unable to load this product.");
        }

        const machine = productResult.value.data;
        const specs = specificationResult.status === "fulfilled" && Array.isArray(specificationResult.value?.data)
          ? specificationResult.value.data
          : Array.isArray(machine.specs) ? machine.specs : [];
        const pdfs = pdfResult.status === "fulfilled" && Array.isArray(pdfResult.value?.data)
          ? pdfResult.value.data
          : [];

        setApiProduct(normalizeApiProduct({ ...machine, specs, pdfs }));
        setApiStatus("ready");
      })
      .catch(() => {
        if (active) setApiStatus("error");
      });

    return () => {
      active = false;
    };
  }, [id]);

  const fallbackProduct = DataProduct.find(
    (item) => String(item.id) === String(id),
  );
  const product =
    apiProduct ||
    routeProduct ||
    (apiStatus === "error" ? fallbackProduct : null);

  const [activeImage, setActiveImage] = useState(product?.image || "");

  const [animationDirection, setAnimationDirection] = useState("next");
  const [zoomPosition, setZoomPosition] = useState({ x: 50, y: 50 });

  useEffect(() => {
    const requestedTab = location.state?.initialTab;
    const nextTab = INFO_TABS.some(([tabKey]) => tabKey === requestedTab)
      ? requestedTab
      : "overview";
    const timer = window.setTimeout(() => setActiveInfoTab(nextTab), 0);

    return () => window.clearTimeout(timer);
  }, [id, location.state?.initialTab]);

  useEffect(() => {
    if (!product?.id) return undefined;

    let active = true;
    const loadSimilarProducts = async () => {
      try {
        // Load the catalog first so the section can still show useful
        // recommendations when this product is the only item in its category.
        const query = new URLSearchParams({ page: "1" });

        const result = await fetchCachedJson(`${API_BASE_URL}/api/machines?${query.toString()}`);
        if (!Array.isArray(result.data)) {
          throw new Error("Unable to load similar products.");
        }

        const uniqueMachines = [...new Map(
          result.data
            .filter((machine) => String(machine.id) !== String(product.id))
            .map((machine) => [machine.id, machine]),
        ).values()];

        const sameCategoryMachines = product.categoryId
          ? uniqueMachines.filter(
              (machine) => String(machine.categoryId) === String(product.categoryId),
            )
          : [];
        const sameCategoryIds = new Set(sameCategoryMachines.map((machine) => machine.id));
        const orderedMachines = [
          ...sameCategoryMachines,
          ...uniqueMachines.filter((machine) => !sameCategoryIds.has(machine.id)),
        ];
        const normalizedMachines = orderedMachines.map(normalizeApiProduct);
        const existingIds = new Set(normalizedMachines.map((machine) => String(machine.id)));
        const fallbackProducts = DataProduct
          .filter(
            (machine) =>
              String(machine.id) !== String(product.id) &&
              !existingIds.has(String(machine.id)),
          )
          .slice(
            0,
            Math.max(
              0,
              SIMILAR_PRODUCTS_PER_SLIDE * 3 - normalizedMachines.length,
            ),
          )
          .map(normalizeApiProduct);

        if (active) setSimilarProducts([...normalizedMachines, ...fallbackProducts]);
      } catch {
        if (active) {
          setSimilarProducts(
            DataProduct
              .filter((machine) => String(machine.id) !== String(product.id))
              .slice(0, SIMILAR_PRODUCTS_PER_SLIDE)
              .map(normalizeApiProduct),
          );
        }
      }
    };

    loadSimilarProducts();

    return () => {
      active = false;
    };
  }, [product?.categoryId, product?.id]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSimilarPage(0);
      setSimilarSlideDirection("next");
    }, 0);

    return () => window.clearTimeout(timer);
  }, [product?.id]);

  const similarPageCount = Math.max(
    1,
    Math.ceil(similarProducts.length / SIMILAR_PRODUCTS_PER_SLIDE),
  );

  useEffect(() => {
    if (similarPageCount <= 1) return undefined;

    const timer = window.setInterval(() => {
      setSimilarSlideDirection("next");
      setSimilarPage((currentPage) => (currentPage + 1) % similarPageCount);
    }, 10000);

    return () => window.clearInterval(timer);
  }, [similarPageCount]);

  const handleImageMouseMove = (event) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - bounds.left) / bounds.width) * 100;
    const y = ((event.clientY - bounds.top) / bounds.height) * 100;

    setZoomPosition({
      x: Math.max(0, Math.min(100, x)),
      y: Math.max(0, Math.min(100, y)),
    });
  };

  /* =========================================
       GALLERY
    ========================================= */

  const gallery = [product?.image, ...(product?.gallery || [])].filter(
    (image, index, images) => image && images.indexOf(image) === index,
  );

  /* =========================================
       RESET IMAGE WHEN PRODUCT CHANGES
    ========================================= */

  useEffect(() => {
    const resetTimer = window.setTimeout(() => {
      setActiveImage(product?.image || "");
      setAnimationDirection("next");
    }, 0);

    return () => window.clearTimeout(resetTimer);
  }, [product]);

  /* =========================================
       PRODUCT NOT FOUND
    ========================================= */

  if (!product && apiStatus === "loading") {
    return (
      <div className="product-detail-loading" role="status">
        Loading product details...
      </div>
    );
  }

  if (!product) {
    return (
      <div className="product-detail-not-found">
        <h1>PRODUCT NOT FOUND</h1>

        <p>The requested industrial machine could not be found.</p>

        <button type="button" onClick={() => navigate("/product")}>
          BACK TO PRODUCTS
        </button>
      </div>
    );
  }

  /* =========================================
       PREVIOUS IMAGE
    ========================================= */

  const handlePreviousImage = () => {
    const currentIndex = gallery.indexOf(activeImage);

    const previousIndex =
      currentIndex <= 0 ? gallery.length - 1 : currentIndex - 1;

    setAnimationDirection("prev");

    setActiveImage(gallery[previousIndex]);
  };

  /* =========================================
       NEXT IMAGE
    ========================================= */

  const handleNextImage = () => {
    const currentIndex = gallery.indexOf(activeImage);

    const nextIndex = currentIndex >= gallery.length - 1 ? 0 : currentIndex + 1;

    setAnimationDirection("next");

    setActiveImage(gallery[nextIndex]);
  };

  /* =========================================
       THUMBNAIL
    ========================================= */

  const handleThumbnailClick = (image) => {
    const currentIndex = gallery.indexOf(activeImage);

    const newIndex = gallery.indexOf(image);

    setAnimationDirection(newIndex > currentIndex ? "next" : "prev");

    setActiveImage(image);
  };

  const displaySpecificationEntries = product.specificationEntries?.length
    ? product.specificationEntries
    : product.specificationRows?.length
      ? product.specificationRows
      : (product.specs || []).map(([label, value], index) => ({
          id: `fallback-${index}`,
          section: "Electrical and Control Characteristics",
          label,
          value,
          sortOrder: index,
        }));
  const groupedSpecificationEntries = groupSpecificationEntries(
    displaySpecificationEntries,
  );
  const overviewSections = groupedSpecificationEntries.map((section) => ({
    title: section.title,
    items: section.items.flatMap((entry) => {
      return splitSpecificationValue(entry.value)
        .map((value) => ({ label: entry.label, value }));
    }),
  }));
  const tableSpecificationEntries = deduplicateSpecificationEntries(
    displaySpecificationEntries.flatMap((entry, entryIndex) =>
      splitSpecificationValue(entry.value).map((value, valueIndex) => {
        const separatorIndex = entry.label ? -1 : value.indexOf(":");
        const hasInlineLabel = separatorIndex > 0 && separatorIndex < value.length - 1;
        return {
          ...entry,
          id: `${entry.id || entryIndex}-${valueIndex}`,
          section: formatSpecificationSection(entry.section),
          label: entry.label || (hasInlineLabel ? value.slice(0, separatorIndex).trim() : ""),
          value: hasInlineLabel ? value.slice(separatorIndex + 1).trim() : value,
        };
      }),
    ),
  );
  const productDocuments = Array.isArray(product.pdfs) ? product.pdfs : [];
  const visibleDocuments =
    activeInfoTab === "catalog"
      ? productDocuments
      : productDocuments.filter((document) =>
          String(document.fileName || "")
            .toLowerCase()
            .includes(activeInfoTab),
        );
  const safeSimilarPage = similarPageCount > 0
    ? similarPage % similarPageCount
    : 0;
  const visibleSimilarProducts = similarProducts.length > SIMILAR_PRODUCTS_PER_SLIDE
    ? Array.from(
        { length: Math.min(SIMILAR_PRODUCTS_PER_SLIDE, similarProducts.length) },
        (_, index) => (
          similarProducts[
            (safeSimilarPage * SIMILAR_PRODUCTS_PER_SLIDE + index) % similarProducts.length
          ]
        ),
      )
    : similarProducts;

  return (
    <div className="product-detail-page">
      {/* =========================================
                BREADCRUMB
            ========================================= */}

      <div className="product-detail-breadcrumb">
        <button type="button" onClick={() => navigate("/")}>
          Home
        </button>

        <span>›</span>

        <button type="button" onClick={() => navigate("/product")}>
          Low Voltage Electrical
        </button>

        <span>›</span>

        <span>{product.category}</span>

        <span>›</span>

        <strong>{product.model}</strong>
      </div>

      {/* =========================================
                PRODUCT HERO
            ========================================= */}

      <section className="product-detail-hero">
        {/* =====================================
                    LEFT IMAGE
                ===================================== */}

        <div className="product-detail-gallery">
          <div
            className="product-detail-main-image"
            onMouseMove={handleImageMouseMove}
          >
            <img
              key={`${activeImage}-${animationDirection}`}
              src={activeImage}
              alt={product.name}
              className={`product-main-image-animated ${animationDirection}`}
            />
            <div className="product-detail-image-zoom" aria-hidden="true">
              <img
                src={activeImage}
                alt=""
                style={{
                  transformOrigin: `${zoomPosition.x}% ${zoomPosition.y}%`,
                }}
              />
              <span>IMAGE ZOOM</span>
            </div>
            <span className="product-detail-zoom-hint">Hover to zoom</span>
          </div>

          {/* =================================
                        THUMBNAILS
                    ================================= */}

          <div className="product-detail-thumbnails">
            {/* PREVIOUS */}

            <button
              type="button"
              className="gallery-arrow"
              onClick={handlePreviousImage}
              aria-label="Previous image"
            >
              ‹
            </button>

            {/* THUMBNAILS */}

            <div className="thumbnail-list">
              {gallery.map((image, index) => (
                <button
                  type="button"
                  key={`${image}-${index}`}
                  className={
                    activeImage === image ? "thumbnail active" : "thumbnail"
                  }
                  onClick={() => handleThumbnailClick(image)}
                >
                  <img src={image} alt={`${product.name} ${index + 1}`} />
                </button>
              ))}
            </div>

            {/* NEXT */}

            <button
              type="button"
              className="gallery-arrow"
              onClick={handleNextImage}
              aria-label="Next image"
            >
              ›
            </button>
          </div>
        </div>

        {/* =====================================
                    PRODUCT INFORMATION
                ===================================== */}

        <div className="product-detail-information">
          <div className="product-detail-label">
            <span></span>
            NEXT GENERATION LOW VOLTAGE DISTRIBUTION
          </div>

          <h1>{product.name}</h1>

          {/* TAGS */}

          <div className="product-detail-tags">
            <span>Frame Size up to 6300A</span>

            <span>Breaking Icu 120kA</span>

            <span>LSIG Multi-protection</span>

            <span>IEC/EN 60947-2</span>
          </div>

          {/* DESCRIPTION */}

          <p className="product-detail-description">
            {product.description?.trim() || (
              <>
                Engineered for maximum reliability and versatile performance,
                the {product.name} series offers seamless switchboard
                integration. Featuring advanced LSIG multi-protection trip units
                and multiple mounting options, it delivers superior control for
                complex industrial power distribution systems.
              </>
            )}
          </p>

          {/* FEATURE CARDS */}

          <div className="product-detail-features">
            <div className="detail-feature">
              <strong>630A - 6300A</strong>

              <span>Rated Current (In)</span>
            </div>

            <div className="detail-feature">
              <strong>Up to 120 kA</strong>

              <span>Breaking Capacity</span>
            </div>

            <div className="detail-feature">
              <strong>IEC 60947-2</strong>

              <span>Industry Standard</span>
            </div>
          </div>

          {/* CONTACT */}

          <button
            type="button"
            className="product-detail-contact"
            onClick={() => navigate("/contact")}
          >
            Contact Us
            <span>→</span>
          </button>
        </div>
      </section>

      <section
        className={`product-information ${activeInfoTab === "video" ? "video-information" : ""}`}
        aria-labelledby="product-information-title"
      >
        <div className="product-information-heading">
          <h2 id="product-information-title">
            <span aria-hidden="true" />
            Product Information
          </h2>
        </div>

        <div
          className="product-info-tabs"
          role="tablist"
          aria-label="Product information"
        >
          {INFO_TABS.map(([tabKey, label]) => (
            <button
              type="button"
              role="tab"
              key={tabKey}
              aria-selected={activeInfoTab === tabKey}
              className={activeInfoTab === tabKey ? "active" : ""}
              onClick={() => setActiveInfoTab(tabKey)}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="product-info-content">
          {activeInfoTab === "overview" && (
            <div className="product-info-overview" role="tabpanel">
              <h3>Main Specifications</h3>
              <div className={`product-info-overview-grid ${overviewSections.length ? "" : "is-empty"}`}>
                {overviewSections.length ? (
                  overviewSections.map((section) => (
                    <section className="product-info-group" key={section.title}>
                      <h4>{section.title}</h4>
                      <ul>
                        {section.items.length ? (
                          section.items.map((item, itemIndex) => (
                            <li
                              key={`${item.label || "value"}-${item.value}-${itemIndex}`}
                            >
                              {item.label && (
                                <span className="product-info-item-label">
                                  {item.label}
                                </span>
                              )}
                              {item.label && ": "}
                              {item.value}
                            </li>
                          ))
                        ) : (
                          <li>No information available.</li>
                        )}
                      </ul>
                    </section>
                  ))
                ) : (
                  <p className="product-info-empty">
                    No specification data available from the API.
                  </p>
                )}
              </div>
            </div>
          )}

          {activeInfoTab !== "overview" && activeInfoTab !== "video" && (
            <div className="product-info-documents" role="tabpanel">
              {visibleDocuments.length ? (
                <div className="product-document-table">
                  <div
                    className="product-document-row product-document-heading"
                    role="row"
                  >
                    <span>Name</span>
                    <span>Size</span>
                    <span>Release time</span>
                    <span>Operate</span>
                  </div>
                  {visibleDocuments.map((document) => (
                    <div
                      className="product-document-row"
                      role="row"
                      key={document.id || document.filePath}
                    >
                      <strong>{document.fileName || document.originalFileName || "Product document"}</strong>
                      <span>{formatFileSize(document.fileSize)}</span>
                      <span>{formatReleaseTime(document.createdAt)}</span>
                      <a
                        href={toMediaUrl(document.filePath)}
                        target="_blank"
                        rel="noreferrer"
                        download
                      >
                        Download <span aria-hidden="true">↓</span>
                      </a>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="product-info-empty">
                  <strong>No {activeInfoTab} documents available</strong>
                  <p>Documents uploaded for this product will appear here.</p>
                </div>
              )}
            </div>
          )}

          {activeInfoTab === "video" && (
            <div className="product-info-video" role="tabpanel">
              {product.video ? (
                <video controls src={toMediaUrl(product.video)}>
                  Your browser does not support video playback.
                </video>
              ) : (
                <div className="product-info-empty">
                  <strong>No product video available</strong>
                  <p>A video uploaded for this product will appear here.</p>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* =========================================
                TECHNICAL SPECIFICATIONS
            ========================================= */}

      <section className="technical-specifications">
        <div className="technical-heading">
          <h2>Technical Specifications</h2>

          <p>
            Comprehensive performance matrix for {product.model} configurations.
          </p>
        </div>

        <div
          className={`specification-table-wrapper ${
            tableSpecificationEntries.length
              ? "has-specifications"
              : "is-empty"
          }`}
        >
          <table className="specification-table">
            <thead>
              <tr>
                <th>SECTION</th>
                <th>SPECIFICATION</th>
                <th>VALUE</th>
              </tr>
            </thead>

            <tbody>
              {tableSpecificationEntries.length ? (
                tableSpecificationEntries.map((entry, index) => (
                  <tr
                    key={`${entry.id || entry.label || "specification"}-${index}`}
                  >
                    <td>{entry.section || "—"}</td>
                    <td>{entry.label || "—"}</td>
                    <td className="cyan-value">{entry.value || "—"}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td className="specification-empty" colSpan="3">
                    No technical specifications available for this product.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {similarProducts.length > 0 && (
        <section className="similar-products" aria-labelledby="similar-products-title">
          <div className="similar-products-heading">
            <h2 id="similar-products-title">
              <span aria-hidden="true" />
              Similar Products
            </h2>
          </div>

          <div className="similar-products-viewport">
            <div
              key={safeSimilarPage}
              className={`similar-products-grid ${similarPageCount > 1 ? `similar-products-grid--carousel similar-products-grid--${similarSlideDirection}` : ""}`}
            >
              {visibleSimilarProducts.map((similarProduct) => (
                <article className="similar-product-card" key={similarProduct.id}>
                  <div className="similar-product-image">
                    <img
                      src={similarProduct.image}
                      alt={similarProduct.name || similarProduct.model}
                    />
                  </div>

                  <div className="similar-product-copy">
                    <span className="similar-product-category">
                      {similarProduct.category || "PRODUCT"}
                    </span>
                    <h3>{similarProduct.name || similarProduct.model}</h3>
                    {similarProduct.model && similarProduct.model !== similarProduct.name && (
                      <span className="similar-product-model">{similarProduct.model}</span>
                    )}
                  </div>

                  <div className="similar-product-actions">
                    <button
                      type="button"
                      className="similar-product-view"
                      onClick={() => navigate(`/product/${similarProduct.id}`, {
                        state: { product: similarProduct },
                      })}
                    >
                      View Details
                    </button>
                    <button
                      type="button"
                      className="similar-product-documents"
                      onClick={() => navigate(`/product/${similarProduct.id}`, {
                        state: { product: similarProduct, initialTab: "catalog" },
                      })}
                    >
                      Documents <span aria-hidden="true">^</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>

          {similarPageCount > 1 && (
            <div className="similar-products-pagination" aria-label="Similar product pages">
              {Array.from({ length: similarPageCount }, (_, pageIndex) => (
                <button
                  key={pageIndex}
                  type="button"
                  className={pageIndex === safeSimilarPage ? "is-active" : ""}
                  aria-label={`Show similar products page ${pageIndex + 1}`}
                  aria-current={pageIndex === safeSimilarPage ? "page" : undefined}
                  onClick={() => {
                    setSimilarSlideDirection(pageIndex > safeSimilarPage ? "next" : "prev");
                    setSimilarPage(pageIndex);
                  }}
                />
              ))}
            </div>
          )}
        </section>
      )}

      <section className="helpful-links" aria-labelledby="helpful-links-title">
        <div className="helpful-links-heading">
          <h2 id="helpful-links-title">
            <span aria-hidden="true" />
            Helpful Links
          </h2>
        </div>

        <div className="helpful-links-grid">
          <article className="helpful-link-card">
            <div className="helpful-link-icon helpful-link-icon--blog" aria-hidden="true">
              <svg viewBox="0 0 48 48" fill="none">
                <circle cx="16" cy="28" r="11" fill="currentColor" />
                <circle cx="28" cy="20" r="13" fill="currentColor" opacity="0.55" />
                <path d="M28 14a6 6 0 0 1 6 6m-9 0a3 3 0 0 1 3 3m-7-9a10 10 0 0 1 10 10" stroke="white" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </div>
            <h3>Blog</h3>
            <p>Explore expert insights, trends, and CHINT perspectives on the smart energy industry.</p>
            <Link className="helpful-link-action" to="/resources">
              Read More <span aria-hidden="true">→</span>
            </Link>
          </article>

          <article className="helpful-link-card">
            <div className="helpful-link-icon helpful-link-icon--resources" aria-hidden="true">
              <svg viewBox="0 0 48 48" fill="none">
                <path d="M8 10h24v22H8z" fill="currentColor" />
                <path d="M17 17h23v21H17z" fill="currentColor" opacity="0.45" />
                <path d="M28.5 23v9m0 0-4-4m4 4 4-4" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <h3>Resources</h3>
            <p>Download essential CHINT resources for your business needs.</p>
            <Link className="helpful-link-action" to="/resources">
              Download Now <span aria-hidden="true">→</span>
            </Link>
          </article>

          <article className="helpful-link-card">
            <div className="helpful-link-icon helpful-link-icon--contact" aria-hidden="true">
              <svg viewBox="0 0 48 48" fill="none">
                <path d="M10 12h28v20H10z" fill="currentColor" />
                <path d="M16 36h16l-3-5H19l-3 5Z" fill="currentColor" opacity="0.72" />
                <path d="M24 18a5 5 0 0 1 5 5v3h-2v-3a3 3 0 0 0-6 0v3h-2v-3a5 5 0 0 1 5-5Zm-8 8h3v3h-3zm13 0h3v3h-3z" fill="white" />
              </svg>
            </div>
            <h3>Contact Us</h3>
            <p>Have questions? Contact us for support and solutions.</p>
            <Link className="helpful-link-action" to="/contact">
              Get Support <span aria-hidden="true">→</span>
            </Link>
          </article>
        </div>
      </section>
    </div>
  );
};

export default ProductDetail;
