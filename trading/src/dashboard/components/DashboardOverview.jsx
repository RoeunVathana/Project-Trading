// Use memoized chart calculations and local catalog selection state.
import { useMemo, useState } from "react";
import { CATEGORY_COLORS, RESOURCE_CONFIG } from "../dashboardConfig";
import { useLanguage } from "../../frontend/components/LanguageContext";

// Group resource counters by the two catalog divisions shown in the overview.
const CHINT_RESOURCES = ["machines", "categories", "gallery", "specs", "pdfs"];
const HUAWEI_RESOURCES = ["huawei", "huaweiCategories", "huaweiImages", "huaweiPdfs"];

// Normalize all supported Huawei category relationship shapes into an array.
const getHuaweiCategoryIds = (product) => {
  if (Array.isArray(product?.categoryIds) && product.categoryIds.length) return product.categoryIds;
  if (typeof product?.categoryIds === "string" && product.categoryIds.trim()) {
    return product.categoryIds.split(",").map((value) => value.trim()).filter(Boolean);
  }
  if (product?.category?.id) return [product.category.id];
  return product?.categoryId ? [product.categoryId] : [];
};

// Build a CSS donut gradient from chart item values.
const makeDonutBackground = (items, total) => {
  if (!total) return "conic-gradient(var(--theme-surface-3) 0deg 360deg)";
  let start = 0;
  const segments = items
    .filter((item) => item.value > 0)
    .map((item, index) => {
      const end = start + (item.value / total) * 360;
      const segment = `${CATEGORY_COLORS[index % CATEGORY_COLORS.length]} ${start}deg ${end}deg`;
      start = end;
      return segment;
    });
  return `conic-gradient(${segments.join(", ")})`;
};

