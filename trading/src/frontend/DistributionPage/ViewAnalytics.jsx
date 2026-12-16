// Load and display top product/category view counts.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getRankingSummary, normalizeRanking } from "./viewAnalytics";
import "./ViewAnalytics.css";

// Normalize the backend URL used by analytics requests.
const API_BASE_URL = (import.meta.env.VITE_API_URL || "http://localhost:3000").replace(/\/$/, "");
const ENDPOINTS = {
  products: "/api/machines/top?limit=5",
  categories: "/api/categories/top?limit=5",
};
const REFRESH_INTERVAL_SECONDS = 15;
const REFRESH_INTERVAL_MS = REFRESH_INTERVAL_SECONDS * 1_000;
const REQUEST_TIMEOUT_MS = 10_000;
// number renders or coordinates this feature's reusable process.
const number = (value) => value.toLocaleString();

// createInitialState handles the related user action and updates the feature state.
const createInitialState = () => ({
  items: [],
  loading: true,
  error: false,
  updatedAt: null,
});

// getKindLabel loads or reads the data required by the next process step.
const getKindLabel = (kind) => (kind === "products" ? "Product" : "Category");

// Icon renders or coordinates this feature's reusable process.
const Icon = ({ name }) => (
  <svg
    className="va-icon"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.7"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {name === "refresh" ? (
      <>
        <path d="M20 7v5h-5M4 17v-5h5" />
        <path d="M6 7a7 7 0 0 1 12-2l2 3M4 16l2 3a7 7 0 0 0 12-2" />
      </>
    ) : (
      <>
        <path d="M4 20h16M7 16v-4m5 4V5m5 11V9" />
        <path d="M4 4v16" />
      </>
    )}
  </svg>
);

// useViewAnalytics renders or coordinates this feature's reusable process.
const useViewAnalytics = () => {
  const [analytics, setAnalytics] = useState({
    products: createInitialState(),
    categories: createInitialState(),
  });
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let disposed = false;
    let refreshTimer;
    let requestTimeout;
    let controller;

    const loadAnalytics = async () => {
      if (document.visibilityState === "hidden") {
        refreshTimer = window.setTimeout(loadAnalytics, REFRESH_INTERVAL_MS);
        return;
      }

      controller = new AbortController();
      requestTimeout = window.setTimeout(
        () => controller.abort(),
        REQUEST_TIMEOUT_MS,
      );

      setAnalytics((currentAnalytics) => ({
        products: { ...currentAnalytics.products, loading: true },
        categories: { ...currentAnalytics.categories, loading: true },
      }));

      const endpoints = Object.entries(ENDPOINTS);
      const results = await Promise.allSettled(
        endpoints.map(async ([kind, endpoint]) => {
          const response = await fetch(`${API_BASE_URL}${endpoint}`, {
            signal: controller.signal,
          });
          const payload = await response.json();

          if (
            !response.ok ||
            payload.success === false ||
            !Array.isArray(payload.data)
          ) {
            throw new Error("Analytics unavailable");
          }

          return { kind, items: normalizeRanking(payload.data, kind) };
        }),
      );

      window.clearTimeout(requestTimeout);
      if (disposed) return;

      const updatedAt = Date.now();
      setAnalytics((currentAnalytics) => {
        const nextAnalytics = { ...currentAnalytics };

        results.forEach((result, index) => {
          const [kind] = endpoints[index];

          if (result.status === "fulfilled") {
            nextAnalytics[kind] = {
              items: result.value.items,
              loading: false,
              error: false,
              updatedAt,
            };
            return;
          }

          // Keep the last successful results visible if a refresh fails.
          nextAnalytics[kind] = {
            ...currentAnalytics[kind],
            loading: false,
            error: true,
          };
        });

        return nextAnalytics;
      });

      refreshTimer = window.setTimeout(loadAnalytics, REFRESH_INTERVAL_MS);
    };

    refreshTimer = window.setTimeout(loadAnalytics, 0);

    return () => {
      disposed = true;
      window.clearTimeout(refreshTimer);
      window.clearTimeout(requestTimeout);
      controller?.abort();
    };
  }, [refreshKey]);

  return {
    ...analytics,
    refresh: () => setRefreshKey((currentKey) => currentKey + 1),
  };
};

