// Import hooks used for loading, filtering, pagination, and comparison state.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import "./style/ProductPage.css";
import { fetchCachedJson } from "../apiCache";
// Use normalized search helpers for URL and product text matching.
import { normalizeSearchText, searchMatchesNormalized } from "../searchUtils";

import fallbackProducts from "./DataProduct";
import EngineeringSection from "./EngineeringSection";
import {
  formatSpecificationSection,
  splitSpecificationValue,
  toSpecificationEntries,
} from "./specificationUtils";
import { useNavigate, useSearchParams } from "react-router-dom";

// Normalize the backend URL used by product requests.
const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:3000"
).replace(/\/$/, "");

// Convert API media paths into browser-ready URLs.
const toMediaUrl = (path) => {
  if (!path) return "";
  if (/^https?:\/\//i.test(path)) return path;
  return `${API_BASE_URL}${path.startsWith("/") ? "" : "/"}${path}`;
};

// Convert display machine types into stable filter keys.
const toMachineTypeSlug = (value) =>
  String(value || "")
    .trim()
    .toLowerCase()
    .replace(/&/g, " ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

// toCategoryKey converts or prepares input for the next process step.
const toCategoryKey = (value) => String(value || "")
  .trim()
  .toLowerCase()
  .replace(/\s+/g, " ");

// shuffleProducts converts or prepares input for the next process step.
const shuffleProducts = (items) => {
  const shuffled = [...items];

  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[randomIndex]] = [
      shuffled[randomIndex],
      shuffled[index],
    ];
  }

  return shuffled;
};

const MACHINE_TYPE_OPTIONS = [
  { slug: "main-power-distribution", label: "Main Power Distribution" },
  { slug: "sub-power-distribution", label: "Sub Power Distribution" },
  { slug: "final-power-distribution", label: "Final Power Distribution" },
  { slug: "industrial-control", label: "Industrial Control" },
  { slug: "transmission", label: "Transmission" },
  { slug: "distribution", label: "Distribution" },
  { slug: "power-quality-automation", label: "Power Quality & Automation" },
  { slug: "electricity-meter", label: "Electricity Meter" },
];

const getPaginationItems = (pageCount, currentPage) => {
  if (pageCount <= 7) return Array.from({ length: pageCount }, (_, index) => index + 1);
  if (currentPage <= 4) return [1, 2, 3, 4, 5, "ellipsis-end", pageCount];
  if (currentPage >= pageCount - 3) return [1, "ellipsis-start", pageCount - 4, pageCount - 3, pageCount - 2, pageCount - 1, pageCount];
  return [1, "ellipsis-start", currentPage - 1, currentPage, currentPage + 1, "ellipsis-end", pageCount];
};

// toCardSpecificationRows converts or prepares input for the next process step.
const toCardSpecificationRows = (entries) => (entries || [])
  .flatMap((entry) => splitSpecificationValue(entry.value).map((value) => {
    const inlineLabel = !entry.label
      ? value.match(/^([^:]{1,80}):\s*(.+)$/)
      : null;
    const label = inlineLabel?.[1] || entry.label || formatSpecificationSection(entry.section);
    const displayValue = inlineLabel?.[2] || value;

    return [String(label).replace(/:\s*$/, ""), displayValue];
  }))
  .filter(([, value]) => value);

