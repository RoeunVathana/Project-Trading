// Use hooks for file previews, relation search, and dialog lifecycle handling.
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { RESOURCE_CONFIG, TABLE_COLUMNS } from "../dashboardConfig";
import { publicFileUrl, recordTitle } from "../dashboardUtils";
import { useLanguage } from "../../frontend/components/LanguageContext";

// Validate selected file sizes and store the accepted file in form state.
const handleFileChange = (event, field, setForm) => {
  const input = event.target;
  const files = Array.from(input.files || []);
  const file = input.multiple ? files : files[0] || null;
  const filesToValidate = input.multiple ? files : file ? [file] : [];

  if (filesToValidate.some((selectedFile) => field.maxSize && selectedFile.size > field.maxSize)) {
    input.setCustomValidity(`Each ${field.label.toLowerCase()} must be ${field.maxSizeLabel} or smaller.`);
    input.value = "";
    setForm((current) => ({ ...current, [field.name]: null }));
    return;
  }

  input.setCustomValidity("");
  setForm((current) => ({
    ...current,
    [field.name]: file,
    ...(field.clearField ? { [field.clearField]: false } : {}),
  }));
};

// Return a readable label for a relation option.
const relationLabel = (item, resource) => {
  if (resource === "huawei") return item.productName ? `${item.productName} - ${item.modelCode}` : `Product #${item.id}`;
  if (resource === "huaweiCategories") return item.name || `Category #${item.id}`;
  return item.name || item.model || item.title || `Record #${item.id}`;
};

// Add a machine model to relation labels when it makes the choice clearer.
const relationOptionLabel = (item, resource) => {
  const label = relationLabel(item, resource);
  return resource === "machines" && item.model ? `${label} · ${item.model}` : label;
};