// StateMessage renders or coordinates this feature's reusable process.
const StateMessage = ({ state, kind, onRetry }) => {
  if (state.loading) {
    return (
      <div className="va-skeleton" role="status">
        <span className="va-sr-only">Loading {kind} views...</span>
        {Array.from({ length: 5 }, (_, index) => (
          <div key={index} />
        ))}
      </div>
    );
  }

  const kindLabel = getKindLabel(kind);
  const title = state.error
    ? `${kindLabel} views are unavailable`
    : `No ${kindLabel.toLowerCase()} views yet`;
  const message = state.error
    ? "The analytics service could not be reached. Try refreshing in a moment."
    : "Rankings will appear as customers open product detail pages.";

  return (
    <div className="va-state" role="status">
      <Icon name="chart" />
      <h4>{title}</h4>
      <p>{message}</p>
      {state.error && (
        <button className="va-retry" type="button" onClick={onRetry}>
          Try Again
        </button>
      )}
    </div>
  );
};

// ItemName renders or coordinates this feature's reusable process.
const ItemName = ({ item, kind, className }) => {
  if (kind === "products") {
    return (
      <Link className={className} to={`/product/${item.id}`}>
        {item.name}
      </Link>
    );
  }

  return <span className={className}>{item.name}</span>;
};

// getItemMeta loads or reads the data required by the next process step.
const getItemMeta = (item, kind) => {
  if (kind === "products") return item.categoryName;

  const productLabel = item.machineCount === 1 ? "product" : "products";
  return `${number(item.machineCount)} ${productLabel} · ${item.division}`;
};

// RankingChart renders or coordinates this feature's reusable process.
const RankingChart = ({ kind, state, onRetry }) => {
  const { maximum, total } = getRankingSummary(state.items);
  const kindLabel = getKindLabel(kind);

  return (
    <article
      className={`va-chart-card va-chart-card--${kind}`}
      aria-labelledby={`va-${kind}-title`}
      aria-busy={state.loading}
    >
      <header className="va-chart-heading">
        <div>
          <h3 id={`va-${kind}-title`}>Most-viewed {kind}</h3>
          <p>
            {kind === "products"
              ? "Products ranked by recorded detail views"
              : "Combined views of all products in each active category"}
          </p>
        </div>
        {state.items.length > 0 && (
          <span className="va-total">
            <strong>{number(total)}</strong>
            <small>views in top {state.items.length}</small>
          </span>
        )}
      </header>

      {state.error && state.items.length > 0 && (
        <p className="va-error" role="status">
          Could not refresh. Showing the last successfully loaded counts.
        </p>
      )}

      {state.items.length ? (
        <>
          <ol
            className="va-ranking"
            aria-label={`${kindLabel} ranking, highest views first`}
          >
            {state.items.map((item, index) => {
              const rank = String(index + 1).padStart(2, "0");
              const barWidth = `${(item.viewCount / maximum) * 100}%`;
              const viewLabel = item.viewCount === 1 ? "view" : "views";

              return (
                <li className="va-ranking-item" key={item.id}>
                  <div className="va-row-heading">
                    <span className="va-rank" aria-label={`Rank ${index + 1}`}>
                      {rank}
                    </span>
                    <div className="va-row-copy">
                      <ItemName item={item} kind={kind} className="va-name" />
                      <span className="va-row-meta">
                        {getItemMeta(item, kind)}
                      </span>
                    </div>
                    <strong className="va-count">
                      {number(item.viewCount)}
                      <small>{viewLabel}</small>
                    </strong>
                  </div>
                  <div className="va-track" aria-hidden="true">
                    <span style={{ width: barWidth }} />
                  </div>
                </li>
              );
            })}
          </ol>
          <footer className="va-chart-footer" aria-hidden="true">
            <span>0</span>
            <span>{number(maximum)} views</span>
          </footer>
        </>
      ) : (
        <StateMessage state={state} kind={kind} onRetry={onRetry} />
      )}
    </article>
  );
};

// getRefreshStatus loads or reads the data required by the next process step.
const getRefreshStatus = (isLoading, hasError, lastUpdated) => {
  if (isLoading) return "Updating views...";
  if (hasError) return "Some view data is unavailable";

  return `Updated ${new Date(lastUpdated).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  })}`;
};