// Convert a backend machine record into the product-card shape.
const toProduct = (machine) => {
  const categoryValue = machine.category;
  const categoryName = typeof categoryValue === "string"
    ? categoryValue.trim()
    : categoryValue?.name || machine.categoryName || "Uncategorized";
  const categoryId = machine.categoryId ?? (
    typeof categoryValue === "object" ? categoryValue?.id : ""
  );
  const rawMachineType = String(machine.machineType || "").trim();
  const machineTypeValue = `${rawMachineType} ${categoryName}`.toLowerCase();
  const powerValue = String(machine.power || "").toLowerCase();
  const powerNumber = Number.parseFloat(powerValue);
  const precisionValue = String(machine.precision || "").toLowerCase();
  const precisionNumber = Number.parseFloat(precisionValue);
  const availabilityValue = String(machine.availability || "").toLowerCase();
  const specificationEntries = toSpecificationEntries(machine.specs);
  const specs = toCardSpecificationRows(specificationEntries);

  if (specs.length === 0) {
    [
      ["MACHINE TYPE", rawMachineType],
      ["POWER", machine.power],
      ["PRECISION", machine.precision],
      ["AVAILABILITY", machine.availability],
    ].forEach(([label, value]) => {
      if (value) specs.push([label, value]);
    });
  }

  return {
    ...machine,
    categoryId,
    image: toMediaUrl(machine.image) || fallbackProducts[0]?.image || "",
    gallery: (machine.gallery || [])
      .map((image) => toMediaUrl(typeof image === "string" ? image : image?.imageUrl))
      .filter(Boolean),
    category: categoryName.toUpperCase(),
    categoryKey: toCategoryKey(categoryName),
    searchText: normalizeSearchText(
      [machine.name, machine.model, categoryName, rawMachineType, machine.description]
        .filter(Boolean)
        .join(" "),
    ),
    specificationRows: specificationEntries,
    specificationEntries,
    specs,
    machineType: rawMachineType,
    machineTypeKey: toMachineTypeSlug(rawMachineType),
    machineTypeClass: /turn|lathe/.test(machineTypeValue)
      ? "turning"
      : /5[ -]?axis|five[ -]?axis|universal/.test(machineTypeValue)
        ? "fiveAxis"
        : /mill|cnc/.test(machineTypeValue)
          ? "milling"
          : "",
    power:
      powerValue.includes("heavy") ||
      (Number.isFinite(powerNumber) && powerNumber > 60)
        ? "heavyDuty"
        : powerValue.includes("high") ||
            (Number.isFinite(powerNumber) && powerNumber >= 25)
          ? "highPower"
          : powerValue
            ? "standard"
            : "",
    precision:
      precisionValue.includes("sub-micron") ||
      precisionValue.includes("submicron") ||
      (Number.isFinite(precisionNumber) && precisionNumber <= 0.001)
        ? "subMicron"
        : precisionValue
          ? "standardPrecision"
          : "",
    availability: /stock|ready/.test(availabilityValue)
      ? "inStock"
      : /custom|order|lead/.test(availabilityValue)
        ? "customOrder"
        : "",
  };
};

const productContexts = {
  chint: {
    title: "PRODUCT CHINT",
    description:
      "Explore CHINT low-voltage, power transmission, distribution, and metering solutions for industrial power systems.",
  },
  huawei: {
    title: "PRODUCT HUAWEI",
    description:
      "Explore Huawei smart-energy solutions for residential, commercial, and industrial applications.",
  },
  factory: {
    title: "FACTORY",
    description:
      "Explore factory power transmission, distribution, and power-quality automation capabilities.",
  },
};

