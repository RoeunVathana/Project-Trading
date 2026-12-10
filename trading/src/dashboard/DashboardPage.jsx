import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { useTheme } from "../frontend/components/ThemeContext";
import { useLanguage } from "../frontend/components/LanguageContext";
import { clearCachedJson } from "../frontend/apiCache";
import "./dashboard.css";
import "./dashboard-motion.css";

import AuthGate from "./components/AuthGate";
import DashboardOverview from "./components/DashboardOverview";
import DashboardSidebar from "./components/DashboardSidebar";
import DashboardTopbar from "./components/DashboardTopbar";
import RecordDialogs from "./components/RecordDialogs";
import ResourceSection from "./components/ResourceSection";
import StaffPermissionsPage from "./components/StaffPermissionsPage";
import {
  CATEGORY_COLORS,
  RESOURCE_KEYS,
  RESOURCE_CONFIG,
  emptyRecords,
} from "./dashboardConfig";
import {
  TOKEN_KEY,
  fetchAllMachines,
  requestApi,
  savedToken,
} from "./dashboardApi";
import {
  bytesLabel,
  defaultForm,
  displayAccountName,
  publicFileUrl,
  recordTitle,
} from "./dashboardUtils";
import {
  formatSpecificationSection,
  splitSpecificationValue,
} from "../frontend/ProductPage/specificationUtils";

const toCategorySlug = (value) => String(value || "")
  .trim()
  .toLowerCase()
  .replace(/&/g, "and")
  .replace(/[^a-z0-9]+/g, "-")
  .replace(/^-+|-+$/g, "") || "category";

const EMPTY_RECORDS = [];