// ViewAnalytics renders or coordinates this feature's reusable process.
const ViewAnalytics = () => {
  const { products, categories, refresh } = useViewAnalytics();
  const [leaderKind, setLeaderKind] = useState("products");
  const leaderState = leaderKind === "products" ? products : categories;
  const leaders = leaderState.items.slice(0, 4);
  const { total } = getRankingSummary(leaders);
  const isLoading = products.loading || categories.loading;
  const hasError = products.error || categories.error;
  const lastUpdated = Math.max(products.updatedAt || 0, categories.updatedAt || 0);
  const refreshStatus = getRefreshStatus(isLoading, hasError, lastUpdated);

  return (
    <div className="view-analytics">
      <section className="distribution-section va-charts" aria-labelledby="va-title">
        <header className="va-section-heading">
          <div>
            <p className="va-eyebrow">Customer Interest</p>
            <h2 id="va-title">Most-viewed products &amp; categories</h2>
            <p>
              Recorded product-detail views from the CHINT and factory catalog,
              ranked highest first.
            </p>
          </div>
          <div className="va-refresh-tools">
            <span className="va-refresh-status">{refreshStatus}</span>
            <button
              className="va-refresh"
              type="button"
              onClick={refresh}
              disabled={isLoading}
            >
              <Icon name="refresh" />
              Refresh
            </button>
          </div>
        </header>

        <div className="va-chart-grid">
          <RankingChart kind="products" state={products} onRetry={refresh} />
          <RankingChart kind="categories" state={categories} onRetry={refresh} />
        </div>
      </section>

      <section
        className="distribution-section va-leaders"
        aria-labelledby="va-leaders-title"
      >
        <header className="va-section-heading">
          <div>
            <p className="va-eyebrow">View Ranking</p>
            <h2 id="va-leaders-title">What customers view most</h2>
            <p>The four most-viewed {leaderKind} in the current ranking.</p>
          </div>
          <div className="va-switch" role="group" aria-label="Choose ranking">
            <button
              className={leaderKind === "products" ? "is-active" : ""}
              type="button"
              aria-pressed={leaderKind === "products"}
              onClick={() => setLeaderKind("products")}
            >
              Products
            </button>
            <button
              className={leaderKind === "categories" ? "is-active" : ""}
              type="button"
              aria-pressed={leaderKind === "categories"}
              onClick={() => setLeaderKind("categories")}
            >
              Categories
            </button>
          </div>
        </header>

        {leaderState.error && leaders.length > 0 && (
          <p className="va-error">
            Showing the last successfully loaded ranking.
          </p>
        )}

        {leaders.length ? (
          <>
            <div className={`va-leader-grid va-chart-card--${leaderKind}`}>
              {leaders.map((item, index) => {
                const share = (item.viewCount / total) * 100;
                const rank = String(index + 1).padStart(2, "0");
                const viewLabel = item.viewCount === 1 ? "view" : "views";

                return (
                  <article className="va-leader-card" key={item.id}>
                    <div className="va-leader-top">
                      <span className="va-rank">{rank}</span>
                      <span className="va-leader-share">
                        {share.toFixed(1)}% of shown views
                      </span>
                    </div>
                    <h3>
                      <ItemName item={item} kind={leaderKind} />
                    </h3>
                    <p className="va-leader-meta">
                      {getItemMeta(item, leaderKind)}
                    </p>
                    <p className="va-leader-count">
                      <strong>{number(item.viewCount)}</strong>
                      <span>{viewLabel}</span>
                    </p>
                    <div className="va-track" aria-hidden="true">
                      <span style={{ width: `${share}%` }} />
                    </div>
                  </article>
                );
              })}
            </div>
            <p className="va-leader-note">
              {number(total)} views across these {leaders.length} {leaderKind}.
              Percentages compare the items shown. Counts refresh every{" "}
              {REFRESH_INTERVAL_SECONDS} seconds and represent visits, not
              unique customers.
            </p>
          </>
        ) : (
          <StateMessage state={leaderState} kind={leaderKind} onRetry={refresh} />
        )}
      </section>
    </div>
  );
};

export default ViewAnalytics;