// Render a searchable relation picker for large parent-resource lists.
const SearchableRelationField = ({ field, value, records, onChange }) => {
  const { translateText } = useLanguage();
  const localizedLabel = translateText(field.label);
  const selectLabel = `${translateText("Select")} ${localizedLabel.toLowerCase()}`;
  const searchLabel = `${translateText("Search")} ${localizedLabel.toLowerCase()}`;
  const wrapperRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const options = useMemo(
    () => (records[field.resource] || []).map((item) => ({
      item,
      label: relationOptionLabel(item, field.resource),
      searchText: `${relationOptionLabel(item, field.resource)} ${item.name || ""} ${item.model || ""} ${item.productName || ""} ${item.modelCode || ""}`.toLowerCase(),
    })),
    [field.resource, records],
  );
  const selectedOption = options.find((option) => String(option.item.id) === String(value || ""));
  const filteredOptions = options.filter((option) => option.searchText.includes(query.trim().toLowerCase()));

  useEffect(() => {
    if (!open) return undefined;
    const closeOnOutsideClick = (event) => {
      if (!wrapperRef.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", closeOnOutsideClick);
    return () => document.removeEventListener("pointerdown", closeOnOutsideClick);
  }, [open]);

  return (
    <div className="dashboard-relation-select" ref={wrapperRef}>
      <button
        type="button"
        className={`dashboard-relation-trigger ${open ? "is-open" : ""}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        title={selectedOption?.label || selectLabel}
        onClick={() => {
          setQuery("");
          setOpen((current) => !current);
        }}
      >
        <span>{selectedOption?.label || selectLabel}</span>
        <span className="dashboard-relation-chevron" aria-hidden="true">⌄</span>
      </button>
      {open && (
        <div className="dashboard-relation-menu" role="listbox" aria-label={searchLabel}>
          <input
            type="search"
            value={query}
            autoFocus
            placeholder={`${searchLabel}...`}
            aria-label={searchLabel}
            onChange={(event) => setQuery(event.target.value)}
            onClick={(event) => event.stopPropagation()}
          />
          <div className="dashboard-relation-options">
            <button
              type="button"
              className={`dashboard-relation-option ${!value ? "is-selected" : ""}`}
              role="option"
              aria-selected={!value}
              onClick={() => {
                onChange("");
                setOpen(false);
              }}
            >
              {selectLabel}
            </button>
            {filteredOptions.map((option) => (
              <button
                type="button"
                className={`dashboard-relation-option ${String(option.item.id) === String(value || "") ? "is-selected" : ""}`}
                role="option"
                aria-selected={String(option.item.id) === String(value || "")}
                key={option.item.id}
                onClick={() => {
                  onChange(String(option.item.id));
                  setOpen(false);
                }}
              >
                <strong>{option.label}</strong>
                {field.resource === "machines" && option.item.model && <small>{option.item.model}</small>}
              </button>
            ))}
            {!filteredOptions.length && <p className="dashboard-relation-empty">{translateText("No matching names found.")}</p>}
          </div>
        </div>
      )}
    </div>
  );
};

// ImagePreviewDialog renders or coordinates this feature's reusable process.
const ImagePreviewDialog = ({ imageTarget, onCloseImage }) => (
  <div className="dashboard-modal-backdrop dashboard-image-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onCloseImage()}>
    <section className="dashboard-image-modal" role="dialog" aria-modal="true" aria-labelledby="image-preview-title">
      <div className="dashboard-image-toolbar">
        <div>
          <span className="dashboard-eyebrow">IMAGE PREVIEW</span>
          <h2 id="image-preview-title">{imageTarget.alt}</h2>
        </div>
        <button type="button" className="modal-close" aria-label="Close image preview" onClick={onCloseImage}>×</button>
      </div>
      <div className="dashboard-image-stage"><img src={imageTarget.src} alt={imageTarget.alt} /></div>
      <div className="dashboard-image-footer"><button type="button" className="dashboard-secondary-button" onClick={onCloseImage}>Close image</button></div>
    </section>
  </div>
);

// RecordViewDialog renders or coordinates this feature's reusable process.
const RecordViewDialog = ({ viewTarget, onCloseView, onImageView, renderCell }) => {
  const { resource, record } = viewTarget;
  const columns = TABLE_COLUMNS[resource] || [];
  const imageColumn = columns.find((column) => column.key === "image");
  const detailColumns = columns.filter((column) => column.key !== "image");
  const secondaryLabel = record.model || record.email || record.description || `Record #${record.id}`;

  return (
    <div className="dashboard-modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onCloseView()}>
      <section className={`dashboard-modal dashboard-view-modal dashboard-view-${resource}`} role="dialog" aria-modal="true" aria-labelledby="view-dialog-title">
        <div className="dashboard-view-hero">
          <div
            className={`dashboard-view-hero-art ${imageColumn ? "is-clickable" : ""}`}
            onClick={(event) => {
              const image = event.target.closest?.("img");
              if (!image) return;
              onImageView({ src: image.currentSrc || image.src, alt: image.alt || recordTitle(resource, record) });
            }}
          >
            {imageColumn ? renderCell(resource, imageColumn.key, record) : <span className="dashboard-view-hero-mark">{RESOURCE_CONFIG[resource].icon}</span>}
          </div>
          <div className="dashboard-view-hero-copy">
            <div className="dashboard-view-heading-line"><span className="dashboard-eyebrow">{RESOURCE_CONFIG[resource].title} · DETAILS</span><span className="dashboard-view-id">#{record.id}</span></div>
            <h2 id="view-dialog-title">{recordTitle(resource, record)}</h2>
            <p>{secondaryLabel}</p>
          </div>
          <button type="button" className="modal-close dashboard-view-close" aria-label="Close details" onClick={onCloseView}>×</button>
        </div>
        <div className="dashboard-record-grid">{detailColumns.map((column) => <div className="dashboard-record-field" key={column.key}><span>{column.label}</span><div className="dashboard-record-value">{renderCell(resource, column.key, record)}</div></div>)}</div>
        <div className="dashboard-modal-footer"><button type="button" className="dashboard-secondary-button" onClick={onCloseView}>Close details</button></div>
      </section>
    </div>
  );
};

const RecordDialogs = ({
  dialog,
  form,
  setForm,
  records,
  busy,
  onSave,
  onClose,
  viewTarget,
  onCloseView,
  imageTarget,
  onCloseImage,
  onImageView,
  renderCell,
  deleteTarget,
  onCancelDelete,
  onConfirmDelete,
}) => {
  const { translate: t, translateText } = useLanguage();
  const localizedText = (value) => translateText(value);
  const formFields = dialog
    ? RESOURCE_CONFIG[dialog.resource].fields.filter((field) => !(dialog.profileOnly && ["role", "permissions"].includes(field.name)))
    : [];
  const formSections = formFields.reduce((sections, field) => {
    const sectionName = field.section || "General";
    const section = sections.find((item) => item.name === sectionName);
    if (section) section.fields.push(field);
    else sections.push({ name: sectionName, fields: [field] });
    return sections;
  }, []);
  const localizedDialogAction = dialog?.record ? localizedText("Update") : localizedText("Create");
  const dialogLayer = (
    <>
      {imageTarget && <ImagePreviewDialog imageTarget={imageTarget} onCloseImage={onCloseImage} />}
      {viewTarget && <RecordViewDialog viewTarget={viewTarget} onCloseView={onCloseView} onImageView={onImageView} renderCell={renderCell} />}

      {dialog && (
        <div className="dashboard-modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
          <section className={`dashboard-modal dashboard-form-modal dashboard-form-${dialog.resource}`} role="dialog" aria-modal="true" aria-labelledby="record-dialog-title">
              <div className="dashboard-modal-heading">
              <div><span className="dashboard-eyebrow">{localizedText(dialog.profileOnly ? "PROFILE SETTINGS" : dialog.record ? "EDIT RECORD" : "NEW RECORD")}</span><h2 id="record-dialog-title">{dialog.profileOnly ? localizedText("Edit your profile") : `${localizedDialogAction} ${localizedText(RESOURCE_CONFIG[dialog.resource].singular)}`}</h2></div>
              <button type="button" className="modal-close" aria-label="Close dialog" onClick={onClose}>×</button>
            </div>

            <form className="dashboard-form" onSubmit={onSave}>
              <div className="dashboard-form-sections">
                {formSections.map((section, sectionIndex) => (
                  <section className="dashboard-form-section" key={section.name} aria-labelledby={`record-section-${sectionIndex}`}>
                    <h3 className="dashboard-form-section-heading" id={`record-section-${sectionIndex}`}>{localizedText(section.name)}</h3>
                    <div className="dashboard-form-grid">
                      {section.fields.map((field) => (
                        <label className={`dashboard-field ${field.type === "textarea" || field.type === "url-list" ? "field-wide" : ""} ${field.type === "boolean" ? "field-boolean" : ""}`} key={field.name}>
                          <span>{localizedText(field.label)}{(field.required || field.requiredOnCreate) && !dialog.record ? <b> *</b> : null}</span>
                          {field.type === "textarea" || field.type === "url-list" ? (
                            <>
                              <textarea value={form[field.name] || ""} onChange={(event) => setForm((current) => ({ ...current, [field.name]: field.normalize === "lowercase" ? event.target.value.toLowerCase() : event.target.value }))} placeholder={localizedText(field.placeholder || "")} rows={field.rows || 3} />
                              {field.helpText && <small className="dashboard-field-hint">{localizedText(field.helpText)}</small>}
                            </>
                          ) : field.type === "select" ? (
                            <select value={form[field.name] || ""} onChange={(event) => setForm((current) => ({ ...current, [field.name]: event.target.value }))} required={field.required}>
                              <option value="">{localizedText(`Select ${field.label.toLowerCase()}`)}</option>
                              {field.options.map((option) => <option value={option.value} key={option.value}>{localizedText(option.label)}</option>)}
                            </select>
                          ) : field.type === "boolean" ? (
                            <input type="checkbox" checked={form[field.name] === true || form[field.name] === "true"} onChange={(event) => setForm((current) => ({ ...current, [field.name]: event.target.checked }))} />
                          ) : field.type === "relation" ? (
                            <SearchableRelationField field={field} value={form[field.name] || ""} records={records} onChange={(nextValue) => setForm((current) => ({ ...current, [field.name]: nextValue }))} />
                          ) : field.type === "file" ? (
                            <span className="file-input-wrap">
                              <input type="file" accept={field.accept} multiple={field.multiple && (!dialog.record || field.allowMultipleOnEdit)} required={!dialog.record && field.requiredOnCreate} onChange={(event) => handleFileChange(event, field, setForm)} />
                              <small>
                                {(() => {
                                  const selectedFiles = Array.isArray(form[field.name]) ? form[field.name] : form[field.name] ? [form[field.name]] : [];
                                  if (!selectedFiles.length) {
                                    if (dialog.record) return localizedText("Choose a replacement file (optional)");
                                    return field.multiple ? localizedText("Select files to upload") : localizedText("Choose a file");
                                  }
                                  if (selectedFiles.length === 1) return selectedFiles[0].name;
                                  return `${selectedFiles.length} ${localizedText("files selected")}`;
                                })()}
                              </small>
                              {field.helpText && <small className="dashboard-field-hint">{localizedText(field.helpText)}</small>}
                              {field.currentKey && dialog.record?.[field.currentKey] && <small className="file-current-note">{localizedText("Current file")}: <a href={publicFileUrl(dialog.record[field.currentKey])} target="_blank" rel="noreferrer">{localizedText(field.currentLabel || "Open file")}</a></small>}
                              {field.maxSizeLabel && <small className="file-limit-note">{localizedText("Maximum")} {field.maxSizeLabel}</small>}
                              {field.clearField && dialog.record?.[field.currentKey] && <span className="file-clear-control"><input type="checkbox" checked={Boolean(form[field.clearField])} onChange={(event) => setForm((current) => ({ ...current, [field.clearField]: event.target.checked }))} />{localizedText("Remove current video")}</span>}
                            </span>
                          ) : (
                            <>
                              <input type={field.type || "text"} min={field.min} minLength={field.minLength} autoComplete={field.type === "password" ? "new-password" : undefined} value={form[field.name] ?? ""} onChange={(event) => setForm((current) => ({ ...current, [field.name]: field.normalize === "lowercase" ? event.target.value.toLowerCase() : event.target.value }))} placeholder={localizedText(field.placeholder || `Enter ${field.label.toLowerCase()}`)} required={field.required || (!dialog.record && field.requiredOnCreate)} />
                              {field.helpText && <small className="dashboard-field-hint">{localizedText(field.helpText)}</small>}
                            </>
                          )}
                        </label>
                      ))}
                    </div>
                  </section>
                ))}
              </div>
              <div className="dashboard-modal-footer"><button type="button" className="dashboard-secondary-button" onClick={onClose} disabled={busy}>{localizedText("Cancel")}</button><button type="submit" className="dashboard-primary-button" disabled={busy}>{busy ? localizedText("Saving...") : dialog.profileOnly ? localizedText("Save profile") : dialog.record ? localizedText("Save changes") : `${localizedText("Create")} ${localizedText(RESOURCE_CONFIG[dialog.resource].singular)}`}</button></div>
            </form>
          </section>
        </div>
      )}

      {deleteTarget && (
        <div className="dashboard-modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onCancelDelete()}>
          <section className="dashboard-confirm-modal" role="alertdialog" aria-modal="true" aria-labelledby="delete-dialog-title" aria-describedby="delete-dialog-description">
            <div className="confirm-warning-mark">!</div>
            <span className="dashboard-eyebrow">{t("dashboard.confirmDelete", "CONFIRM DELETE")}</span>
            <h2 id="delete-dialog-title">{t("dashboard.deleteQuestion", "Delete this {record}?").replace("{record}", localizedText(RESOURCE_CONFIG[deleteTarget.resource].singular))}</h2>
            <p id="delete-dialog-description">“{recordTitle(deleteTarget.resource, deleteTarget.record)}” {t("dashboard.deleteDescription", "will be permanently removed. This action cannot be undone.")}</p>
            <div className="dashboard-modal-footer"><button type="button" className="dashboard-secondary-button" onClick={onCancelDelete} disabled={busy}>{localizedText("Cancel")}</button><button type="button" className="dashboard-danger-button" onClick={onConfirmDelete} disabled={busy}>{busy ? t("dashboard.deleting", "Deleting...") : t("dashboard.deletePermanently", "Delete permanently")}</button></div>
          </section>
        </div>
      )}
    </>
  );

  return typeof document === "undefined" ? dialogLayer : createPortal(dialogLayer, document.body);
};

export default RecordDialogs;