// Render the searchable, filterable CHINT product catalog.
const ProductPage = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const collection = searchParams.get("collection");
  const productSlug = searchParams.get("product") || "";
  const selectedMachineTypeOption = MACHINE_TYPE_OPTIONS.find(
    (option) => option.slug === productSlug,
  );
  const initialSearchQuery = searchParams.get("q") || searchParams.get("search") || "";
  const selectedMachineType = selectedMachineTypeOption?.label || "";
  const selectedDivision = collection === "factory" ? "factory" : "chint";
  const productContext = productContexts[collection] || productContexts.chint;
  const [products, setProducts] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalMachines, setTotalMachines] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [compareProducts, setCompareProducts] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState("");
  const [searchTerm, setSearchTerm] = useState(initialSearchQuery);
  const [appliedSearch, setAppliedSearch] = useState(initialSearchQuery);
  const [categoryOptions, setCategoryOptions] = useState([]);
  const [topCategories, setTopCategories] = useState([]);
  const [filterOpen, setFilterOpen] = useState(false);
  const loadRequestRef = useRef(0);

  const loadMachines = useCallback(
    async (pageToLoad) => {
      const requestId = ++loadRequestRef.current;
      setLoading(true);
      setLoadError("");

      try {
        const loadPage = (page) => {
          const query = new URLSearchParams({
            page: String(page),
            division: selectedDivision,
            includeGallery: "false",
          });
          if (selectedMachineType) query.set("machineType", selectedMachineType);

          return fetchCachedJson(
            `${API_BASE_URL}/api/machines?${query.toString()}`,
          );
        };

        const firstResult = await loadPage(pageToLoad);
        if (requestId !== loadRequestRef.current) return;

        const totalPages = Number(firstResult.pagination?.totalPages);
        const newMachines = (Array.isArray(firstResult.data) ? firstResult.data : [])
          .map(toProduct);
        const uniqueMachines = [...new Map(
          newMachines.map((machine) => [String(machine.id), machine]),
        ).values()];
        const totalItems = Number(firstResult.pagination?.totalItems);

        setProducts(uniqueMachines);
        setCurrentPage(pageToLoad);
        setTotalPages(Number.isFinite(totalPages) ? Math.max(1, totalPages) : 1);
        setTotalMachines(
          Number.isFinite(totalItems) ? totalItems : uniqueMachines.length,
        );
      } catch (error) {
        if (requestId === loadRequestRef.current) {
          setLoadError(
            error.message || "Unable to connect to the machine server.",
          );
        }
      } finally {
        if (requestId === loadRequestRef.current) setLoading(false);
      }
    },
    [selectedDivision, selectedMachineType],
  );

  const loadTopCategories = useCallback(async () => {
    try {
      const result = await fetchCachedJson(
        `${API_BASE_URL}/api/categories/top?limit=5&division=${selectedDivision}`,
      );

      setTopCategories(
        (Array.isArray(result.data) ? result.data : []).map((category) => ({
          ...category,
          name: String(category.name || "UNCATEGORIZED")
            .trim()
            .toUpperCase(),
          machineCount: Number(category.machineCount || 0),
          viewCount: Number(category.viewCount || 0),
        })),
      );
    } catch {
      // Category ranking is optional; the local fallback still works with loaded products.
      setTopCategories([]);
    }
  }, [selectedDivision]);

  const loadCategories = useCallback(async () => {
    try {
      const result = await fetchCachedJson(`${API_BASE_URL}/api/categories?division=${selectedDivision}`);

      setCategoryOptions(
        (Array.isArray(result.data) ? result.data : [])
          .filter((category) => category.status !== "inactive")
          .map((category) => ({
            id: category.id,
            name: String(category.name || "").trim(),
            categoryKey: toCategoryKey(category.name),
          }))
          .filter((category) => category.id && category.name),
      );
    } catch {
      setCategoryOptions([]);
    }
  }, [selectedDivision]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setProducts([]);
      setCurrentPage(1);
      setTotalPages(1);
      setTotalMachines(0);
      loadMachines(1);
    }, 0);

    return () => {
      window.clearTimeout(timer);
    };
  }, [loadMachines]);

  useEffect(() => {
    let refreshTimer;
    const refreshVisibleCategories = () => {
      if (document.visibilityState === "visible") void loadTopCategories();
      refreshTimer = window.setTimeout(refreshVisibleCategories, 60 * 1000);
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") void loadTopCategories();
    };

    const initialTimer = window.setTimeout(refreshVisibleCategories, 0);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.clearTimeout(initialTimer);
      window.clearTimeout(refreshTimer);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [loadTopCategories]);

  useEffect(() => {
    const timer = window.setTimeout(loadCategories, 0);

    return () => window.clearTimeout(timer);
  }, [loadCategories]);
  /* =================================================
       FILTER STATE
    ================================================= */

  const [filters, setFilters] = useState({
    categories: {},

    standard: false,
    highPower: false,
    heavyDuty: false,

    subMicron: false,
    standardPrecision: false,

    inStock: false,
    customOrder: false,
  });

  /* =================================================
       HANDLE FILTER
    ================================================= */

  const handleFilter = (name) => {
    setCurrentPage(1);
    setFilters((prev) => ({
      ...prev,
      [name]: !prev[name],
    }));
  };

  const handleCategoryFilter = (categoryId) => {
    const key = String(categoryId);
    setCurrentPage(1);
    setFilters((prev) => ({
      ...prev,
      categories: {
        ...prev.categories,
        [key]: !prev.categories[key],
      },
    }));
  };

  const handleProductSearch = (event) => {
    event.preventDefault();
    setCurrentPage(1);
    const query = searchTerm.trim();
    setAppliedSearch(query);
    const nextParams = new URLSearchParams(searchParams);
    if (query) nextParams.set("q", query);
    else nextParams.delete("q");
    setSearchParams(nextParams, { replace: true });
  };

  /* =================================================
       RESET FILTER
    ================================================= */

  const handleResetFilters = () => {
    setFilters({
      categories: {},

      standard: false,
      highPower: false,
      heavyDuty: false,

      subMicron: false,
      standardPrecision: false,

      inStock: false,
      customOrder: false,
    });
    setSelectedCategory("");
    setSearchTerm("");
    setAppliedSearch("");
    setCurrentPage(1);
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete("product");
    nextParams.delete("q");
    setSearchParams(nextParams);
  };

  const toggleCompareProduct = (product) => {
    setCompareProducts((current) => {
      const productKey = String(product.id);
      const isSelected = current.some((item) => String(item.id) === productKey);
      if (isSelected) return current.filter((item) => String(item.id) !== productKey);
      if (current.length >= 3) return current;
      return [...current, product];
    });
  };

  const popularCategories = useMemo(() => {
    if (selectedMachineTypeOption) {
      const relatedCategoryIds = new Set(
        products
          .filter(
            (product) =>
              product.machineTypeKey === selectedMachineTypeOption.slug,
          )
          .map((product) => String(product.categoryId || ""))
          .filter(Boolean),
      );
      const relatedTopCategories = topCategories.filter((category) =>
        relatedCategoryIds.has(String(category.id)),
      );

      if (relatedTopCategories.length > 0) return relatedTopCategories;
    } else if (topCategories.length > 0) {
      return topCategories;
    }

    const categoryMap = new Map();

    products
      .filter(
        (product) =>
          !selectedMachineTypeOption ||
          product.machineTypeKey === selectedMachineTypeOption.slug,
      )
      .forEach((product) => {
        const name = product.category || "UNCATEGORIZED";
        const current = categoryMap.get(name) || {
          name,
          machineCount: 0,
          viewCount: 0,
        };
        current.machineCount += 1;
        current.viewCount += Number(product.viewCount || 0);
        categoryMap.set(name, current);
      });

    return [...categoryMap.values()]
      .sort(
        (left, right) =>
          right.viewCount - left.viewCount ||
          right.machineCount - left.machineCount,
      )
      .slice(0, 5);
  }, [products, selectedMachineTypeOption, topCategories]);

  const relatedCategoryOptions = useMemo(() => {
    if (!selectedMachineTypeOption) return categoryOptions;

    const relatedCategoryIds = new Set(
      products
        .filter(
          (product) =>
            product.machineTypeKey === selectedMachineTypeOption.slug,
        )
        .map((product) => String(product.categoryId || ""))
        .filter(Boolean),
    );

    return categoryOptions.filter((category) =>
      relatedCategoryIds.has(String(category.id)),
    );
  }, [categoryOptions, products, selectedMachineTypeOption]);

  const categoryKeysById = useMemo(
    () => new Map(
      categoryOptions.map((category) => [String(category.id), category.categoryKey]),
    ),
    [categoryOptions],
  );

  // Resolve selected category IDs once so each product checks two small sets.
  const selectedCategoryFilters = useMemo(() => {
    const ids = new Set();
    const keys = new Set();
    Object.entries(filters.categories).forEach(([categoryId, isSelected]) => {
      if (!isSelected) return;
      ids.add(categoryId);
      const categoryKey = categoryKeysById.get(categoryId);
      if (categoryKey) keys.add(categoryKey);
    });
    return { ids, keys };
  }, [filters.categories, categoryKeysById]);

  /* =================================================
       CHECK ACTIVE FILTER GROUP
    ================================================= */

  const hasCategoryFilter = selectedCategoryFilters.ids.size > 0;

  const hasPowerFilter =
    filters.standard || filters.highPower || filters.heavyDuty;

  const hasPrecisionFilter = filters.subMicron || filters.standardPrecision;

  const hasAvailabilityFilter = filters.inStock || filters.customOrder;
  const normalizedSearch = normalizeSearchText(appliedSearch);
  const selectedCategoryKey = toCategoryKey(selectedCategory);
  const randomizedProducts = useMemo(
    () => shuffleProducts(products),
    [products],
  );

  /* =================================================
       FILTER PRODUCTS
    ================================================= */

  const filteredProducts = useMemo(() => {
    return randomizedProducts
      .filter((product) => {
        const searchMatch = searchMatchesNormalized(product.searchText, normalizedSearch);
        const categoryMatch =
          !selectedCategoryKey || product.categoryKey === selectedCategoryKey;
        const productCategoryId = String(product.categoryId || "");
        const productCategoryKey = product.categoryKey || toCategoryKey(product.category);
        const apiCategoryMatch =
          !hasCategoryFilter ||
          selectedCategoryFilters.ids.has(productCategoryId)
          || selectedCategoryFilters.keys.has(productCategoryKey);
        const machineTypeMatch =
          !selectedMachineTypeOption ||
          product.machineTypeKey === selectedMachineTypeOption.slug;

        /*
         * MACHINE TYPE
         */
        /*
         * POWER
         */
        const powerMatch = !hasPowerFilter || filters[product.power];

        /*
         * PRECISION
         */
        const precisionMatch =
          !hasPrecisionFilter || filters[product.precision];

        /*
         * AVAILABILITY
         */
        const availabilityMatch =
          !hasAvailabilityFilter || filters[product.availability];

        /*
         * Product must match
         * every active filter group
         */
        return (
          searchMatch &&
          machineTypeMatch &&
          categoryMatch &&
          apiCategoryMatch &&
          powerMatch &&
          precisionMatch &&
          availabilityMatch
        );
      });
  }, [
    randomizedProducts,
    filters,
    selectedCategoryFilters,
    hasCategoryFilter,
    hasPowerFilter,
    hasPrecisionFilter,
    hasAvailabilityFilter,
    normalizedSearch,
    selectedCategoryKey,
    selectedMachineTypeOption,
  ]);

  /* =================================================
       RETURN
    ================================================= */

  return (
    <div className={`product-page product-page-${selectedDivision}`}>
      {/* =================================================
                HERO
            ================================================= */}

      <section className="product-hero">
        <div className="product-hero-overlay"></div>

        <div className="product-hero-content">
          <div className="product-category">
            <span>//</span> CATEGORY
          </div>

          <h1>{productContext.title}</h1>

          <p>{productContext.description}</p>
        </div>
      </section>

      {/* =================================================
                PRODUCT AREA
            ================================================= */}

      <section className="product-section">
        <div className="product-layout">
          {/* =================================================
                        FILTER SIDEBAR
                    ================================================= */}

          <aside className="product-filter">
            <button
              type="button"
              className="mobile-filter-toggle"
              aria-expanded={filterOpen}
              aria-controls="product-filter-content"
              onClick={() => setFilterOpen((open) => !open)}
            >
              <span>Filter by</span>
              <span className="mobile-filter-toggle-icon" aria-hidden="true">{filterOpen ? "−" : "+"}</span>
            </button>

            <div className={`product-filter-content${filterOpen ? " is-open" : ""}`} id="product-filter-content">
            <h3>FILTER PARAMETERS</h3>

            {/* CATEGORY */}

            <div className="filter-group">
              <h4>CATEGORY</h4>

              {relatedCategoryOptions.length ? (
                relatedCategoryOptions.map((category) => (
                  <label key={category.id}>
                    <input
                      type="checkbox"
                      checked={Boolean(filters.categories[String(category.id)])}
                      onChange={() => handleCategoryFilter(category.id)}
                    />

                    <span>{category.name}</span>
                  </label>
                ))
              ) : (
                <span className="product-filter-empty">
                  No categories available.
                </span>
              )}
            </div>

            {/* POWER OUTPUT */}

            <div className="filter-group">
              <h4>POWER OUTPUT</h4>

              <label>
                <input
                  type="checkbox"
                  checked={filters.standard}
                  onChange={() => handleFilter("standard")}
                />

                <span>Standard (&lt; 25kW)</span>
              </label>

              <label>
                <input
                  type="checkbox"
                  checked={filters.highPower}
                  onChange={() => handleFilter("highPower")}
                />

                <span>High Power (25kW - 60kW)</span>
              </label>

              <label>
                <input
                  type="checkbox"
                  checked={filters.heavyDuty}
                  onChange={() => handleFilter("heavyDuty")}
                />

                <span>Heavy Duty (&gt; 60kW)</span>
              </label>
            </div>

            {/* PRECISION */}

            <div className="filter-group">
              <h4>PRECISION LEVEL</h4>

              <label>
                <input
                  type="checkbox"
                  checked={filters.subMicron}
                  onChange={() => handleFilter("subMicron")}
                />

                <span>Sub-Micron (0.001mm)</span>
              </label>

              <label>
                <input
                  type="checkbox"
                  checked={filters.standardPrecision}
                  onChange={() => handleFilter("standardPrecision")}
                />

                <span>Standard (0.005mm)</span>
              </label>
            </div>

            {/* AVAILABILITY */}

            <div className="filter-group">
              <h4>AVAILABILITY</h4>

              <label>
                <input
                  type="checkbox"
                  checked={filters.inStock}
                  onChange={() => handleFilter("inStock")}
                />

                <span>In Stock / Ready to Ship</span>
              </label>

              <label>
                <input
                  type="checkbox"
                  checked={filters.customOrder}
                  onChange={() => handleFilter("customOrder")}
                />

                <span>Custom Order / Lead-time</span>
              </label>
            </div>

            {/* RESET */}

            <button
              type="button"
              className="reset-filter-button"
              onClick={handleResetFilters}
            >
              RESET FILTERS
            </button>

            {/* SUPPORT */}

            <div className="technical-support">
              <h4>TECHNICAL SUPPORT</h4>

              <p>
                Download our full CNC catalog in high-resolution PDF format.
              </p>

              <button type="button">
                <span>⇩</span>
                DOWNLOAD CATALOG
              </button>
            </div>
            </div>
          </aside>

          {/* =================================================
                        PRODUCTS
                    ================================================= */}

          <div className="product-content">
            <form
              className="product-search"
              role="search"
              onSubmit={handleProductSearch}
            >
              <label
                className="product-search-label"
                htmlFor="product-search-input"
              >
                SEARCH PRODUCTS
              </label>
              <div className="product-search-controls">
                <input
                  id="product-search-input"
                  type="search"
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                  placeholder="Search by product, model, or category"
                  aria-label="Search products"
                />
                <button type="submit">SEARCH</button>
                {appliedSearch && (
                  <button
                    type="button"
                    className="product-search-clear"
                    onClick={() => {
                      setSearchTerm("");
                      setAppliedSearch("");
                    }}
                  >
                    CLEAR
                  </button>
                )}
              </div>
            </form>

            {popularCategories.length > 0 && (
              <section
                className="product-popular-categories"
                aria-label="Most viewed categories"
              >
                <div className="product-popular-heading">
                  <span>TOP CATEGORIES</span>
                  <strong>Most viewed by customers</strong>
                </div>
                <div className="product-popular-list">
                  <button
                    type="button"
                    className={`product-popular-category ${!selectedCategory ? "active" : ""}`}
                    onClick={() => { setSelectedCategory(""); setCurrentPage(1); }}
                  >
                    All categories
                  </button>
                  {popularCategories.map((category) => (
                    <button
                      type="button"
                      className={`product-popular-category ${selectedCategory === category.name ? "active" : ""}`}
                      key={category.name}
                      onClick={() => { setSelectedCategory(category.name); setCurrentPage(1); }}
                    >
                      <span>{category.name}</span>
                      <small>{category.viewCount} views</small>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {/* RESULT COUNT */}

            <div className="product-result-header">
              <span>
                SHOWING {filteredProducts.length} MACHINES ON PAGE {currentPage} OF {totalMachines} TOTAL
              </span>
            </div>

            {compareProducts.length > 0 && (
              <section className="product-compare-panel" aria-labelledby="product-compare-title">
                <div className="product-compare-heading">
                  <div>
                    <span>PRODUCT COMPARISON</span>
                    <h2 id="product-compare-title">Selected products ({compareProducts.length}/3)</h2>
                  </div>
                  <button type="button" className="product-compare-clear" onClick={() => setCompareProducts([])}>
                    CLEAR ALL
                  </button>
                </div>
                <div className="product-compare-grid">
                  {compareProducts.map((product) => (
                    <article className="product-compare-card" key={product.id}>
                      <button
                        type="button"
                        className="product-compare-remove"
                        aria-label={`Remove ${product.name} from comparison`}
                        onClick={() => toggleCompareProduct(product)}
                      >
                        ×
                      </button>
                      <span>{product.category}</span>
                      <strong>{product.name}</strong>
                      <small>{product.model}</small>
                    </article>
                  ))}
                </div>
                {compareProducts.length >= 3 && <p className="product-compare-hint">Remove a product to compare a different one.</p>}
              </section>
            )}

            {/* PRODUCT GRID */}

            {loading && products.length === 0 ? (
              <div className="no-products">
                <h3>LOADING MACHINES</h3>
                <p>Fetching machines from the catalog...</p>
              </div>
            ) : filteredProducts.length > 0 ? (
              <div className="product-grid">
                {filteredProducts.map((product) => (
                  <article className="product-card" key={product.id}>
                    {/* IMAGE */}

                    <div className="product-image">
                      {product.badge && (
                        <span className="product-badge">{product.badge}</span>
                      )}

                      <img src={product.image} alt={product.name} loading="lazy" decoding="async" />
                    </div>

                    {/* BODY */}

                    <div className="product-card-body">
                      <div className="product-card-heading">
                        <span className="product-card-category">
                          {product.category}
                        </span>

                        <span className="product-model">{product.model}</span>
                      </div>

                      <h2>{product.name}</h2>

                      <div className="product-specs">
                        {(product.specs || [])
                          .slice(0, 2)
                          .map(([label, value]) => (
                            <div className="product-spec" key={label}>
                              <span>{label}</span>

                              <strong>{value}</strong>
                            </div>
                          ))}
                      </div>

                      <button
                        type="button"
                        className="configure-button"
                        onClick={() =>
                          navigate(`/product/${product.id}`, {
                            state: { product },
                          })
                        }
                      >
                        CONFIGURE SPECIFICATION
                      </button>

                      <button
                        type="button"
                        className="compare-button"
                        aria-pressed={compareProducts.some((item) => String(item.id) === String(product.id))}
                        onClick={() => toggleCompareProduct(product)}
                      >
                        {compareProducts.some((item) => String(item.id) === String(product.id)) ? "REMOVE FROM COMPARE" : "ADD TO COMPARE"}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              /* NO PRODUCTS */

              <div className="no-products">
                <h3>NO PRODUCTS FOUND</h3>

                <p>Try changing your filter parameters.</p>

                <button type="button" onClick={handleResetFilters}>
                  RESET FILTERS
                </button>
              </div>
            )}

            {loadError && (
              <p className="product-load-error" role="alert">
                {loadError}
              </p>
            )}

            {loadError ? (
              <div className="product-load-more">
                <button type="button" onClick={() => loadMachines(currentPage)} disabled={loading}>
                  {loading ? "LOADING PRODUCTS..." : "RETRY LOADING PRODUCTS"}
                </button>
              </div>
            ) : totalPages > 1 && (
              <nav className="product-pagination" aria-label="Chint product pages">
                <button type="button" onClick={() => loadMachines(currentPage - 1)} disabled={loading || currentPage === 1} aria-label="Previous page">‹</button>
                {getPaginationItems(totalPages, currentPage).map((item) => item === "ellipsis-start" || item === "ellipsis-end"
                  ? <span key={item} aria-hidden="true">…</span>
                  : <button type="button" key={item} className={item === currentPage ? "pagination-active" : ""} onClick={() => loadMachines(item)} disabled={loading} aria-current={item === currentPage ? "page" : undefined}>{item}</button>)}
                <button type="button" onClick={() => loadMachines(currentPage + 1)} disabled={loading || currentPage === totalPages} aria-label="Next page">›</button>
              </nav>
            )}
          </div>
        </div>
      </section>
      <EngineeringSection />
    </div>
  );
};

export default ProductPage;
