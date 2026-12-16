// Load Huawei catalog records and manage filters, search, and route state.
import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { fetchCachedJson } from "../apiCache";
import { normalizeSearchText, searchMatchesNormalized } from "../searchUtils";
import "./ProductHuawei.css";

// Normalize the backend URL used by this catalog page.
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
const formatFileSize = (value) => {
  const size = Number(value);
  if (!Number.isFinite(size) || size < 0) return "—";
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(2)} MB`;
};

// formatDate converts or prepares input for the next process step.
const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toISOString().slice(0, 10);
};

// getCategoryIds loads or reads the data required by the next process step.
const getCategoryIds = (product) => {
  if (Array.isArray(product?.categoryIds) && product.categoryIds.length) return product.categoryIds;
  if (typeof product?.categoryIds === "string" && product.categoryIds.trim()) {
    return product.categoryIds.split(",").map((value) => value.trim()).filter(Boolean);
  }
  return product?.categoryId ? [product.categoryId] : [];
};

// sortHuaweiCategories converts or prepares input for the next process step.
const sortHuaweiCategories = (left, right) =>
  Number(left.displayOrder || 0) - Number(right.displayOrder || 0)
  || Number(left.id) - Number(right.id);

// getCategoryParentKey loads or reads the data required by the next process step.
const getCategoryParentKey = (category) => {
  const parentId = category.parentId;
  return parentId === null || parentId === undefined || parentId === ""
    ? null
    : String(parentId);
};

// getPaginationItems loads or reads the data required by the next process step.
const getPaginationItems = (pageCount, currentPage) => {
  if (pageCount <= 7) return Array.from({ length: pageCount }, (_, index) => index + 1);
  if (currentPage <= 4) return [1, 2, 3, 4, 5, "ellipsis-end", pageCount];
  if (currentPage >= pageCount - 3) return [1, "ellipsis-start", pageCount - 4, pageCount - 3, pageCount - 2, pageCount - 1, pageCount];
  return [1, "ellipsis-start", currentPage - 1, currentPage, currentPage + 1, "ellipsis-end", pageCount];
};

// buildHuaweiCategoryTree converts or prepares input for the next process step.
const buildHuaweiCategoryTree = (categories, products) => {
  const activeCategories = categories.filter((category) => category.isActive !== false);
  const categoryById = new Map(activeCategories.map((category) => [String(category.id), category]));
  const childrenByParent = new Map();

  activeCategories.forEach((category) => {
    const parentKey = getCategoryParentKey(category);
    const children = childrenByParent.get(parentKey) || [];
    children.push(category);
    childrenByParent.set(parentKey, children);
  });
  childrenByParent.forEach((children) => children.sort(sortHuaweiCategories));

  const categoryAncestorsById = new Map();
  const getCategoryAncestors = (categoryId, visited = new Set()) => {
    const key = String(categoryId);
    if (categoryAncestorsById.has(key)) return categoryAncestorsById.get(key);
    if (visited.has(key)) return [];

    const category = categoryById.get(key);
    if (!category) return [];

    const nextVisited = new Set(visited);
    nextVisited.add(key);
    const parentKey = getCategoryParentKey(category);
    const ancestors = [
      key,
      ...(parentKey ? getCategoryAncestors(parentKey, nextVisited) : []),
    ];
    categoryAncestorsById.set(key, ancestors);
    return ancestors;
  };

  const productCountsByCategoryId = new Map();
  products.forEach((product) => {
    const categoriesForProduct = new Set();

    getCategoryIds(product).forEach((categoryId) => {
      getCategoryAncestors(categoryId).forEach((ancestorId) => {
        categoriesForProduct.add(ancestorId);
      });
    });

    categoriesForProduct.forEach((categoryId) => {
      productCountsByCategoryId.set(
        categoryId,
        (productCountsByCategoryId.get(categoryId) || 0) + 1,
      );
    });
  });

  const getDescendantIds = (categoryId, visited = new Set()) => {
    const key = String(categoryId);
    if (visited.has(key)) return [];
    const nextVisited = new Set(visited);
    nextVisited.add(key);
    return [key, ...(childrenByParent.get(key) || []).flatMap((child) => getDescendantIds(child.id, nextVisited))];
  };

  const buildNode = (category) => {
    const descendantIds = getDescendantIds(category.id);
    return {
      ...category,
      children: (childrenByParent.get(String(category.id)) || []).map(buildNode),
      descendantIds,
      productCount: productCountsByCategoryId.get(String(category.id)) || 0,
    };
  };

  return (childrenByParent.get(null) || activeCategories.filter((category) => !categoryById.has(String(category.parentId))))
    .sort(sortHuaweiCategories)
    .map(buildNode);
};

// indexCategoriesById converts or prepares input for the next process step.
const indexCategoriesById = (categories = []) => new Map(
  categories.map((category) => [String(category.id), category]),
);

const getCategoryNames = (product, categoriesById, categoryIds = getCategoryIds(product)) => {
  const names = [];
  if (typeof product.category === "string" && product.category.trim()) names.push(product.category);
  if (product.category?.name) names.push(product.category.name);
  if (product.categoryName) names.push(product.categoryName);
  if (Array.isArray(product.categories)) {
    product.categories.forEach((category) => category?.name && names.push(category.name));
  }
  categoryIds.forEach((categoryId) => {
    const category = categoriesById.get(String(categoryId));
    if (category?.name) names.push(category.name);
  });
  return [...new Set(names)].filter(Boolean);
};

// normalizeCategoryName converts or prepares input for the next process step.
const normalizeCategoryName = (category) => {
  const categoryName = typeof category === "object" ? category?.name || category?.slug : category;
  return String(categoryName || "").replace(/[^a-z0-9]/gi, "").toLowerCase();
};

// isSmartModuleCategory checks a condition used by the surrounding process.
const isSmartModuleCategory = (categoryName) => normalizeCategoryName(categoryName)
  === "smartmodulecontroller";

// isSmartEnergyCategory checks a condition used by the surrounding process.
const isSmartEnergyCategory = (categoryName) => normalizeCategoryName(categoryName)
  === "smartenergycontroller";

// isSmartStringESSCategory checks a condition used by the surrounding process.
const isSmartStringESSCategory = (categoryName) => ["smartstringess", "smartstringenergystorage"]
  .includes(normalizeCategoryName(categoryName));

// isSmartGuardCategory checks a condition used by the surrounding process.
const isSmartGuardCategory = (categoryName) => normalizeCategoryName(categoryName)
  === "smartguard";

// isSmartPVControllerCategory checks a condition used by the surrounding process.
const isSmartPVControllerCategory = (categoryName) => normalizeCategoryName(categoryName)
  === "smartpvcontroller";

// isHybridCoolingESSCategory checks a condition used by the surrounding process.
const isHybridCoolingESSCategory = (categoryName) => [
  "cihybridcoolinggridformingess",
  "cihybridgridformingess",
  "hybridcoolinggridformingess",
].includes(normalizeCategoryName(categoryName));

// isAccessoriesCategory checks a condition used by the surrounding process.
const isAccessoriesCategory = (categoryName) => normalizeCategoryName(categoryName)
  === "accessories";

// getLearnMorePath loads or reads the data required by the next process step.
const getLearnMorePath = (product) => {
  if (!product?.id) return "";

  const categoryValues = [
    product.category,
    ...(product.categoryNames || []),
    product.categoryName,
    product.categorySlug,
    product.category?.slug,
  ];
  const categorySlug = String(product.categorySlug || "").toLowerCase();
  const productText = [
    product.name,
    product.productName,
    product.model,
    product.modelCode,
    ...categoryValues,
  ]
    .map((value) => (typeof value === "object" ? value?.name || value?.slug : value))
    .filter(Boolean)
    .join(" ");

  if (categorySlug === "commercial-industrial-smart-pv-controller"
    || categoryValues.some(isSmartPVControllerCategory)) {
    return "/product-huawei/commercial-industrial-smart-pv-controller";
  }
  if (categorySlug === "commercial-industrial-c-and-i-hybrid-grid-forming-ess"
    || categorySlug === "commercial-industrial-c-and-i-hybrid-cooling-grid-forming-ess"
    || categoryValues.some(isHybridCoolingESSCategory)) {
    return "/product-huawei/commercial-industrial-c-and-i-hybrid-cooling-grid-forming-ess";
  }
  if (categorySlug === "commercial-industrial-accessories"
    || categoryValues.some(isAccessoriesCategory)) {
    return "/product-huawei/commercial-industrial-accessories";
  }
  if (categoryValues.some(isSmartGuardCategory)) return `/product-huawei/${product.id}/learn-more-smart-guard`;
  if (categoryValues.some(isSmartModuleCategory)) return `/product-huawei/${product.id}/learn-more`;
  if (categoryValues.some(isSmartEnergyCategory)) return `/product-huawei/${product.id}/learn-more-energy`;
  if (categoryValues.some(isSmartStringESSCategory)
    || /smart\s*string\s*(ess|energy\s*storage)/i.test(productText)) {
    return `/product-huawei/${product.id}/learn-more-string-ess`;
  }
  // Products without a dedicated page use the Smart Module Controller layout.
  return `/product-huawei/${product.id}/learn-more`;
};

// indexRowsByProductId converts or prepares input for the next process step.
const indexRowsByProductId = (rows = []) => {
  const index = new Map();
  rows.forEach((row) => {
    const key = String(row.productId);
    const productRows = index.get(key) || [];
    productRows.push(row);
    index.set(key, productRows);
  });
  return index;
};

const normalizeHuaweiProduct = (product, categoriesById = new Map(), imageRows = [], pdfRows = []) => {
  const categoryIds = getCategoryIds(product);
  const images = (imageRows instanceof Map
    ? imageRows.get(String(product.id)) || []
    : imageRows.filter((image) => Number(image.productId) === Number(product.id)))
    .slice()
    .sort((left, right) => Number(left.displayOrder || 0) - Number(right.displayOrder || 0));
  const primaryImage = images.find((image) => image.isPrimary) || images[0];
  const imageAltText = primaryImage?.altText || primaryImage?.alt_text || "";
  const gallery = images.map((image) => ({
    ...image,
    imageUrl: toMediaUrl(image.imageUrl),
  })).filter((image) => image.imageUrl);
  const productPdfs = (pdfRows instanceof Map
    ? pdfRows.get(String(product.id)) || []
    : pdfRows.filter((pdf) => Number(pdf.productId) === Number(product.id)))
    .filter((pdf) => pdf.isPublished !== false)
    .map((pdf) => ({ ...pdf, filePath: toMediaUrl(pdf.filePath) }));
  const categoryNames = getCategoryNames(product, categoriesById, categoryIds);
  const categoryName = categoryNames[0] || "Uncategorized";
  const productName = product.productName || product.name || product.modelCode;
  const productModel = product.modelCode || product.model || "";
  const productBrand = product.brandName || product.brand || product.manufacturer || "Huawei";
  const categoryRecord = product.category && typeof product.category === "object"
    ? product.category
    : categoriesById.get(String(categoryIds[0]));
  const baseImage = product.baseImageUrl || product.base_image_url || primaryImage?.imageUrl;

  return {
    ...product,
    id: product.id ?? product.productId,
    name: productName,
    model: productModel,
    brandName: productBrand,
    category: categoryName,
    categoryIds,
    categoryNames,
    categorySlug: categoryRecord?.slug || "",
    displayCategory: categoryNames.join(" · ") || categoryName,
    imageAltText,
    image: toMediaUrl(baseImage),
    gallery,
    pdfs: productPdfs,
    description: product.description || product.shortDescription || "",
    searchText: normalizeSearchText(
      [
        productName,
        product.name,
        product.productName,
        productModel,
        productBrand,
        ...categoryNames,
        product.categorySlug,
        product.description,
        product.shortDescription,
      ]
        .filter(Boolean)
        .join(" "),
    ),
    specs: [
      ["BRAND", productBrand],
      ["STATUS", product.status || "PUBLISHED"],
    ],
  };
};

// fetchJson loads or reads the data required by the next process step.
const fetchJson = async (path) => {
  const result = await fetchCachedJson(`${API_BASE_URL}${path}`);
  return result.data;
};

// HuaweiCatalog renders or coordinates this feature's reusable process.
const HuaweiCatalog = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialSearchQuery = searchParams.get("q") || searchParams.get("search") || "";
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [searchTerm, setSearchTerm] = useState(initialSearchQuery);
  const [appliedSearch, setAppliedSearch] = useState(initialSearchQuery);
  const [selectedCategories, setSelectedCategories] = useState({});
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [filterOpen, setFilterOpen] = useState(false);

  useEffect(() => {
    let active = true;
    const loadCatalog = async () => {
      setLoading(true);
      setLoadError("");
      try {
        const [productRows, categoryRows, imageRows] = await Promise.all([
          fetchJson("/api/huawei"),
          fetchJson("/api/huawei-categories"),
          fetchJson("/api/huawei-product-images"),
        ]);
        if (!active) return;
        const safeCategories = Array.isArray(categoryRows) ? categoryRows : [];
        const categoriesById = indexCategoriesById(safeCategories);
        const safeImages = Array.isArray(imageRows) ? imageRows : [];
        const imagesByProductId = indexRowsByProductId(safeImages);
        const publicProducts = (Array.isArray(productRows) ? productRows : [])
          .filter((product) => String(product.status || "PUBLISHED").toUpperCase() === "PUBLISHED")
          .map((product) => normalizeHuaweiProduct(product, categoriesById, imagesByProductId));
        setCategories(safeCategories.filter((category) => category.isActive !== false));
        setProducts(publicProducts);
      } catch (error) {
        if (active) setLoadError(error.message || "Unable to load Huawei products.");
      } finally {
        if (active) setLoading(false);
      }
    };

    loadCatalog();
    return () => {
      active = false;
    };
  }, []);

  const categoryTree = useMemo(
    () => buildHuaweiCategoryTree(categories, products),
    [categories, products],
  );

  const categoryScopes = useMemo(() => {
    const scopes = new Map();
    const equivalentCategoryIds = new Map();
    categories.forEach((category) => {
      const nameKey = normalizeCategoryName(category);
      const ids = equivalentCategoryIds.get(nameKey) || [];
      ids.push(String(category.id));
      equivalentCategoryIds.set(nameKey, ids);
    });
    const addNode = (node) => {
      const sameNameIds = equivalentCategoryIds.get(normalizeCategoryName(node)) || [];
      scopes.set(String(node.id), [...new Set([...node.descendantIds, ...sameNameIds])]);
      node.children.forEach(addNode);
    };
    categoryTree.forEach(addNode);
    return scopes;
  }, [categories, categoryTree]);

  const categoriesWithProducts = useMemo(() => {
    const seenNames = new Set();
    return categories
      .filter((category) => category.isActive !== false && category.parentId !== null && category.parentId !== undefined)
      .sort(sortHuaweiCategories)
      .filter((category) => {
        const nameKey = normalizeCategoryName(category);
        if (seenNames.has(nameKey)) return false;
        seenNames.add(nameKey);
        return true;
      });
  }, [categories]);

  const popularCategories = useMemo(() => {
    const productCounts = new Map();
    products.forEach((product) => {
      getCategoryIds(product).forEach((categoryId) => {
        const key = String(categoryId);
        productCounts.set(key, (productCounts.get(key) || 0) + 1);
      });
    });

    return categoriesWithProducts
    .map((category) => ({
      ...category,
      productCount: productCounts.get(String(category.id)) || 0,
    }))
    .filter((category) => category.productCount > 0)
    .sort((left, right) => right.productCount - left.productCount || Number(left.displayOrder) - Number(right.displayOrder));
  }, [categoriesWithProducts, products]);

  const filteredProducts = useMemo(() => {
    const normalizedSearch = normalizeSearchText(appliedSearch);
    const activeCategoryIds = Object.keys(selectedCategories).filter((id) => selectedCategories[id]);
    return products.filter((product) => {
      const searchMatch = searchMatchesNormalized(product.searchText, normalizedSearch);
      const productCategoryIds = getCategoryIds(product).map((categoryId) => String(categoryId));
      const categoryMatch = !activeCategoryIds.length || activeCategoryIds.some((categoryId) => {
        const scope = categoryScopes.get(categoryId) || [categoryId];
        return scope.some((scopeId) => productCategoryIds.includes(scopeId));
      });
      return searchMatch && categoryMatch;
    });
  }, [appliedSearch, categoryScopes, products, selectedCategories]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / 12));
  const visiblePage = Math.min(currentPage, totalPages);
  const paginatedProducts = useMemo(
    () => filteredProducts.slice((visiblePage - 1) * 12, visiblePage * 12),
    [filteredProducts, visiblePage],
  );

  const selectCategory = (categoryId) => {
    const key = String(categoryId);
    setCurrentPage(1);
    setSelectedCategories((current) => (current[key] ? {} : { [key]: true }));
  };

  const resetFilters = () => {
    setSelectedCategories({});
    setSearchTerm("");
    setAppliedSearch("");
    setCurrentPage(1);
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete("q");
    setSearchParams(nextParams, { replace: true });
  };

  return (
    <div className="product-page huawei-product-page">
      <section className="product-hero">
        <div className="product-hero-overlay" />
        <div className="product-hero-content">
          <div className="product-category"><span>//</span> CATEGORY</div>
          <h1>PRODUCT HUAWEI</h1>
          <p>Explore Huawei smart-energy solutions for residential, commercial, and industrial applications.</p>
        </div>
      </section>

      <section className="product-section">
        <div className="product-layout">
          <aside className="product-filter">
            <button
              type="button"
              className="mobile-filter-toggle"
              aria-expanded={filterOpen}
              aria-controls="huawei-product-filter-content"
              onClick={() => setFilterOpen((open) => !open)}
            >
              <span>Filter by</span>
              <span className="mobile-filter-toggle-icon" aria-hidden="true">{filterOpen ? "−" : "+"}</span>
            </button>

            <div className={`product-filter-content${filterOpen ? " is-open" : ""}`} id="huawei-product-filter-content">
            <h3>FILTER PARAMETERS</h3>
            <div className="filter-group">
              <h4>HUAWEI CATEGORY</h4>
              {categoriesWithProducts.length ? categoriesWithProducts.map((category) => (
                <label key={category.id}>
                  <input
                    type="checkbox"
                    checked={Boolean(selectedCategories[String(category.id)])}
                    onChange={() => selectCategory(category.id)}
                  />
                  <span>{category.name}</span>
                </label>
              )) : <span className="product-filter-empty">No categories available.</span>}
            </div>
            <button type="button" className="reset-filter-button" onClick={resetFilters}>RESET FILTERS</button>
            <div className="technical-support">
              <h4>HUAWEI PRODUCT LIBRARY</h4>
              <p>Browse Huawei products and download the available product PDFs.</p>
              <button type="button" onClick={() => document.getElementById("huawei-product-search")?.focus()}>
                SEARCH LIBRARY <span aria-hidden="true">→</span>
              </button>
            </div>
            </div>
          </aside>

          <div className="product-content">
            <form
              className="product-search"
              role="search"
              onSubmit={(event) => {
                event.preventDefault();
                setCurrentPage(1);
                const query = searchTerm.trim();
                setAppliedSearch(query);
                const nextParams = new URLSearchParams(searchParams);
                if (query) nextParams.set("q", query);
                else nextParams.delete("q");
                setSearchParams(nextParams, { replace: true });
              }}
            >
              <label className="product-search-label" htmlFor="huawei-product-search">SEARCH HUAWEI PRODUCTS</label>
              <div className="product-search-controls">
                <input
                  id="huawei-product-search"
                  type="search"
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                  placeholder="Search by product, brand, model, or category"
                  aria-label="Search Huawei products"
                />
                <button type="submit">SEARCH</button>
                {appliedSearch && <button type="button" className="product-search-clear" onClick={() => { setSearchTerm(""); setAppliedSearch(""); setCurrentPage(1); const nextParams = new URLSearchParams(searchParams); nextParams.delete("q"); setSearchParams(nextParams, { replace: true }); }}>CLEAR</button>}
              </div>
            </form>

            {popularCategories.length > 0 && (
              <section className="product-popular-categories" aria-label="Huawei categories">
                <div className="product-popular-heading">
                  <span>HUAWEI CATEGORIES</span>
                  <strong>Browse by solution</strong>
                </div>
                <div className="product-popular-list">
                    <button type="button" className={`product-popular-category ${Object.values(selectedCategories).every((value) => !value) ? "active" : ""}`} onClick={() => { setSelectedCategories({}); setCurrentPage(1); }}>All products</button>
                  {popularCategories.map((category) => (
                    <button
                      type="button"
                      className={`product-popular-category ${selectedCategories[String(category.id)] ? "active" : ""}`}
                      key={category.id}
                      onClick={() => { setSelectedCategories({ [String(category.id)]: true }); setCurrentPage(1); }}
                    >
                      <span>{category.name}</span><small>{category.productCount} products</small>
                    </button>
                  ))}
                </div>
              </section>
            )}

            <div className="product-result-header">SHOWING {paginatedProducts.length} PRODUCTS ON PAGE {visiblePage} OF {filteredProducts.length} TOTAL</div>

            {loading ? (
              <div className="no-products"><h3>LOADING HUAWEI PRODUCTS</h3><p>Fetching products from the Huawei catalog...</p></div>
            ) : filteredProducts.length ? (
              <div className="product-grid">
                {paginatedProducts.map((product) => (
                  <article className="product-card" key={product.id}>
                    <div className="product-image">
                      {product.status && <span className="product-badge">{product.status}</span>}
                      {product.image ? <img src={product.image} alt={product.name} loading="lazy" decoding="async" /> : <div className="huawei-product-image-placeholder"><span>HUAWEI</span><strong>{product.model}</strong></div>}
                    </div>
                    <div className="product-card-body">
                      <div className="huawei-product-model">Model: {product.model}</div>
                      <div className="huawei-product-category">{product.displayCategory}</div>
                      <div className="huawei-product-actions">
                        <button type="button" disabled={!getLearnMorePath(product)} title={getLearnMorePath(product) ? "Open product details" : "Product details are unavailable"} onClick={() => { const path = getLearnMorePath(product); if (path) navigate(path, { state: { product } }); }}>Learn More <span aria-hidden="true">›</span></button>
                        <button type="button" onClick={() => navigate(`/product-huawei/${product.id}/downloads`, { state: { product } })}>Downloads <span aria-hidden="true">›</span></button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="no-products"><h3>NO HUAWEI PRODUCTS FOUND</h3><p>Try changing your search or category filter.</p><button type="button" onClick={resetFilters}>RESET FILTERS</button></div>
            )}

            {loadError && <p className="product-load-error" role="alert">{loadError}</p>}

            {!loading && !loadError && totalPages > 1 && (
              <nav className="product-pagination" aria-label="Huawei product pages">
                <button type="button" onClick={() => setCurrentPage((page) => page - 1)} disabled={visiblePage === 1} aria-label="Previous page">‹</button>
                {getPaginationItems(totalPages, visiblePage).map((item) => item === "ellipsis-start" || item === "ellipsis-end"
                  ? <span key={item} aria-hidden="true">…</span>
                  : <button type="button" key={item} className={item === visiblePage ? "pagination-active" : ""} onClick={() => setCurrentPage(item)} aria-current={item === visiblePage ? "page" : undefined}>{item}</button>)}
                <button type="button" onClick={() => setCurrentPage((page) => page + 1)} disabled={visiblePage === totalPages} aria-label="Next page">›</button>
              </nav>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};

// HuaweiProductDetail renders or coordinates this feature's reusable process.
const HuaweiProductDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [product, setProduct] = useState(location.state?.product || null);
  const [similarProducts, setSimilarProducts] = useState([]);
  const [activeImage, setActiveImage] = useState(location.state?.product?.image || "");
  const [activeTab, setActiveTab] = useState(new URLSearchParams(location.search).get("tab") === "catalog" ? "catalog" : "overview");
  const [loading, setLoading] = useState(!location.state?.product);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const loadProduct = async () => {
      setLoading(true);
      try {
        const pdfFilter = /^[1-9]\d*$/.test(String(id))
          ? `?productId=${encodeURIComponent(id)}`
          : "";
        const [productRow, imageRows, pdfRows, productRows, categoryRows] = await Promise.all([
          fetchJson(`/api/huawei/${id}`),
          fetchJson("/api/huawei-product-images"),
          fetchJson(`/api/huawei-product-pdfs${pdfFilter}`),
          fetchJson("/api/huawei"),
          fetchJson("/api/huawei-categories"),
        ]);
        if (!active) return;
        const safeCategories = Array.isArray(categoryRows) ? categoryRows : [];
        const categoriesById = indexCategoriesById(safeCategories);
        const imagesByProductId = indexRowsByProductId(imageRows || []);
        const pdfsByProductId = indexRowsByProductId(pdfRows || []);
        const normalized = normalizeHuaweiProduct(productRow, categoriesById, imagesByProductId, pdfsByProductId);
        setProduct(normalized);
        setActiveImage(normalized.image || normalized.gallery[0]?.imageUrl || "");
        const similarCategoryIds = new Set(
          getCategoryIds(normalized).map((categoryId) => String(categoryId)),
        );
        const similarProductRows = (Array.isArray(productRows) ? productRows : [])
          .filter((item) => String(item.status || "PUBLISHED").toUpperCase() === "PUBLISHED")
          .filter((item) => String(item.id ?? item.productId) !== String(id))
          .filter((item) => getCategoryIds(item).some((categoryId) =>
            similarCategoryIds.has(String(categoryId))))
          .slice(0, 4);
        setSimilarProducts(similarProductRows.map((item) =>
          normalizeHuaweiProduct(item, categoriesById, imagesByProductId)));
      } catch (loadError) {
        if (active) setError(loadError.message || "Unable to load this Huawei product.");
      } finally {
        if (active) setLoading(false);
      }
    };
    loadProduct();
    return () => {
      active = false;
    };
  }, [id]);

  const gallery = useMemo(() => {
    if (!product) return [];
    return [...new Set([product.image, ...(product.gallery || []).map((image) => image.imageUrl)].filter(Boolean))];
  }, [product]);

  if (loading && !product) return <div className="product-detail-loading huawei-product-detail">Loading Huawei product details...</div>;
  if (!product) return <div className="product-detail-not-found huawei-product-detail"><h1>PRODUCT NOT FOUND</h1><p>{error || "The requested Huawei product could not be found."}</p><button type="button" onClick={() => navigate("/product-huawei")}>BACK TO HUAWEI PRODUCTS</button></div>;

  const displayedImage = gallery.includes(activeImage) ? activeImage : gallery[0] || "";
  const activeGalleryIndex = Math.max(0, gallery.indexOf(displayedImage));
  const moveImage = (direction) => {
    if (gallery.length < 2) return;
    const nextIndex = direction === "next"
      ? (activeGalleryIndex + 1) % gallery.length
      : (activeGalleryIndex - 1 + gallery.length) % gallery.length;
    setActiveImage(gallery[nextIndex]);
  };

  return (
    <div className="product-detail-page huawei-product-detail">
      <div className="product-detail-breadcrumb">
        <button type="button" onClick={() => navigate("/")}>Home</button><span>›</span>
        <button type="button" onClick={() => navigate("/product-huawei")}>Product Huawei</button><span>›</span>
        <span>{product.displayCategory}</span><span>›</span><strong>{product.model}</strong>
      </div>

      <section className="product-detail-hero">
        <div className="product-detail-gallery">
          <div className="product-detail-main-image">
            {displayedImage ? <img src={displayedImage} alt={product.name} /> : <div className="huawei-detail-image-placeholder"><span>HUAWEI</span><strong>{product.model}</strong></div>}
            <span className="product-detail-zoom-hint">Huawei product image</span>
          </div>
          <div className="product-detail-thumbnails">
            <button type="button" className="gallery-arrow" onClick={() => moveImage("prev")} aria-label="Previous image" disabled={gallery.length < 2}>‹</button>
            <div className="thumbnail-list">
              {gallery.map((image, index) => <button type="button" key={`${image}-${index}`} className={displayedImage === image ? "thumbnail active" : "thumbnail"} onClick={() => setActiveImage(image)}><img src={image} alt={`${product.name} ${index + 1}`} /></button>)}
            </div>
            <button type="button" className="gallery-arrow" onClick={() => moveImage("next")} aria-label="Next image" disabled={gallery.length < 2}>›</button>
          </div>
        </div>

        <div className="product-detail-information">
          <div className="product-detail-label"><span /> HUAWEI SMART ENERGY SOLUTION</div>
          <h1>{product.name}</h1>
          <div className="product-detail-tags"><span>{product.brandName || "Huawei"}</span><span>{product.model}</span><span>{product.displayCategory}</span><span>{product.status || "PUBLISHED"}</span></div>
          <p className="product-detail-description">{product.description || `Explore the ${product.name} Huawei smart-energy solution.`}</p>
          <div className="product-detail-features">
            <div className="detail-feature"><strong>{product.brandName || "Huawei"}</strong><span>Brand</span></div>
            <div className="detail-feature"><strong>{product.model}</strong><span>Model code</span></div>
            <div className="detail-feature"><strong>{product.status || "PUBLISHED"}</strong><span>Catalog status</span></div>
          </div>
          <button type="button" className="product-detail-contact" onClick={() => navigate("/contact")}>Contact Us <span>→</span></button>
        </div>
      </section>

      <section className={`product-information ${activeTab === "catalog" ? "huawei-catalog-information" : ""}`} aria-labelledby="huawei-product-information-title">
        <div className="product-information-heading"><h2 id="huawei-product-information-title"><span aria-hidden="true" /> Product Information</h2></div>
        <div className="product-info-tabs" role="tablist" aria-label="Huawei product information">
          {[['overview', 'Overview'], ['catalog', 'PDF Library']].map(([tab, label]) => <button type="button" role="tab" key={tab} aria-selected={activeTab === tab} className={activeTab === tab ? "active" : ""} onClick={() => setActiveTab(tab)}>{label}</button>)}
        </div>
        <div className="product-info-content">
          {activeTab === "overview" ? (
            <div className="product-info-overview" role="tabpanel">
              <h3>Product summary</h3>
              <div className="product-info-overview-grid">
                <section className="product-info-group"><h4>CATALOG INFORMATION</h4><ul><li><span className="product-info-item-label">Categories</span>: {product.displayCategory}</li><li><span className="product-info-item-label">Model code</span>: {product.model}</li><li><span className="product-info-item-label">Brand</span>: {product.brandName || "Huawei"}</li><li><span className="product-info-item-label">Status</span>: {product.status || "PUBLISHED"}</li></ul></section>
                <section className="product-info-group"><h4>DESCRIPTION</h4><ul><li>{product.description || "No additional description is available for this product."}</li></ul></section>
              </div>
            </div>
          ) : (
            <div className="product-info-documents" role="tabpanel">
              {product.pdfs?.length ? <div className="product-document-table"><div className="product-document-row product-document-heading"><span>Name</span><span>Size</span><span>Uploaded</span><span>Operate</span></div>{product.pdfs.map((pdf) => <div className="product-document-row" key={pdf.id || pdf.filePath}><strong>{pdf.title || pdf.originalFileName}</strong><span>{formatFileSize(pdf.fileSizeBytes)}</span><span>{formatDate(pdf.uploadedAt)}</span><a href={pdf.filePath} target="_blank" rel="noreferrer" download>Download <span aria-hidden="true">↓</span></a></div>)}</div> : <div className="product-info-empty"><strong>No product PDFs available</strong><p>PDF documents uploaded for this product will appear here.</p></div>}
            </div>
          )}
        </div>
      </section>

      <section className="technical-specifications">
        <div className="technical-heading"><h2>Catalog Details</h2><p>Key information for the {product.model} Huawei product.</p></div>
        <div className="specification-table-wrapper has-specifications"><table className="specification-table"><thead><tr><th>FIELD</th><th>VALUE</th></tr></thead><tbody><tr><td>Product</td><td className="cyan-value">{product.name}</td></tr><tr><td>Model code</td><td className="cyan-value">{product.model}</td></tr><tr><td>Categories</td><td className="cyan-value">{product.displayCategory}</td></tr><tr><td>PDF documents</td><td className="cyan-value">{product.pdfs?.length || 0}</td></tr></tbody></table></div>
      </section>

      {similarProducts.length > 0 && <section className="similar-products" aria-labelledby="huawei-similar-products-title"><div className="similar-products-heading"><h2 id="huawei-similar-products-title"><span aria-hidden="true" /> Similar Huawei Products</h2></div><div className="similar-products-grid">{similarProducts.map((similarProduct) => <article className="similar-product-card" key={similarProduct.id}><div className="similar-product-image">{similarProduct.image ? <img src={similarProduct.image} alt={similarProduct.name} loading="lazy" decoding="async" /> : <div className="huawei-product-image-placeholder"><span>HUAWEI</span></div>}</div><div className="similar-product-copy"><span className="similar-product-category">{similarProduct.displayCategory}</span><h3>{similarProduct.name}</h3><span className="similar-product-model">{similarProduct.model}</span></div><div className="similar-product-actions"><button type="button" className="similar-product-view" onClick={() => { const path = getLearnMorePath(similarProduct); navigate(path || `/product-huawei/${similarProduct.id}`, { state: { product: similarProduct } }); }}>View Details</button><button type="button" className="similar-product-documents" onClick={() => navigate(`/product-huawei/${similarProduct.id}/downloads`)}>PDF Library <span aria-hidden="true">↓</span></button></div></article>)}</div></section>}
    </div>
  );
};

// ProductHuawei renders or coordinates this feature's reusable process.
const ProductHuawei = () => {
  const { id } = useParams();
  return id ? <HuaweiProductDetail /> : <HuaweiCatalog />;
};

export default ProductHuawei;