// Render dashboard summary cards, charts, and catalog shortcuts.
const DashboardOverview = ({
  records,
  loading,
  categoryStats,
  topCategoryStats,
  categoryTotal,
  categoryDonutBackground,
  largestCategoryViewCount,
  openCreate,
  setCurrentSection,
  canCreateResource,
}) => {
  // Let the user switch overview statistics between catalog divisions.
  const [catalog, setCatalog] = useState("chint");
  const { translateText } = useLanguage();
  const localizedText = (value) => translateText(value, value);
  const isHuawei = catalog === "huawei";

  const huaweiCategoryStats = useMemo(() => {
    const productCounts = new Map();

    records.huawei.forEach((product) => {
      // Count each product once per category even if the API returns duplicate
      // category IDs. This keeps the calculation linear as the catalog grows.
      new Set(getHuaweiCategoryIds(product).map((categoryId) => String(categoryId)))
        .forEach((categoryId) => {
          productCounts.set(categoryId, (productCounts.get(categoryId) || 0) + 1);
        });
    });

    return records.huaweiCategories
      .map((category) => ({
        ...category,
        value: productCounts.get(String(category.id)) || 0,
      }))
      .sort((left, right) => right.value - left.value || Number(left.displayOrder || 0) - Number(right.displayOrder || 0));
  }, [records.huawei, records.huaweiCategories]);

  const huaweiCategoryTotal = huaweiCategoryStats.reduce((total, category) => total + category.value, 0);
  const huaweiDonutBackground = useMemo(
    () => makeDonutBackground(huaweiCategoryStats, huaweiCategoryTotal),
    [huaweiCategoryStats, huaweiCategoryTotal],
  );
  const activeCategoryStats = isHuawei
    ? huaweiCategoryStats
    : categoryStats.map((category) => ({ ...category, value: category.machineCount }));
  const activeCategoryTotal = isHuawei ? records.huawei.length : categoryTotal;
  const activeDonutBackground = isHuawei ? huaweiDonutBackground : categoryDonutBackground;
  const activeTopCategories = isHuawei ? huaweiCategoryStats : topCategoryStats;
  const activeLargestCategoryValue = isHuawei
    ? Math.max(1, ...huaweiCategoryStats.map((category) => category.value))
    : largestCategoryViewCount;
  const resourceKeys = isHuawei ? HUAWEI_RESOURCES : CHINT_RESOURCES;
  const primaryResource = isHuawei ? "huawei" : "machines";
  const categoryResource = isHuawei ? "huaweiCategories" : "categories";
  const brandLabel = isHuawei ? "HUAWEI" : "CHINT";
  const recordsForRecent = isHuawei ? records.huawei : records.machines;
  const recentRecords = useMemo(
    () => [...recordsForRecent]
      .sort((left, right) => Number(right.id) - Number(left.id))
      .slice(0, 5),
    [recordsForRecent],
  );
  const hasCreateAction = resourceKeys.some((key) => canCreateResource(key));

  return (
    <>
      <section className="dashboard-page-heading overview-heading">
        <div>
          <span className="dashboard-eyebrow">{localizedText(`EFSAN ${brandLabel} / ${isHuawei ? "PRODUCT" : "INVENTORY"}`)}</span>
          <h1>{localizedText(isHuawei ? "Huawei Product Management" : "CHINT Inventory Management")}</h1>
          <p>{localizedText(isHuawei ? "Manage Huawei products, categories, gallery images, and technical PDFs." : "Manage CHINT inventory, categories, and technical resources.")}</p>
        </div>
        <div className="dashboard-catalog-switcher" aria-label={localizedText("Product catalog")}>
          <button type="button" className={!isHuawei ? "is-active" : ""} onClick={() => setCatalog("chint")}>CHINT</button>
          <button type="button" className={isHuawei ? "is-active" : ""} onClick={() => setCatalog("huawei")}>HUAWEI</button>
        </div>
        {canCreateResource(primaryResource) && (
          <button type="button" className="dashboard-primary-button" onClick={() => openCreate(primaryResource)}>
          <span>+</span> {localizedText(isHuawei ? "Add product" : "Add CHINT product")}
          </button>
        )}
      </section>

      <section className="dashboard-metrics" aria-label={`${brandLabel} catalog totals`}>
        {(isHuawei
          ? [
              ["Total products", records.huawei.length, "H", "Huawei catalog"],
              ["Categories", records.huaweiCategories.length, "C", "Product groups"],
              ["Gallery images", records.huaweiImages.length, "G", "Product media"],
              ["PDF documents", records.huaweiPdfs.length, "P", "Technical library"],
            ]
          : [
              ["Total CHINT products", records.machines.length, "M", "CHINT inventory"],
              ["Categories", records.categories.length, "C", "CHINT product groups"],
              ["Gallery images", records.gallery.length, "G", "Visual resources"],
              ["PDF documents", records.pdfs.length, "P", "Technical library"],
            ]
        ).map(([label, value, icon, caption]) => (
          <article className="dashboard-metric-card" key={label}>
            <div className="metric-card-top"><span>{localizedText(label)}</span><b>{icon}</b></div>
            <strong>{loading ? "—" : value}</strong>
            <small>{localizedText(isHuawei && caption === "Huawei catalog" ? "Product catalog" : caption)}</small>
          </article>
        ))}
      </section>

      <section className="dashboard-overview-insights">
        <article className="dashboard-panel category-distribution-panel">
          <div className="dashboard-panel-heading">
            <div><span className="panel-kicker">{localizedText(`${brandLabel} CATALOG MIX`)}</span><h2>{localizedText(isHuawei ? "Products by category" : "CHINT products by category")}</h2></div>
            <span className="insight-period">{localizedText(isHuawei ? "Published catalog" : "All inventory")}</span>
          </div>
          <div className="category-distribution-content">
              <div className="category-donut" style={{ background: activeDonutBackground }}>
              <div><strong>{activeCategoryTotal}</strong><span>products</span></div>
            </div>
            <div className="category-legend">
              {activeCategoryStats.length ? activeCategoryStats.slice(0, 5).map((category, index) => (
                <div className="category-legend-row" key={category.id}>
                  <i style={{ background: CATEGORY_COLORS[index % CATEGORY_COLORS.length] }} />
                  <span>{localizedText(category.name)}</span>
                  <strong>{category.value}</strong>
                </div>
              )) : <p className="dashboard-insight-empty">{localizedText(isHuawei ? "Add Huawei products and categories to see the catalog mix." : "Add CHINT products and categories to see the catalog mix.")}</p>}
            </div>
          </div>
        </article>

        <article className="dashboard-panel category-ranking-panel">
          <div className="dashboard-panel-heading">
            <div><span className="panel-kicker">{localizedText(`${brandLabel} CATALOG`)}</span><h2>{localizedText(isHuawei ? "Products by category" : "Most viewed categories")}</h2></div>
            <button type="button" className="text-button" onClick={() => setCurrentSection(categoryResource)}>{localizedText("View all")} <span>→</span></button>
          </div>
          <div className="category-bars">
            {activeTopCategories.length ? activeTopCategories.slice(0, 5).map((category, index) => {
              const value = isHuawei ? category.value : category.viewCount;
              return (
                <div className="category-bar-row" key={category.id}>
                  <div className="category-bar-label"><span>{localizedText(category.name)}</span><strong>{value} {localizedText(isHuawei ? "products" : "views")}</strong></div>
                  <div className="category-bar-track">
                    <span style={{
                      width: `${Math.max(value ? 8 : 0, value / activeLargestCategoryValue * 100)}%`,
                      background: CATEGORY_COLORS[index % CATEGORY_COLORS.length],
                    }} />
                  </div>
                </div>
              );
            }) : <p className="dashboard-insight-empty">{localizedText(isHuawei ? "No HUAWEI category data yet." : "No CHINT category data yet.")}</p>}
          </div>
        </article>
      </section>

      <section className="dashboard-overview-grid">
        <article className="dashboard-panel overview-machine-panel">
          <div className="dashboard-panel-heading">
            <div><span className="panel-kicker">{localizedText(`${brandLabel} CATALOG`)}</span><h2>{localizedText(isHuawei ? "Recently added products" : "Recently added CHINT products")}</h2></div>
            <button type="button" className="text-button" onClick={() => setCurrentSection(primaryResource)}>{localizedText("View all")} <span>→</span></button>
          </div>
          {recentRecords.length ? (
            <div className="recent-machine-list">
              {recentRecords.map((record) => {
                const title = isHuawei ? (record.productName || record.name || record.modelCode) : record.name;
                const model = isHuawei ? (record.modelCode || record.model) : record.model;
                const category = isHuawei ? (record.category?.name || record.categoryName || "Uncategorized") : (record.category?.name || "Uncategorized");
                return (
                  <div className="recent-machine-row" key={record.id}>
                    <div className="recent-machine-icon">{isHuawei ? "H" : title?.slice(0, 1).toUpperCase() || "M"}</div>
                    <div className="recent-machine-info"><strong>{localizedText(title)}</strong><span>{localizedText(model)} · {localizedText(category)}</span></div>
                    <span className="recent-machine-id">#{String(record.id).padStart(3, "0")}</span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="dashboard-empty-mini"><span>{localizedText(`NO ${brandLabel} RECORDS YET`)}</span><p>{localizedText(isHuawei ? "Add your first Huawei product to populate the catalog." : "Add your first CHINT product to populate the catalog.")}</p></div>
          )}
        </article>

        <article className="dashboard-panel quick-actions-panel">
            <div className="dashboard-panel-heading">
            <div><span className="panel-kicker">{localizedText(`${brandLabel} SHORTCUTS`)}</span><h2>{localizedText("Quick actions")}</h2></div>
          </div>
          <div className="quick-actions-list">
            {resourceKeys.filter((key) => canCreateResource(key)).map((key) => (
              <button type="button" key={key} onClick={() => openCreate(key)}>
                <span className="quick-action-mark">{RESOURCE_CONFIG[key].icon}</span>
                <span>{localizedText(`Add ${RESOURCE_CONFIG[key].singular}`)}</span>
                <b>+</b>
              </button>
            ))}
            {!hasCreateAction && <p className="dashboard-insight-empty">{localizedText("Ask an administrator to assign create permission for this catalog.")}</p>}
          </div>
        </article>
      </section>
    </>
  );
};

export default DashboardOverview;
