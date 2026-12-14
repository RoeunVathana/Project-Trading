// Keep table pagination local while resource data remains in DashboardPage.
import { useState } from "react";
import { TABLE_COLUMNS } from "../dashboardConfig";
import { useLanguage } from "../../frontend/components/LanguageContext";

// Build compact pagination items with ellipses for long lists.
const getPaginationItems = (pageCount, currentPage) => {
  if (pageCount <= 7) {
    return Array.from({ length: pageCount }, (_, index) => index + 1);
  }

  if (currentPage <= 4) {
    return [1, 2, 3, 4, 5, "ellipsis-end", pageCount];
  }

  if (currentPage >= pageCount - 3) {
    return [1, "ellipsis-start", pageCount - 4, pageCount - 3, pageCount - 2, pageCount - 1, pageCount];
  }

  return [1, "ellipsis-start", currentPage - 1, currentPage, currentPage + 1, "ellipsis-end", pageCount];
};

// Render one configured resource table and its actions.
const ResourceSection = ({
  activeSection,
  activeConfig,
  filteredRecords,
  loading,
  search,
  loadData,
  renderCell,
  recordTitle,
  onView,
  onImageView,
  onCreate,
  onEdit,
  onManagePermissions,
  onDelete,
  canCreate,
  canUpdate,
  canDelete,
  canManagePermissions = false,
}) => {
  // Translate table headings and resource descriptions when Khmer is selected.
  const { language, translate: t, translateText } = useLanguage();
  const localizedText = (value) => language === "km" ? translateText(value) : value;
  const localizedTitle = localizedText(activeConfig.title);
  const localizedDescription = localizedText(activeConfig.description);
  const localizedSingular = localizedText(activeConfig.singular);
  const filterKey = `${activeSection}:${search}`;
  const [pageState, setPageState] = useState({ key: filterKey, page: 1 });
  const shouldPaginate = true;
  const pageSize = 10;
  const pageCount = Math.max(1, Math.ceil(filteredRecords.length / pageSize));
  const currentPage = Math.min(pageState.key === filterKey ? pageState.page : 1, pageCount);
  const paginationItems = getPaginationItems(pageCount, currentPage);
  const hasRowActions = canUpdate || canDelete || canManagePermissions;
  const visibleRecords = shouldPaginate
    ? filteredRecords.slice((currentPage - 1) * pageSize, currentPage * pageSize)
    : filteredRecords;

  const goToPage = (nextPage) => {
    setPageState({
      key: filterKey,
      page: Math.min(Math.max(nextPage, 1), pageCount),
    });
  };

  return (
    <>
    <section className="dashboard-page-heading">
      <div>
        <span className="dashboard-eyebrow">{activeSection === "users" ? t("dashboard.accountManagement", "ACCOUNT MANAGEMENT") : t("dashboard.catalogManagement", "CATALOG MANAGEMENT")}</span>
        <h1>{localizedTitle}</h1>
        <p>{localizedDescription}</p>
      </div>
      {canCreate && (
        <button type="button" className="dashboard-primary-button" onClick={onCreate}>
          <span>+</span> {t("dashboard.add", "Add")} {localizedSingular}
        </button>
      )}
    </section>

    <section className={`dashboard-panel resource-panel resource-panel-${activeSection}`}>
      <div className="resource-toolbar">
        <div className="resource-record-count"><strong>{filteredRecords.length}</strong><span>{t("dashboard.records", "records")}</span></div>
        <div className="resource-toolbar-actions">
          <button type="button" className="dashboard-refresh-button" onClick={loadData} disabled={loading} aria-label={t("dashboard.refresh", "Refresh data")} title={t("dashboard.refresh", "Refresh data")}>{"\u21BB"}</button>
        </div>
      </div>

      {loading && !filteredRecords.length ? (
        <div className="dashboard-table-state"><span className="dashboard-spinner" />{t("dashboard.loadingResource", "Loading {resource}...").replace("{resource}", localizedTitle.toLowerCase())}</div>
      ) : filteredRecords.length ? (
        <>
          <div className="dashboard-table-wrap">
            <table className="dashboard-table">
              <thead>
                <tr>
                  {TABLE_COLUMNS[activeSection].map((column) => <th key={column.key}>{localizedText(column.label)}</th>)}
                  {hasRowActions && <th className="table-actions-heading">{t("dashboard.actions", "Actions")}</th>}
                </tr>
              </thead>
              <tbody>
                {visibleRecords.map((record) => (
                  <tr
                    key={record.id}
                    className="dashboard-row-clickable"
                    tabIndex="0"
                    title={t("dashboard.viewDetails", "View {record} details").replace("{record}", recordTitle(activeSection, record))}
                    onClick={(event) => {
                      const image = event.target.closest?.("img");
                      if (image) {
                        onImageView({
                          src: image.currentSrc || image.src,
                          alt: image.alt || recordTitle(activeSection, record),
                        });
                        return;
                      }
                      if (event.target.closest("button, a, input, select, textarea")) return;
                      onView(record);
                    }}
                    onKeyDown={(event) => {
                      if (event.key !== "Enter" && event.key !== " ") return;
                      if (event.target.closest("button, a, input, select, textarea")) return;
                      event.preventDefault();
                      onView(record);
                    }}
                  >
                    {TABLE_COLUMNS[activeSection].map((column) => {
                      const cellValue = renderCell(activeSection, column.key, record);
                      const isPlainValue = typeof cellValue === "string" || typeof cellValue === "number";

                      return (
                        <td key={column.key} data-label={localizedText(column.label)}>
                          {isPlainValue ? (
                            <span className="dashboard-cell-text" title={String(cellValue)}>{cellValue}</span>
                          ) : cellValue}
                        </td>
                      );
                    })}
                    {hasRowActions && <td data-label={t("dashboard.actions", "Actions")} className="table-actions">
                      {canUpdate && <button type="button" className="row-action edit-action" onClick={() => onEdit(record)} aria-label={t("dashboard.editRecord", "Edit {record}").replace("{record}", recordTitle(activeSection, record))} title={localizedText("Edit")}>{localizedText("Edit")}</button>}
                      {canManagePermissions && activeSection === "users" && record.role !== "admin" && (
                        <button type="button" className="row-action permissions-action" onClick={() => onManagePermissions(record)} aria-label={t("dashboard.managePermissionsFor", "Manage permissions for {record}").replace("{record}", recordTitle(activeSection, record))} title={localizedText("Manage permissions")}>{localizedText("Permissions")}</button>
                      )}
                      {(typeof canDelete === "function" ? canDelete(record) : canDelete) && <button type="button" className="row-action delete-action" onClick={() => onDelete(record)} aria-label={t("dashboard.deleteRecord", "Delete {record}").replace("{record}", recordTitle(activeSection, record))} title={localizedText("Delete")}>{localizedText("Delete")}</button>}
                    </td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {shouldPaginate && filteredRecords.length > 0 && (
            <nav className="dashboard-pagination" aria-label={`${activeConfig.title} list pagination`}>
              <button
                type="button"
                className="dashboard-pagination-button"
                onClick={() => goToPage(currentPage - 1)}
                disabled={currentPage === 1}
              >
                {localizedText("Previous")}
              </button>
              <div className="dashboard-pagination-pages">
                {paginationItems.map((item) => {
                  if (typeof item !== "number") {
                    return (
                      <span className="dashboard-pagination-ellipsis" key={item} aria-hidden="true">
                        …
                      </span>
                    );
                  }

                  return (
                    <button
                      type="button"
                      key={item}
                      className={`dashboard-pagination-button ${item === currentPage ? "is-active" : ""}`}
                      onClick={() => goToPage(item)}
                      aria-label={t("dashboard.goToPage", "Go to {resource} page {page}").replace("{resource}", localizedTitle.toLowerCase()).replace("{page}", item)}
                      aria-current={item === currentPage ? "page" : undefined}
                    >
                      {item}
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                className="dashboard-pagination-button"
                onClick={() => goToPage(currentPage + 1)}
                disabled={currentPage === pageCount}
              >
                {localizedText("Next")}
              </button>
              <span className="dashboard-pagination-status">{t("dashboard.pageStatus", "Page {current} of {total}").replace("{current}", currentPage).replace("{total}", pageCount)}</span>
            </nav>
          )}
        </>
      ) : (
        <div className="dashboard-table-state empty-state">
          <span className="empty-state-mark">{activeConfig.icon}</span>
          <strong>{search ? t("dashboard.noMatchingRecords", "No matching records") : t("dashboard.noRecordsYet", "No {resource} yet").replace("{resource}", localizedTitle.toLowerCase())}</strong>
          <p>{search ? t("dashboard.tryAnotherSearch", "Try another search term.") : t("dashboard.createFirst", "Create your first {record} to get started.").replace("{record}", localizedSingular)}</p>
          {!search && canCreate && <button type="button" className="dashboard-primary-button" onClick={onCreate}>+ {t("dashboard.add", "Add")} {localizedSingular}</button>}
        </div>
      )}
    </section>
  </>
  );
};

export default ResourceSection;