const DashboardPage = () => {
  const { theme, toggleTheme } = useTheme();
  const { language, translateText } = useLanguage();
  const localizedText = (value) => language === "km" ? translateText(value, value) : value;
  const [activeSection, setActiveSection] = useState("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [records, setRecords] = useState(emptyRecords);
  const [loading, setLoading] = useState(true);
  const [loadingResources, setLoadingResources] = useState(() => new Set(RESOURCE_KEYS));
  const [loadIssues, setLoadIssues] = useState([]);
  const [search, setSearch] = useState("");
  const [dialog, setDialog] = useState(null);
  const [viewTarget, setViewTarget] = useState(null);
  const [imageTarget, setImageTarget] = useState(null);
  const [form, setForm] = useState({});
  const [busy, setBusy] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [permissionUserId, setPermissionUserId] = useState("");
  const [notice, setNotice] = useState(null);
  const [token, setToken] = useState(savedToken);
  const [account, setAccount] = useState(null);
  const [authChecking, setAuthChecking] = useState(() => Boolean(savedToken()));
  const [accountMode, setAccountMode] = useState("login");
  const [accountForm, setAccountForm] = useState({
    name: "",
    email: "",
    identifier: "",
    password: "",
    profileImage: null,
  });
  const deferredSearch = useDeferredValue(search);
  const loadGenerationRef = useRef(0);
  const loadAbortRef = useRef(null);
  const canManageUsers = account?.role === "admin";
  const hasPermission = (resource, action) => {
    if (account?.role === "admin") return true;
    const permission = `${resource}:${action}`.toLowerCase();
    return Array.isArray(account?.permissions)
      && account.permissions.some((item) => String(item).toLowerCase() === permission);
  };
  const canAccessResource = useCallback((resource) => account?.role === "admin"
    || RESOURCE_KEYS.includes(resource) && Array.isArray(account?.permissions)
      && account.permissions.some((item) => String(item).toLowerCase().startsWith(`${resource}:`.toLowerCase())), [account]);

  const loadData = useCallback(async () => {
    loadAbortRef.current?.abort();
    const loadController = new AbortController();
    loadAbortRef.current = loadController;
    const loadGeneration = loadGenerationRef.current + 1;
    loadGenerationRef.current = loadGeneration;
    setLoading(true);
    const loadRequest = (path) => requestApi(path, {
      token,
      signal: loadController.signal,
    }).then((result) => result.data || []);
    const loaders = [
      ["machines", () => fetchAllMachines(token, { signal: loadController.signal })],
      ["categories", () => loadRequest("/api/categories")],
      ["gallery", () => loadRequest("/api/machine-galleries")],
      ["specs", () => loadRequest("/api/machine-specs")],
      ["pdfs", () => loadRequest("/api/machine-pdfs")],
      ["users", () => loadRequest("/api/users")],
      ["huawei", () => loadRequest("/api/huawei")],
      ["huaweiCategories", () => loadRequest("/api/huawei-categories")],
      ["huaweiImages", () => loadRequest("/api/huawei-product-images")],
      ["huaweiPdfs", () => loadRequest("/api/huawei-product-pdfs")],
      ["chintReferences", () => loadRequest(RESOURCE_CONFIG.chintReferences.listEndpoint || RESOURCE_CONFIG.chintReferences.endpoint)],
      ["huaweiReferences", () => loadRequest(RESOURCE_CONFIG.huaweiReferences.listEndpoint || RESOURCE_CONFIG.huaweiReferences.endpoint)],
      ["telegram", () => loadRequest("/api/telegram-support/manage")],
      ["inquiries", () => loadRequest("/api/inquiries/manage")],
    ].filter(([resource]) => resource === "users" ? canManageUsers : canAccessResource(resource));
    setLoadingResources(new Set(loaders.map(([resource]) => resource)));

    const coreResourceKeys = new Set(["machines", "categories", "gallery", "pdfs"]);
    const coreLoaders = loaders.filter(([resource]) => coreResourceKeys.has(resource));
    const backgroundLoaders = loaders.filter(([resource]) => !coreResourceKeys.has(resource));
    const issues = [];

    const applyResults = (results, scopedLoaders) => {
      if (loadController.signal.aborted || loadGeneration !== loadGenerationRef.current) return false;

      results.forEach((result, index) => {
        if (result.status === "rejected") {
          const resource = scopedLoaders[index][0];
          issues.push(
            `${RESOURCE_CONFIG[resource].title}: ${result.reason?.message || "request failed"}`,
          );
        }
      });

      setRecords((currentRecords) => {
        const nextRecords = { ...currentRecords };
        results.forEach((result, index) => {
          const resource = scopedLoaders[index][0];
          if (result.status === "fulfilled") {
            nextRecords[resource] = result.value;
          }
        });
        return nextRecords;
      });
      setLoadIssues([...issues]);
      setLoadingResources((currentResources) => {
        const nextResources = new Set(currentResources);
        scopedLoaders.forEach(([resource]) => nextResources.delete(resource));
        return nextResources;
      });
      return true;
    };

    const corePromise = Promise.allSettled(coreLoaders.map(([, load]) => load()));
    const backgroundPromise = Promise.allSettled(backgroundLoaders.map(([, load]) => load()));
    const coreResults = await corePromise;
    if (!applyResults(coreResults, coreLoaders)) return;
    setLoading(false);

    const backgroundResults = await backgroundPromise;
    applyResults(backgroundResults, backgroundLoaders);
    if (loadAbortRef.current === loadController) loadAbortRef.current = null;
  }, [canAccessResource, canManageUsers, token]);

  useEffect(() => {
    if (!token || !account) return;
    const timer = window.setTimeout(() => loadData(), 0);
    return () => window.clearTimeout(timer);
  }, [loadData, token, account]);

  useEffect(() => () => loadAbortRef.current?.abort(), []);

  useEffect(() => {
    if (!token) return;

    if (account) return;

    let active = true;
    const checkingTimer = window.setTimeout(() => setAuthChecking(true), 0);
    requestApi("/api/users/me", { token })
      .then((result) => {
        if (!active) return;
        setAccount(result.data);
        setAuthChecking(false);
      })
      .catch(() => {
        if (!active) return;
        try {
          window.sessionStorage.removeItem(TOKEN_KEY);
        } catch {
          // Authentication can still be cleared for this page session.
        }
        setToken("");
        setAccount(null);
        setRecords(emptyRecords());
        setLoadIssues([]);
        setAuthChecking(false);
      });

    return () => {
      active = false;
      window.clearTimeout(checkingTimer);
    };
  }, [token, account]);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = window.setTimeout(() => setNotice(null), 4200);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const activeConfig = RESOURCE_CONFIG[activeSection];
  const categoryStats = useMemo(() => {
    const totalsByCategory = new Map();
    records.machines.forEach((machine) => {
      const categoryId = Number(machine.categoryId);
      const current = totalsByCategory.get(categoryId) || { machineCount: 0, viewCount: 0 };
      current.machineCount += 1;
      current.viewCount += Number(machine.viewCount || 0);
      totalsByCategory.set(categoryId, current);
    });

    return records.categories
      .map((category) => ({
        ...category,
        ...(totalsByCategory.get(Number(category.id)) || { machineCount: 0, viewCount: 0 }),
      }))
      .sort((left, right) => right.machineCount - left.machineCount);
  }, [records.categories, records.machines]);
  const topCategoryStats = useMemo(
    () =>
      [...categoryStats].sort(
        (left, right) =>
          right.viewCount - left.viewCount || right.machineCount - left.machineCount,
      ),
    [categoryStats],
  );
  const machinesById = useMemo(
    () => new Map(records.machines.map((machine) => [machine.id, machine])),
    [records.machines],
  );
  const categoriesById = useMemo(
    () => new Map(records.categories.map((category) => [category.id, category])),
    [records.categories],
  );
  const huaweiProductsById = useMemo(
    () => new Map(records.huawei.map((product) => [product.id, product])),
    [records.huawei],
  );
  const huaweiCategoriesById = useMemo(
    () => new Map(records.huaweiCategories.map((category) => [category.id, category])),
    [records.huaweiCategories],
  );
  const huaweiImagesByProductId = useMemo(() => {
    const images = new Map();
    records.huaweiImages.forEach((image) => {
      const productId = Number(image.productId);
      const productImages = images.get(productId) || [];
      productImages.push(image);
      images.set(productId, productImages);
    });
    images.forEach((productImages) => {
      productImages.sort(
        (left, right) => Number(right.isPrimary) - Number(left.isPrimary)
          || Number(left.displayOrder || 0) - Number(right.displayOrder || 0)
          || Number(left.id || 0) - Number(right.id || 0),
      );
    });
    return images;
  }, [records.huaweiImages]);
  const searchableRecords = useMemo(() => ({
    machines: records.machines,
    categories: records.categories,
    gallery: records.gallery,
    specs: records.specs,
    pdfs: records.pdfs,
    huawei: records.huawei,
    huaweiCategories: records.huaweiCategories,
    huaweiImages: records.huaweiImages,
    huaweiPdfs: records.huaweiPdfs,
    chintReferences: records.chintReferences,
    huaweiReferences: records.huaweiReferences,
    telegram: records.telegram,
    inquiries: records.inquiries,
    users: records.users,
  }), [
    records.machines,
    records.categories,
    records.gallery,
    records.specs,
    records.pdfs,
    records.huawei,
    records.huaweiCategories,
    records.huaweiImages,
    records.huaweiPdfs,
    records.chintReferences,
    records.huaweiReferences,
    records.telegram,
    records.inquiries,
    records.users,
  ]);
  const searchIndex = useMemo(() => {
    const index = {};

    RESOURCE_KEYS.forEach((resource) => {
      index[resource] = searchableRecords[resource].map((record) => {
        const machine = machinesById.get(record.machineId);
        const category = categoriesById.get(record.categoryId);
        const product = huaweiProductsById.get(record.productId);
        const parentCategory = huaweiCategoriesById.get(record.parentId);
        const searchable = [
          ...Object.values(record).map((value) => String(value ?? "")),
          machine?.name,
          machine?.model,
          category?.name,
          record.category?.name,
          product?.productName,
          product?.modelCode,
          parentCategory?.name,
        ];

        return {
          record,
          text: searchable.filter(Boolean).join(" ").toLowerCase(),
        };
      });
    });

    return index;
  }, [
    categoriesById,
    huaweiCategoriesById,
    huaweiProductsById,
    machinesById,
    searchableRecords,
  ]);
  const largestCategoryViewCount = Math.max(
    1,
    ...topCategoryStats.map((category) => category.viewCount),
  );
  const categoryTotal = categoryStats.reduce(
    (total, category) => total + category.machineCount,
    0,
  );
  const categoryDonutBackground = useMemo(() => {
    if (!categoryTotal)
      return "conic-gradient(var(--theme-surface-3) 0deg 360deg)";
    let start = 0;
    const segments = categoryStats
      .filter((category) => category.machineCount > 0)
      .map((category, index) => {
        const end = start + (category.machineCount / categoryTotal) * 360;
        const segment = `${CATEGORY_COLORS[index % CATEGORY_COLORS.length]} ${start}deg ${end}deg`;
        start = end;
        return segment;
      });
    return `conic-gradient(${segments.join(", ")})`;
  }, [categoryStats, categoryTotal]);
  const activeRecords = records[activeSection] || EMPTY_RECORDS;
  const filteredRecords = useMemo(() => {
    const term = deferredSearch.trim().toLowerCase();
    if (!term || !activeConfig) return activeRecords;
    return (searchIndex[activeSection] || [])
      .filter(({ text }) => text.includes(term))
      .map(({ record }) => record);
  }, [activeSection, activeConfig, activeRecords, deferredSearch, searchIndex]);

  const setCurrentSection = (section, options = {}) => {
    if (["users", "permissions"].includes(section) && !canManageUsers) {
      setNotice({
        type: "error",
        message: "Only administrators can manage dashboard users.",
      });
      return;
    }
    if (section !== "overview" && RESOURCE_KEYS.includes(section) && !canAccessResource(section)) {
      setNotice({
        type: "error",
        message: "Ask an administrator to assign permission for this section.",
      });
      return;
    }
    setActiveSection(section);
    setSearch("");
    if (options.closeSidebar !== false) setSidebarOpen(false);
  };

  const requirePermission = (resource, action, record = null) => {
    if (!token) {
      setNotice({
        type: "error",
        message: "Sign in to create, update, or delete records.",
      });
      return false;
    }
    if (resource === "users" && !canManageUsers && !(action === "update" && String(record?.id) === String(account?.id))) {
      setNotice({
        type: "error",
        message: "Only administrators can manage dashboard users.",
      });
      return false;
    }
    if (resource === "users" && action === "delete" && String(record?.id) === String(account?.id)) {
      setNotice({
        type: "error",
        message: "You cannot delete the account you are currently using.",
      });
      return false;
    }
    if (resource !== "users" && !hasPermission(resource, action)) {
      setNotice({
        type: "error",
        message: `Ask an administrator to assign ${action} permission for ${RESOURCE_CONFIG[resource].title}.`,
      });
      return false;
    }
    return true;
  };

  const openCreate = (resource) => {
    if (!requirePermission(resource, "create")) return;
    setActiveSection(resource);
    setForm(defaultForm(RESOURCE_CONFIG[resource]));
    setDialog({ resource, record: null });
  };

  const openProfile = () => {
    if (!account || !requirePermission("users", "update", account)) return;
    setForm(defaultForm(RESOURCE_CONFIG.users, account));
    setDialog({ resource: "users", record: account, profileOnly: true });
  };

  const openEdit = (resource, record) => {
    if (!requirePermission(resource, "update", record)) return;
    setForm(defaultForm(RESOURCE_CONFIG[resource], record));
    setDialog({ resource, record });
  };

  const openDelete = (resource, record) => {
    if (!requirePermission(resource, "delete", record)) return;
    setDeleteTarget({ resource, record });
  };

  const openPermissions = (record) => {
    if (!canManageUsers) {
      setNotice({
        type: "error",
        message: "Only administrators can manage staff permissions.",
      });
      return;
    }
    setPermissionUserId(record.id);
    setCurrentSection("permissions");
  };

  const handlePermissionsSaved = async (updatedUser) => {
    clearCachedJson();
    if (updatedUser?.id === account?.id) setAccount(updatedUser);
    await loadData();
    setNotice({ type: "success", message: "Staff permissions updated." });
  };

  const openView = (resource, record) => {
    setViewTarget({ resource, record });
  };

  const openImageView = (image) => {
    if (image?.src) setImageTarget(image);
  };

  const submitRecord = async (event) => {
    event.preventDefault();
    const action = dialog?.profileOnly ? "update" : dialog?.record ? "update" : "create";
    if (!dialog || !requirePermission(dialog.resource, action, dialog.record)) return;
    const { resource, record } = dialog;
    const config = RESOURCE_CONFIG[resource];
      const payload = {};
    const fileUploads = [];

    config.fields.forEach((field) => {
        if (resource === "users" && !canManageUsers && ["role", "permissions"].includes(field.name)) return;
      const value = form[field.name];
      if (field.type === "file") {
        const selectedFiles = Array.isArray(value) ? value : value ? [value] : [];
        selectedFiles.forEach((file) => fileUploads.push({ key: field.apiField, file, field }));
        if (field.clearField && form[field.clearField]) payload[field.clearField] = "true";
      } else if (value !== "" && value !== undefined && value !== null) {
        const normalizedValue = field.normalize === "lowercase" && typeof value === "string"
          ? value.toLowerCase()
          : value;
        payload[field.name] = field.type === "number"
          ? Number(normalizedValue)
          : field.type === "permissions"
            ? JSON.stringify(normalizedValue)
            : normalizedValue;
      }
    });

    // Slugs remain an internal database key, but are generated from the name
    // so dashboard users no longer need to maintain a separate slug field.
    if (resource === "huaweiCategories" && form.name) {
      payload.slug = toCategorySlug(form.name);
    }

    if (resource === "huawei") {
      // Keep internal catalog fields automatic so the form stays focused on
      // the product information dashboard users actually maintain.
      payload.slug = record?.slug || toCategorySlug(form.modelCode || form.productName);
      payload.status = record?.status || "PUBLISHED";
    }

    if (!record) {
      const missingRequired = config.fields.find((field) => {
        if (field.type === "file")
          return field.requiredOnCreate && !form[field.name];
        return (field.required || field.requiredOnCreate) && !String(form[field.name] || "").trim();
      });
      if (missingRequired) {
        setNotice({
          type: "error",
          message: `${missingRequired.label} is required.`,
        });
        return;
      }
    }

    setBusy(true);
    try {
      const endpoint = record
        ? resource === "users" && !canManageUsers
          ? "/api/users/me"
          : `${config.endpoint}/${config.recordPath ? config.recordPath(record) : record.id}`
        : config.createEndpoint || config.endpoint;
      const method = record ? "PUT" : "POST";
      const isBatchCreate = !record && fileUploads.length > 1 && fileUploads.every(({ field }) => field.multiple);
      const requests = isBatchCreate
        ? fileUploads.map(({ key, file }, index) => {
            const batchPayload = { ...payload };
            if (resource === "gallery" && batchPayload.sortOrder !== undefined) {
              batchPayload.sortOrder = Number(batchPayload.sortOrder || 0) + index;
            }
            if (resource === "huaweiImages") {
              if (batchPayload.displayOrder !== undefined) {
                batchPayload.displayOrder = Number(batchPayload.displayOrder || 0) + index;
              }
              if (index > 0 && batchPayload.isPrimary === "true") {
                batchPayload.isPrimary = "false";
              }
            }
            if (resource === "huaweiPdfs" && typeof batchPayload.title === "string") {
              const fileTitle = file.name.replace(/\.pdf$/i, "").trim();
              batchPayload.title = `${batchPayload.title.trim()} · ${fileTitle}`;
            }
            const batchBody = new FormData();
            Object.entries(batchPayload).forEach(([keyName, value]) => batchBody.append(keyName, value));
            batchBody.append(key, file);
            return requestApi(endpoint, { method, body: batchBody, token });
          })
        : [
            (() => {
              let body = payload;
              if (fileUploads.length) {
                body = new FormData();
                Object.entries(payload).forEach(([key, value]) => body.append(key, value));
                fileUploads.forEach(({ key, file }) => body.append(key, file));
              }
              return requestApi(endpoint, { method, body, token });
            })(),
          ];
      const savedResults = await Promise.all(requests);
      const savedResult = savedResults[savedResults.length - 1];
      if (resource === "users" && record?.id === account?.id && savedResult?.data) {
        setAccount(savedResult.data);
      }
      clearCachedJson();
      setDialog(null);
      setNotice({
        type: "success",
        message: `${savedResults.length > 1 ? `${savedResults.length} ` : ""}${config.singular}${savedResults.length > 1 ? "s" : ""} ${record ? "updated" : "created"}.`,
      });
      await loadData();
    } catch (error) {
      setNotice({
        type: "error",
        message: error.message || "Unable to save changes.",
      });
    } finally {
      setBusy(false);
    }
  };

  const removeRecord = async () => {
    if (!deleteTarget || !requirePermission(deleteTarget.resource, "delete", deleteTarget.record)) return;
    const { resource, record } = deleteTarget;
    const config = RESOURCE_CONFIG[resource];
    setBusy(true);
    try {
      await requestApi(`${config.endpoint}/${config.recordPath ? config.recordPath(record) : record.id}`, {
        method: "DELETE",
        token,
      });
      clearCachedJson();
      setDeleteTarget(null);
      setNotice({ type: "success", message: `${config.singular} deleted.` });
      await loadData();
    } catch (error) {
      setDeleteTarget(null);
      setNotice({
        type: "error",
        message: error.message || "Unable to delete this record.",
      });
    } finally {
      setBusy(false);
    }
  };

  const submitAccount = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      if (accountMode === "register") {
        const registrationBody = new FormData();
        registrationBody.append("name", accountForm.name);
        registrationBody.append("email", accountForm.email);
        registrationBody.append("password", accountForm.password);
        if (accountForm.profileImage)
          registrationBody.append("image", accountForm.profileImage);
        await requestApi("/api/users/register", {
          method: "POST",
          body: registrationBody,
          token,
        });

        setAccountMode("login");
        setAccountForm({
          name: "",
          email: "",
          identifier: accountForm.email,
          password: "",
          profileImage: null,
        });
        setNotice({
          type: "success",
          message: "Account created successfully. Please sign in to continue.",
        });
        return;
      }

      const loginResult = await requestApi("/api/users/login", {
        method: "POST",
        body: {
          identifier: accountForm.identifier,
          password: accountForm.password,
        },
        token,
      });
      const nextToken = loginResult.data.token;
      try {
        window.sessionStorage.setItem(TOKEN_KEY, nextToken);
      } catch {
        // The token remains usable for this session if session storage is blocked.
      }
      setToken(nextToken);
      setAccount(loginResult.data.user);
      setAccountForm({
        name: "",
        email: "",
        identifier: "",
        password: "",
        profileImage: null,
      });
      setNotice({ type: "success", message: "Signed in successfully." });
    } catch (error) {
      setNotice({
        type: "error",
        message: error.message || "Unable to sign in.",
      });
    } finally {
      setBusy(false);
    }
  };

  const signOut = () => {
    loadAbortRef.current?.abort();
    try {
      window.sessionStorage.removeItem(TOKEN_KEY);
    } catch {
      // Clear the in-memory session even if storage is unavailable.
    }
    setToken("");
    setAccount(null);
    setRecords(emptyRecords());
    setLoadIssues([]);
    setActiveSection("overview");
    setSearch("");
    setDialog(null);
    setDeleteTarget(null);
    setNotice({ type: "success", message: "Signed out." });
  };

  const machineName = (machineId) => {
    const machine = machinesById.get(Number(machineId));
    return machine
      ? `${machine.name} · ${machine.model}`
      : `Machine #${machineId}`;
  };

  const huaweiProductName = (productId) => {
    const product = huaweiProductsById.get(Number(productId));
    return product ? `${product.productName} - ${product.modelCode}` : `Product #${productId}`;
  };

  const renderCell = (resource, key, record) => {
    if (resource === "users" && key === "name") {
      return displayAccountName(record, `User #${record.id}`);
    }
    if (key === "category") {
      return (
        record.category?.name ||
        categoriesById.get(record.categoryId)?.name ||
        "—"
      );
    }
    if (key === "machine") return machineName(record.machineId);
    if (key === "product") return record.product?.productName ? `${record.product.productName} - ${record.product.modelCode}` : huaweiProductName(record.productId);
    if (resource === "specs" && key === "section") {
      return formatSpecificationSection(record.section);
    }
    if (resource === "specs" && key === "label") {
      return record.label || record.specName || "—";
    }
    if (resource === "specs" && key === "value") {
      const values = splitSpecificationValue(record.value || record.specValue);
      if (!values.length) return "—";

      return (
        <span className="dashboard-spec-values">
          {values.map((value, index) => (
            <span className="dashboard-spec-value" key={`${value}-${index}`}>
              {value}
            </span>
          ))}
        </span>
      );
    }
    if (resource === "specs" && key === "sortOrder") {
      return record.sortOrder ?? 0;
    }
    if (resource === "inquiries" && key === "inquiryType") {
      const inquiryTypeLabels = {
        quotation: "Quotation",
        feasibility: "Feasibility",
        spares: "Spares",
        support: "Support",
      };
      return localizedText(inquiryTypeLabels[record.inquiryType] || record.inquiryType || "—");
    }
    if (key === "video") {
      const videoPath = record.video || record.videoUrl;
      return videoPath ? (
        <div className="dashboard-video-cell">
          <video
            className="dashboard-video-preview"
            src={publicFileUrl(videoPath)}
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            aria-label={`Preview video for ${recordTitle(resource, record)}`}
            onClick={(event) => event.stopPropagation()}
          />
          <a
            className="dashboard-video-link"
            href={publicFileUrl(videoPath)}
            target="_blank"
            rel="noreferrer"
            onClick={(event) => event.stopPropagation()}
          >
            Open video
          </a>
        </div>
      ) : (
        <span className="table-muted">No video</span>
      );
    }
    if (key === "image") {
      const path = resource === "machines"
        ? record.image
        : resource === "huawei"
          ? record.baseImageUrl || huaweiImagesByProductId.get(Number(record.id))?.[0]?.imageUrl
        : resource === "chintReferences" || resource === "huaweiReferences"
          ? record.image
        : resource === "users"
          ? record.profileImage
          : record.imageUrl;
      return path ? (
        <img
          className={`dashboard-thumb ${resource === "users" ? "dashboard-user-thumb" : ""}`}
          src={publicFileUrl(path)}
          loading="lazy"
          decoding="async"
          alt={resource === "huawei" ? `${record.productName || "Huawei product"} image` : resource === "chintReferences" || resource === "huaweiReferences" ? `${record.title || "Project"} image` : resource === "users" ? `${record.name || record.email || "User"} profile` : ""}
        />
      ) : (
        resource === "users" ? (
          <span className="dashboard-user-avatar-fallback" aria-label={`${record.name || "User"} profile placeholder`}>
            {(record.name || record.email || "U").slice(0, 1).toUpperCase()}
          </span>
        ) : (
          <span className="table-muted">No image</span>
        )
      );
    }
    if (key === "galleryCount") {
      if (resource === "huawei") return huaweiImagesByProductId.get(Number(record.id))?.length ?? 0;
      return record.gallery?.length ?? 0;
    }
    if (key === "specCount") return record.specs?.length ?? 0;
    if (key === "document") {
      return record.filePath ? (
        <a
          className="dashboard-file-link"
          href={publicFileUrl(record.filePath)}
          target="_blank"
          rel="noreferrer"
        >
          {record.fileName || record.originalFileName || "Open PDF"}
        </a>
      ) : (
        "—"
      );
    }
    if (key === "fileUrl" || key === "filePath") {
      const filePath = record[key];
      return filePath ? (
        <a className="dashboard-file-link" href={publicFileUrl(filePath)} target="_blank" rel="noreferrer" onClick={(event) => event.stopPropagation()}>
          Open file
        </a>
      ) : "-";
    }
    if (key === "fileSize") return bytesLabel(record.fileSize);
    if (key === "fileSizeBytes") return bytesLabel(record.fileSizeBytes);
    if (key === "status") {
      const statusLabels = {
        new: "New",
        in_progress: "In progress",
        resolved: "Resolved",
        closed: "Closed",
      };
      return (
        <span className={`status-pill status-${record.status}`}>
          {localizedText(statusLabels[record.status] || record.status || "—")}
        </span>
      );
    }
    const value = record[key];
    if (typeof value === "boolean") return value ? "Yes" : "No";
    return value === null || value === undefined || value === ""
      ? "—"
      : String(value);
  };

  if (!token || !account || authChecking) {
    return (
      <AuthGate
        checking={authChecking || Boolean(token && !account)}
        accountMode={accountMode}
        setAccountMode={setAccountMode}
        accountForm={accountForm}
        setAccountForm={setAccountForm}
        submitAccount={submitAccount}
        busy={busy}
        error={notice?.type === "error" ? notice.message : ""}
        success={notice?.type === "success" ? notice.message : ""}
        theme={theme}
        toggleTheme={toggleTheme}
      />
    );
  }
  return (
    <div className="dashboard-shell">
      <DashboardSidebar
        activeSection={activeSection}
        setCurrentSection={setCurrentSection}
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
        loadIssues={loadIssues}
        account={account}
      />
      <div className="dashboard-main">
        <DashboardTopbar
          account={account}
          activeSection={activeSection}
          setActiveSection={setActiveSection}
          search={search}
          setSearch={setSearch}
          theme={theme}
          toggleTheme={toggleTheme}
          signOut={signOut}
          openProfile={openProfile}
          setSidebarOpen={setSidebarOpen}
        />
        <main className="dashboard-content">
          {loadIssues.length > 0 && (
            <div className="dashboard-api-alert" role="status">
              <strong>Some API data could not be loaded.</strong>
              <span>{loadIssues.join(" · ")}</span>
              <button type="button" onClick={loadData}>
                Retry
              </button>
            </div>
          )}
          <div className="dashboard-view-stage" key={activeSection}>
          {activeSection === "overview" ? (
            <DashboardOverview
              records={records}
              loading={loading || loadingResources.has(activeSection)}
              categoryStats={categoryStats}
              topCategoryStats={topCategoryStats}
              categoryTotal={categoryTotal}
              categoryDonutBackground={categoryDonutBackground}
              largestCategoryViewCount={largestCategoryViewCount}
              openCreate={openCreate}
              setCurrentSection={setCurrentSection}
              canManageUsers={canManageUsers}
              canCreateResource={(resource) => resource === "users" ? canManageUsers : hasPermission(resource, "create")}
            />
          ) : activeSection === "permissions" ? (
            <StaffPermissionsPage
              users={records.users}
              token={token}
              selectedUserId={permissionUserId}
              onSelectedUserIdChange={setPermissionUserId}
              onBackToUsers={() => setCurrentSection("users")}
              onSaved={handlePermissionsSaved}
            />
          ) : (
            <ResourceSection
              activeSection={activeSection}
              activeConfig={activeConfig}
              filteredRecords={filteredRecords}
              loading={loading}
              search={deferredSearch}
              loadData={loadData}
              renderCell={renderCell}
              recordTitle={recordTitle}
              onView={(record) => openView(activeSection, record)}
              onImageView={openImageView}
              onCreate={() => openCreate(activeSection)}
              onEdit={(record) => openEdit(activeSection, record)}
              onManagePermissions={openPermissions}
              onDelete={(record) => openDelete(activeSection, record)}
              canCreate={activeSection === "users" ? canManageUsers : hasPermission(activeSection, "create")}
              canUpdate={activeSection === "users" ? canManageUsers : hasPermission(activeSection, "update")}
              canDelete={activeSection === "users"
                ? (record) => canManageUsers && String(record?.id) !== String(account?.id)
                : hasPermission(activeSection, "delete")}
              canManagePermissions={activeSection === "users" && canManageUsers}
            />
          )}{" "}
          </div>
        </main>
      </div>
      {notice && (
        <div
          className={`dashboard-toast toast-${notice.type}`}
          role={notice.type === "error" ? "alert" : "status"}
        >
          <span>{notice.type === "success" ? "✓" : "!"}</span>
          {notice.message}
          <button
            type="button"
            aria-label="Dismiss message"
            onClick={() => setNotice(null)}
          >
            ×
          </button>
        </div>
      )}
      <RecordDialogs
        dialog={dialog}
        form={form}
        setForm={setForm}
        records={records}
        busy={busy}
        onSave={submitRecord}
        onClose={() => setDialog(null)}
        viewTarget={viewTarget}
        onCloseView={() => setViewTarget(null)}
        imageTarget={imageTarget}
        onCloseImage={() => setImageTarget(null)}
        onImageView={openImageView}
        renderCell={renderCell}
        deleteTarget={deleteTarget}
        onCancelDelete={() => setDeleteTarget(null)}
        onConfirmDelete={removeRecord}
      />{" "}
    </div>
  );
};

export default DashboardPage;
