// Resource keys shared by navigation, loading, permissions, and tables.
export const RESOURCE_KEYS = [
  "machines", "categories", "gallery", "specs", "pdfs",
  "huawei", "huaweiCategories", "huaweiImages", "huaweiPdfs",
  "chintReferences", "huaweiReferences", "distributionPartners",
  "telegram", "inquiries", "users",
  "siteContent",
];
// Actions that an administrator can grant to staff users.
export const PERMISSION_ACTIONS = [
  { value: "view", label: "View" },
  { value: "create", label: "Create" },
  { value: "update", label: "Edit" },
  { value: "delete", label: "Delete" },
];
// Human-readable names for each resource permission group.
export const PERMISSION_OPTIONS = [
  ["machines", "CHINT"],
  ["categories", "Categories"],
  ["gallery", "CHINT gallery"],
  ["specs", "Specifications"],
  ["pdfs", "CHINT PDFs"],
  ["huawei", "Huawei products"],
  ["huaweiCategories", "Huawei categories"],
  ["huaweiImages", "Huawei gallery"],
  ["huaweiPdfs", "Huawei PDFs"],
  ["chintReferences", "CHINT projects"],
  ["huaweiReferences", "Huawei projects"],
  ["distributionPartners", "Province projects"],
  ["telegram", "Telegram Support"],
  ["siteContent", "Website content"],
  ["inquiries", "Technical inquiries"],
].map(([resource, label]) => ({ resource, label }));
// Colors reused by category charts and dashboard statistics.
export const CATEGORY_COLORS = ["#1a788c", "#48a6a0", "#7abcb4", "#e0a05f", "#8b9bd1"];
// Client-side upload limits matching backend validation.
export const UPLOAD_LIMITS = {
  image: { bytes: 100 * 1024 * 1024, label: "100 MB" },
  pdf: { bytes: 250 * 1024 * 1024, label: "250 MB" },
  video: { bytes: 250 * 1024 * 1024, label: "250 MB" },
};

// Select options used by the CHINT machine form.
export const MACHINE_TYPE_OPTIONS = [
  { value: "Main Power Distribution", label: "Main Power Distribution" },
  { value: "Sub Power Distribution", label: "Sub Power Distribution" },
  { value: "Final Power Distribution", label: "Final Power Distribution" },
  { value: "Industrial Control", label: "Industrial Control" },
  { value: "Transmission", label: "Transmission" },
  { value: "Distribution", label: "Distribution" },
  { value: "Power Quality & Automation", label: "Power Quality & Automation" },
  { value: "Electricity Meter", label: "Electricity Meter" },
];

// Keep the province selector limited to Cambodia's 25 provinces and capital.
export const PROVINCE_OPTIONS = [
  "Phnom Penh",
  "Banteay Meanchey",
  "Battambang",
  "Kampong Cham",
  "Kampong Chhnang",
  "Kampong Speu",
  "Kampong Thom",
  "Kampot",
  "Kandal",
  "Kep",
  "Koh Kong",
  "Kratie",
  "Mondulkiri",
  "Oddar Meanchey",
  "Pailin",
  "Preah Vihear",
  "Prey Veng",
  "Pursat",
  "Ratanakiri",
  "Siem Reap",
  "Preah Sihanouk",
  "Stung Treng",
  "Svay Rieng",
  "Takeo",
  "Tbong Khmum",
].map((name) => ({ value: name, label: name }));

// Shared field definitions for project-reference forms.
const PROJECT_REFERENCE_FIELDS = [
  { name: "referenceCode", label: "Project ID", section: "Project details", required: true, placeholder: "KH-SEC-2200" },
  { name: "title", label: "Project title", section: "Project details", required: true, placeholder: "Solar project" },
  { name: "category", label: "Category", section: "Project details", placeholder: "Residential Development" },
  { name: "sector", label: "Sector", section: "Project details", placeholder: "Manufacturing" },
  { name: "country", label: "Country", section: "Location", defaultValue: "Cambodia" },
  { name: "region", label: "Region", section: "Location", defaultValue: "Cambodia" },
  { name: "location", label: "Project location", section: "Location", placeholder: "City, country" },
  { name: "stateCity", label: "State / city", section: "Location", placeholder: "Phnom Penh" },
  { name: "monthYear", label: "Month / year", section: "Schedule and scale", placeholder: "April 2026" },
  { name: "scale", label: "Project scale", section: "Schedule and scale", placeholder: "Infrastructure" },
  { name: "year", label: "Delivery year", section: "Schedule and scale", type: "number", min: 0, defaultValue: 2026 },
  { name: "status", label: "Status", section: "Schedule and scale", defaultValue: "Operational", placeholder: "Operational" },
  { name: "capacityKw", label: "Capacity (kW)", section: "Project metrics", type: "number", min: 0, placeholder: "2200" },
  { name: "locationCount", label: "Site count", section: "Project metrics", type: "number", min: 0, defaultValue: 1 },
  { name: "storageKwh", label: "Storage (kWh)", section: "Project metrics", type: "number", min: 0, defaultValue: 0 },
  { name: "displayOrder", label: "Display order", section: "Publishing", type: "number", min: 0, defaultValue: 0 },
  { name: "isPublished", label: "Published", section: "Publishing", type: "boolean", defaultValue: true },
  { name: "imageFile", label: "Project image", section: "Publishing", type: "file", apiField: "image", accept: "image/*", maxSize: UPLOAD_LIMITS.image.bytes, maxSizeLabel: UPLOAD_LIMITS.image.label, currentKey: "image", currentLabel: "Open image" },
  { name: "description", label: "Description", section: "Card content", type: "textarea", rows: 4, placeholder: "Short description shown on the project card." },
  { name: "specs", label: "Card specifications", section: "Card content", type: "textarea", rows: 6, placeholder: "System: 2.2 MW on-grid\nProducts: Inverter · Meter · SmartLogger\nKey selling points: Technical support", helpText: "Enter one specification per line using Label: Value." },
  { name: "sourceUrl", label: "Source URL", section: "Card content", placeholder: "https://example.com/project" },
];

// Derive the smaller Huawei reference form from the shared definitions.
const HUAWEI_REFERENCE_FIELDS = PROJECT_REFERENCE_FIELDS
  .filter(({ name }) => [
    "referenceCode", "title", "sector", "country", "region", "location", "status",
    "capacityKw", "locationCount", "storageKwh", "displayOrder", "isPublished",
    "imageFile", "specs", "sourceUrl",
  ].includes(name))
  .map((field) => ({
    ...field,
    section: ["referenceCode", "title", "sector", "status"].includes(field.name)
      ? "Project details"
      : ["country", "region", "location"].includes(field.name)
        ? "Location"
        : ["capacityKw", "locationCount", "storageKwh"].includes(field.name)
          ? "Project metrics"
          : ["specs", "sourceUrl"].includes(field.name)
            ? "Project specifications"
            : "Publishing",
    ...(field.name === "sector" && { label: "Industry sector", required: true }),
    ...(field.name === "country" && { required: true, defaultValue: "Cambodia" }),
    ...(field.name === "region" && { label: "Region / geography", required: true, defaultValue: "Cambodia", placeholder: "Cambodia" }),
    ...(field.name === "location" && { required: true, placeholder: "Phnom Penh Special Economic Zone, Phnom Penh" }),
    ...(field.name === "status" && {
      label: "Project status",
      type: "select",
      required: true,
      defaultValue: "Operational",
      options: [
        { value: "Operational", label: "Operational" },
        { value: "Live", label: "Live" },
        { value: "Commissioning", label: "Commissioning" },
        { value: "Upgrading", label: "Upgrading" },
        { value: "Planning", label: "Planning" },
      ],
    }),
    ...(field.name === "capacityKw" && { label: "System capacity (kW)", min: 1, required: true, placeholder: "2200" }),
    ...(field.name === "locationCount" && { label: "Project sites", min: 1, required: true, defaultValue: 1 }),
    ...(field.name === "storageKwh" && { label: "Battery storage (kWh)", defaultValue: 0 }),
    ...(field.name === "imageFile" && { requiredOnCreate: true }),
    ...(field.name === "specs" && {
      label: "Project specifications",
      rows: 6,
      required: true,
      placeholder: "System: 2.2 MW on-grid\nStorage: 884 kWh BESS\nProducts: Inverter, Meter, SmartLogger\nKey selling points: Technical support, product quality\nPermission to publish: Approved",
      helpText: "Enter one Label: Value per line. Use System, Storage, Products, Key selling points, and Permission to publish for the project card and downloadable specification.",
    }),
    ...(field.name === "sourceUrl" && { label: "Project source URL", type: "url" }),
  }));

// Define CHINT-specific project-reference fields.
const CHINT_REFERENCE_FIELDS = [
  { name: "referenceCode", label: "Project ID", section: "Project details", required: true, placeholder: "CHINT-KH-001" },
  { name: "title", label: "Project title", section: "Project details", required: true, placeholder: "EAST Condo" },
  { name: "category", label: "Project category", section: "Project details", required: true, placeholder: "Residential Development" },
  {
    name: "sector",
    label: "Sector",
    section: "Project details",
    type: "select",
    required: true,
    options: [
      { value: "residential", label: "Residential" },
      { value: "industrial", label: "Industrial" },
      { value: "education", label: "Education" },
      { value: "healthcare", label: "Healthcare" },
      { value: "hospitality", label: "Hospitality" },
      { value: "infrastructure", label: "Infrastructure" },
      { value: "energy", label: "Energy Storage" },
    ],
  },
  { name: "description", label: "Project overview", section: "Project details", type: "textarea", rows: 4, required: true, placeholder: "Describe the CHINT installation and project outcome." },
  { name: "location", label: "Project location", section: "Location and classification", required: true, placeholder: "Sen Sok, Phnom Penh" },
  { name: "stateCity", label: "State / city", section: "Location and classification", placeholder: "Phnom Penh" },
  { name: "region", label: "Region", section: "Location and classification", required: true, defaultValue: "Cambodia", placeholder: "Cambodia" },
  { name: "scale", label: "Project scale", section: "Location and classification", required: true, placeholder: "Commercial & Industrial" },
  { name: "year", label: "Delivery year", section: "Schedule", type: "number", min: 1900, defaultValue: 2026, required: true },
  { name: "monthYear", label: "Month / year", section: "Schedule", placeholder: "April 2026" },
  {
    name: "specs",
    label: "Products and reference details",
    section: "Products and permissions",
    type: "textarea",
    rows: 5,
    required: true,
    placeholder: "Products: MDB 3200A, SDM\nKey selling point: Price, Quality\nExternal publication: Yes",
    helpText: "Add one Label: Value per line. Use Products, Key selling point, and External publication to populate the reference details.",
  },
  { name: "displayOrder", label: "Display order", section: "Publishing", type: "number", min: 0, defaultValue: 0 },
  { name: "isPublished", label: "Published", section: "Publishing", type: "boolean", defaultValue: true },
  { name: "imageFile", label: "Project image", section: "Publishing", type: "file", apiField: "image", accept: "image/*", requiredOnCreate: true, maxSize: UPLOAD_LIMITS.image.bytes, maxSizeLabel: UPLOAD_LIMITS.image.label, currentKey: "image", currentLabel: "Open image" },
];

// Define the province project fields used by the project list and detail pages.
const DISTRIBUTION_PARTNER_FIELDS = [
  { name: "partnerCode", label: "Partner ID", section: "Project details", required: true, placeholder: "01" },
  { name: "provinceName", label: "Province name", section: "Project details", type: "select", required: true, options: PROVINCE_OPTIONS },
  { name: "name", label: "Partner name", section: "Project details", required: true, placeholder: "Partner One" },
  { name: "projectType", label: "Project type", section: "Project details", required: true, placeholder: "Urban power distribution" },
  { name: "projectFocus", label: "Project focus", section: "Project details", type: "textarea", rows: 3, placeholder: "Commercial and service-area projects." },
  {
    name: "status",
    label: "Status",
    section: "Project details",
    type: "select",
    required: true,
    defaultValue: "active",
    options: [
      { value: "active", label: "Still have" },
      { value: "closed", label: "Closed shop" },
      { value: "moved", label: "Moved, stopped selling" },
      { value: "unchecked", label: "Not checked" },
    ],
  },
  { name: "representative", label: "Sales representative", section: "Partner details", required: true, placeholder: "L-Sara" },
  { name: "representativeCode", label: "Representative code", section: "Partner details", placeholder: "L-Sara" },
  { name: "address", label: "Address", section: "Location", required: true, placeholder: "Central market, service area" },
  { name: "dateInstalled", label: "Date installed", section: "Location", type: "date" },
  { name: "latitude", label: "Latitude", section: "Location", type: "number", min: -90, max: 90, placeholder: "11.5564" },
  { name: "longitude", label: "Longitude", section: "Location", type: "number", min: -180, max: 180, placeholder: "104.9282" },
  { name: "mapUrl", label: "Map URL", section: "Location", type: "url", placeholder: "https://maps.google.com/..." },
  { name: "mainImageFile", label: "Main project image", section: "Media", type: "file", apiField: "image", accept: "image/*", maxSize: UPLOAD_LIMITS.image.bytes, maxSizeLabel: UPLOAD_LIMITS.image.label, currentKey: "mainImage", currentLabel: "Open main image" },
  { name: "galleryImageFiles", label: "Gallery image files", section: "Media", type: "file", apiField: "galleryImages", accept: "image/*", multiple: true, allowMultipleOnEdit: true, maxSize: UPLOAD_LIMITS.image.bytes, maxSizeLabel: UPLOAD_LIMITS.image.label, helpText: "Choose one or more image files. You can also paste image URLs below." },
  { name: "galleryImages", label: "Gallery image URLs", section: "Media", type: "url-list", format: "url-list", rows: 4, placeholder: "https://example.com/photo-1.jpg\nhttps://example.com/photo-2.jpg", helpText: "Paste one image URL per line, or choose image files above." },
  { name: "description", label: "Description", section: "Content", type: "textarea", rows: 4, placeholder: "Describe this province project." },
  { name: "displayOrder", label: "Display order", section: "Publishing", type: "number", min: 0, defaultValue: 0 },
  { name: "isPublished", label: "Published", section: "Publishing", type: "boolean", defaultValue: true },
];

// Configure labels, endpoints, form fields, and table behavior per resource.
export const RESOURCE_CONFIG = {
  machines: {
    title: "CHINT",
    singular: "CHINT product",
    description: "Manage CHINT inventory, categories, and technical details.",
    endpoint: "/api/machines",
    icon: "M",
    fields: [
      { name: "name", label: "CHINT name", section: "Product details", required: true, placeholder: "Precision Pro 5K" },
      { name: "model", label: "Model", section: "Product details", required: true, placeholder: "EFS-CNC-5000" },
      { name: "categoryId", label: "Category", section: "Product details", type: "relation", resource: "categories", required: true },
      { name: "machineType", label: "CHINT type", section: "Product details", type: "select", options: MACHINE_TYPE_OPTIONS },
      { name: "power", label: "Power", section: "Product details", placeholder: "35 kW" },
      { name: "precision", label: "Precision", section: "Product details", placeholder: "0.001 mm" },
      { name: "availability", label: "Availability", section: "Product details", placeholder: "In stock" },
      { name: "badge", label: "Badge", section: "Product details", placeholder: "New arrival" },
      { name: "description", label: "Description", section: "Product content", type: "textarea", placeholder: "Describe the CHINT product and its intended application." },
      { name: "imageFile", label: "CHINT image", section: "Media uploads", type: "file", apiField: "image", accept: "image/*", maxSize: UPLOAD_LIMITS.image.bytes, maxSizeLabel: UPLOAD_LIMITS.image.label },
      { name: "videoFile", label: "CHINT video", section: "Media uploads", type: "file", apiField: "video", accept: "video/*", maxSize: UPLOAD_LIMITS.video.bytes, maxSizeLabel: UPLOAD_LIMITS.video.label, currentKey: "video", clearField: "removeVideo" },
    ],
  },
  categories: {
    title: "Categories",
    singular: "category",
    description: "Group CHINT products and control which categories are active.",
    endpoint: "/api/categories",
    icon: "C",
    fields: [
      { name: "name", label: "Category name", section: "Category details", required: true, placeholder: "Milling centers" },
      { name: "description", label: "Description", section: "Category details", type: "textarea", placeholder: "Category description" },
      {
        name: "status",
        label: "Status",
        section: "Publishing",
        type: "select",
        required: true,
        options: [
          { value: "active", label: "Active" },
          { value: "inactive", label: "Inactive" },
        ],
      },
    ],
  },
  gallery: {
    title: "Gallery",
    singular: "gallery image",
    description: "Upload, order, and manage CHINT gallery images.",
    endpoint: "/api/machine-galleries",
    icon: "G",
    fields: [
      { name: "machineId", label: "CHINT", section: "Gallery details", type: "relation", resource: "machines", required: true },
      { name: "sortOrder", label: "Sort order", section: "Gallery details", type: "number", min: 0, required: true, placeholder: "0" },
      {
        name: "imageFile",
        label: "Gallery images",
        section: "Media uploads",
        type: "file",
        apiField: "image",
        accept: "image/*",
        multiple: true,
        requiredOnCreate: true,
        helpText: "Select multiple images to create gallery records in one step.",
        maxSize: UPLOAD_LIMITS.image.bytes,
        maxSizeLabel: UPLOAD_LIMITS.image.label,
      },
    ],
  },
  specs: {
    title: "Specifications",
    singular: "specification",
    description: "Build the specification sections and bullet points shown with each CHINT product. Add one row per bullet, or enter multiple values on separate lines.",
    endpoint: "/api/machine-specs",
    icon: "S",
    fields: [
      { name: "machineId", label: "CHINT", section: "Specification details", type: "relation", resource: "machines", required: true },
      { name: "section", label: "Section", section: "Specification details", required: true, placeholder: "Electrical and Control Characteristics" },
      { name: "value", label: "Specification value", section: "Specification details", type: "textarea", rows: 4, required: true, placeholder: "IEC/EN 60947-1\nIEC/EN 60947-2", helpText: "Enter one value per line. Each line is displayed as a separate bullet." },
      { name: "sortOrder", label: "Display order", section: "Publishing", type: "number", min: 0, defaultValue: 0, placeholder: "0" },
    ],
  },
  pdfs: {
    title: "PDF library",
    singular: "PDF document",
    description: "Attach product manuals, catalogs, and technical documents.",
    endpoint: "/api/machine-pdfs",
    icon: "P",
    fields: [
      { name: "machineId", label: "CHINT", section: "Document details", type: "relation", resource: "machines", required: true },
      { name: "fileName", label: "Document name", section: "Document details", placeholder: "Service manual.pdf" },
      {
        name: "pdfFile",
        label: "PDF files",
        section: "Document upload",
        type: "file",
        apiField: "file",
        accept: ".pdf,application/pdf",
        multiple: true,
        requiredOnCreate: true,
        helpText: "Select multiple PDF documents to add them to this CHINT product in one step.",
        maxSize: UPLOAD_LIMITS.pdf.bytes,
        maxSizeLabel: UPLOAD_LIMITS.pdf.label,
      },
    ],
  },
  huawei: {
    title: "Huawei Products",
    singular: "Huawei product",
    description: "Manage Huawei products and their catalog relationships.",
    endpoint: "/api/huawei",
    icon: "H",
    fields: [
      { name: "categoryId", label: "Category", section: "Product details", type: "relation", resource: "huaweiCategories", required: true },
      { name: "brandName", label: "Brand", section: "Product details", defaultValue: "Huawei" },
      { name: "modelCode", label: "Model code", section: "Product details", required: true, placeholder: "SUN2000-600W-PA0" },
      { name: "productName", label: "Product name", section: "Product details", required: true, placeholder: "SUN2000-600W-PA0" },
      // The backend upload middleware accepts the multipart file field "image"
      // and maps it to the Huawei baseImageUrl column.
      { name: "baseImageFile", label: "Base image", section: "Media and publishing", type: "file", apiField: "image", accept: "image/*", maxSize: UPLOAD_LIMITS.image.bytes, maxSizeLabel: UPLOAD_LIMITS.image.label, currentKey: "baseImageUrl", currentLabel: "Open base image", helpText: "Used as the main image on Huawei product cards." },
      { name: "displayOrder", label: "Display order", section: "Media and publishing", type: "number", min: 0, defaultValue: 0 },
    ],
  },
  huaweiCategories: {
    title: "Huawei Categories",
    singular: "Huawei category",
    description: "Manage the Huawei product categories used by products and site pages.",
    endpoint: "/api/huawei-categories",
    icon: "C",
    fields: [
      { name: "name", label: "Category name", section: "Category details", required: true },
      { name: "description", label: "Description", section: "Category details", type: "textarea" },
      { name: "isActive", label: "Active", section: "Publishing", type: "select", defaultValue: "true", options: [
        { value: "true", label: "Active" }, { value: "false", label: "Inactive" },
      ] },
      { name: "displayOrder", label: "Display order", section: "Publishing", type: "number", min: 0, defaultValue: 0 },
    ],
  },
  huaweiImages: {
    title: "Huawei Gallery",
    singular: "Huawei product image",
    description: "Attach and order product images for the Huawei catalog.",
    endpoint: "/api/huawei-product-images",
    icon: "G",
    fields: [
      { name: "productId", label: "Product", section: "Image details", type: "relation", resource: "huawei", required: true },
      { name: "altText", label: "Alt text", section: "Image details" },
      { name: "isPrimary", label: "Primary image", section: "Image details", type: "select", defaultValue: "false", options: [
        { value: "true", label: "Yes" }, { value: "false", label: "No" },
      ] },
      { name: "displayOrder", label: "Display order", section: "Publishing", type: "number", min: 0, defaultValue: 0 },
      {
        name: "imageFile",
        label: "Product images",
        section: "Media uploads",
        type: "file",
        apiField: "image",
        accept: "image/*",
        multiple: true,
        requiredOnCreate: true,
        helpText: "Select multiple images. If Primary image is Yes, only the first image will be primary.",
        maxSize: UPLOAD_LIMITS.image.bytes,
        maxSizeLabel: UPLOAD_LIMITS.image.label,
        currentKey: "imageUrl",
        currentLabel: "Open image",
      },
      { name: "description", label: "Description", section: "Image details", type: "textarea" },
    ],
  },
  huaweiPdfs: {
    title: "Huawei PDF Library",
    singular: "Huawei PDF",
    description: "Store product PDF metadata for datasheets and technical documents.",
    endpoint: "/api/huawei-product-pdfs",
    icon: "P",
    fields: [
      { name: "productId", label: "Product", section: "Document details", type: "relation", resource: "huawei", required: true },
      { name: "title", label: "Title", section: "Document details", required: true },
      { name: "description", label: "Description", section: "Document details", type: "textarea" },
      {
        name: "pdfFile",
        label: "PDF files",
        section: "Document upload",
        type: "file",
        apiField: "file",
        accept: ".pdf,application/pdf",
        multiple: true,
        requiredOnCreate: true,
        helpText: "Select multiple PDFs. Each document will use the selected filename in the library.",
        maxSize: UPLOAD_LIMITS.pdf.bytes,
        maxSizeLabel: UPLOAD_LIMITS.pdf.label,
        currentKey: "filePath",
        currentLabel: "Open PDF",
      },
      { name: "isPublished", label: "Published", section: "Publishing", type: "boolean", defaultValue: true },
    ],
  },
  chintReferences: {
    title: "CHINT Projects",
    singular: "project",
    description: "Manage CHINT project cards without changing Huawei projects.",
    endpoint: "/api/chint-project-references",
    listEndpoint: "/api/chint-project-references/manage",
    icon: "R",
    fields: CHINT_REFERENCE_FIELDS,
  },
  huaweiReferences: {
    title: "Huawei Projects",
    singular: "project",
    description: "Manage Huawei project cards without changing CHINT projects.",
    endpoint: "/api/huawei-project-references",
    listEndpoint: "/api/huawei-project-references/manage",
    icon: "R",
    fields: HUAWEI_REFERENCE_FIELDS,
  },
  distributionPartners: {
    title: "Province Projects",
    singular: "province project",
    description: "Manage province partner records, project details, gallery images, and map locations.",
    endpoint: "/api/distribution-partners",
    listEndpoint: "/api/distribution-partners/manage",
    batchUploads: false,
    icon: "D",
    fields: DISTRIBUTION_PARTNER_FIELDS,
  },
  telegram: {
    title: "Telegram Support",
    singular: "Telegram support",
    description: "Manage the public Telegram support button and its destination.",
    endpoint: "/api/telegram-support",
    listEndpoint: "/api/telegram-support/manage",
    icon: "T",
    fields: [
      { name: "label", label: "Button label", section: "Support details", required: true, defaultValue: "Support", placeholder: "Support" },
      { name: "username", label: "Telegram username", section: "Support details", required: true, placeholder: "@your_username" },
      { name: "isActive", label: "Active", section: "Publishing", type: "boolean", defaultValue: true },
      { name: "displayOrder", label: "Display order", section: "Publishing", type: "number", min: 0, defaultValue: 0 },
    ],
  },
  inquiries: {
    title: "Technical inquiries",
    singular: "technical inquiry",
    description: "Review and manage technical inquiries submitted from the website.",
    endpoint: "/api/inquiries",
    listEndpoint: "/api/inquiries/manage",
    icon: "I",
    fields: [
      {
        name: "inquiryType",
        label: "Inquiry type",
        section: "Inquiry details",
        type: "select",
        required: true,
        options: [
          { value: "feasibility", label: "Feasibility" },
          { value: "spares", label: "Spares" },
          { value: "support", label: "Support" },
        ],
      },
      { name: "name", label: "Name", section: "Inquiry details", required: true, placeholder: "Customer name" },
      { name: "email", label: "Email", section: "Inquiry details", type: "email", required: true, placeholder: "customer@example.com" },
      { name: "phone", label: "Phone number", section: "Inquiry details", type: "tel", placeholder: "+855 12 345 678" },
      { name: "machineSeries", label: "Machine series", section: "Inquiry details", placeholder: "CHINT low voltage" },
      { name: "organization", label: "Organization", section: "Inquiry details", placeholder: "Company name" },
      { name: "description", label: "Description", section: "Inquiry details", type: "textarea", required: true, rows: 5 },
      {
        name: "status",
        label: "Status",
        section: "Workflow",
        type: "select",
        required: true,
        defaultValue: "new",
        options: [
          { value: "new", label: "New" },
          { value: "in_progress", label: "In progress" },
          { value: "resolved", label: "Resolved" },
          { value: "closed", label: "Closed" },
        ],
      },
    ],
  },
  users: {
    title: "Users",
    singular: "user",
    description: "Create, update, and remove dashboard users and their access credentials.",
    endpoint: "/api/users",
    createEndpoint: "/api/users/manage",
    icon: "U",
    fields: [
      { name: "name", label: "Name", section: "Account details", required: true, placeholder: "Alex Morgan" },
      { name: "email", label: "Email", section: "Account details", type: "email", required: true, placeholder: "alex@example.com" },
      { name: "role", label: "Role", section: "Account details", type: "select", required: true, defaultValue: "staff", options: [
        { value: "staff", label: "Staff" },
        { value: "admin", label: "Admin" },
      ] },
      { name: "password", label: "Password", section: "Security", type: "password", requiredOnCreate: true, minLength: 15, placeholder: "At least 15 characters", helpText: "Use 15 or more characters. A passphrase is welcome." },
      { name: "profileImageFile", label: "Profile image", section: "Profile media", type: "file", apiField: "image", accept: "image/*", maxSize: UPLOAD_LIMITS.image.bytes, maxSizeLabel: UPLOAD_LIMITS.image.label },
    ],
  },
};

export const NAV_ITEMS = [
  { key: "overview", label: "Overview", icon: "⌂" },
  {
    key: "machines",
    label: RESOURCE_CONFIG.machines.title,
    icon: RESOURCE_CONFIG.machines.icon,
    children: ["machines", "categories", "gallery", "specs", "pdfs"].map((key) => ({
      key,
      label: RESOURCE_CONFIG[key].title,
      icon: RESOURCE_CONFIG[key].icon,
    })),
  },
  {
    key: "huawei",
    label: "Huawei",
    icon: RESOURCE_CONFIG.huawei.icon,
    children: ["huawei", "huaweiCategories", "huaweiImages", "huaweiPdfs"].map((key) => ({
      key,
      label: RESOURCE_CONFIG[key].title,
      icon: RESOURCE_CONFIG[key].icon,
    })),
  },
  { key: "chintReferences", label: RESOURCE_CONFIG.chintReferences.title, icon: RESOURCE_CONFIG.chintReferences.icon },
  { key: "huaweiReferences", label: RESOURCE_CONFIG.huaweiReferences.title, icon: RESOURCE_CONFIG.huaweiReferences.icon },
  { key: "distributionPartners", label: RESOURCE_CONFIG.distributionPartners.title, icon: RESOURCE_CONFIG.distributionPartners.icon },
  { key: "telegram", label: RESOURCE_CONFIG.telegram.title, icon: RESOURCE_CONFIG.telegram.icon },
  { key: "inquiries", label: RESOURCE_CONFIG.inquiries.title, icon: RESOURCE_CONFIG.inquiries.icon },
  { key: "siteContent", label: "Website content", icon: "T" },
  { key: "users", label: RESOURCE_CONFIG.users.title, icon: RESOURCE_CONFIG.users.icon },
  { key: "permissions", label: "Staff permissions", icon: "P" },
];

export const TABLE_COLUMNS = {
  machines: [
    { key: "image", label: "Image" },
    { key: "name", label: "CHINT" },
    { key: "model", label: "Model" },
    { key: "description", label: "Description" },
    { key: "category", label: "Category" },
    { key: "machineType", label: "Type" },
    { key: "galleryCount", label: "Gallery" },
    { key: "specCount", label: "Specs" },
    { key: "video", label: "Video" },
  ],
  categories: [
    { key: "name", label: "Category" },
    { key: "description", label: "Description" },
    { key: "status", label: "Status" },
  ],
  gallery: [
    { key: "image", label: "Image" },
    { key: "machine", label: "CHINT" },
    { key: "sortOrder", label: "Sort order" },
  ],
  specs: [
    { key: "machine", label: "CHINT" },
    { key: "section", label: "Section" },
    { key: "label", label: "Item" },
    { key: "value", label: "Value" },
    { key: "sortOrder", label: "Order" },
  ],
  pdfs: [
    { key: "machine", label: "CHINT" },
    { key: "document", label: "Document" },
    { key: "fileSize", label: "Size" },
  ],
  huawei: [
    { key: "image", label: "Image" }, { key: "productName", label: "Product" }, { key: "modelCode", label: "Model code" }, { key: "category", label: "Category" }, { key: "galleryCount", label: "Gallery" }, { key: "status", label: "Status" }, { key: "displayOrder", label: "Order" },
  ],
  huaweiCategories: [
    { key: "name", label: "Category" }, { key: "isActive", label: "Active" }, { key: "displayOrder", label: "Order" },
  ],
  huaweiImages: [
    { key: "image", label: "Image" }, { key: "product", label: "Product" }, { key: "altText", label: "Alt text" }, { key: "description", label: "Description" }, { key: "isPrimary", label: "Primary" }, { key: "displayOrder", label: "Order" },
  ],
  huaweiPdfs: [
    { key: "product", label: "Product" }, { key: "title", label: "Title" }, { key: "description", label: "Description" }, { key: "document", label: "PDF" }, { key: "fileSizeBytes", label: "Size" }, { key: "isPublished", label: "Published" },
  ],
  chintReferences: [
    { key: "image", label: "Image" }, { key: "referenceCode", label: "Project ID" }, { key: "title", label: "Project" }, { key: "category", label: "Category" }, { key: "location", label: "Location" }, { key: "status", label: "Status" }, { key: "isPublished", label: "Published" }, { key: "displayOrder", label: "Order" },
  ],
  huaweiReferences: [
    { key: "image", label: "Image" }, { key: "referenceCode", label: "Project ID" }, { key: "title", label: "Project" }, { key: "sector", label: "Sector" }, { key: "location", label: "Location" }, { key: "status", label: "Status" }, { key: "isPublished", label: "Published" }, { key: "displayOrder", label: "Order" },
  ],
  distributionPartners: [
    { key: "image", label: "Image" }, { key: "partnerCode", label: "Partner ID" }, { key: "name", label: "Partner" }, { key: "provinceName", label: "Province" }, { key: "projectType", label: "Project type" }, { key: "status", label: "Status" }, { key: "representative", label: "Sales rep" }, { key: "isPublished", label: "Published" },
  ],
  telegram: [
    { key: "label", label: "Label" }, { key: "username", label: "Telegram username" }, { key: "isActive", label: "Active" }, { key: "displayOrder", label: "Order" },
  ],
  inquiries: [
    { key: "inquiryType", label: "Type" }, { key: "name", label: "Name" }, { key: "email", label: "Email" }, { key: "phone", label: "Phone number" }, { key: "machineSeries", label: "Machine series" }, { key: "organization", label: "Organization" }, { key: "description", label: "Description" }, { key: "status", label: "Status" },
  ],
  users: [
    { key: "image", label: "Profile" },
    { key: "name", label: "Name" },
    { key: "email", label: "Email" },
    { key: "role", label: "Role" },
  ],
};

// emptyRecords renders or coordinates this feature's reusable process.
export const emptyRecords = () => ({
  machines: [],
  categories: [],
  gallery: [],
  specs: [],
  pdfs: [],
  users: [],
  huawei: [],
  huaweiCategories: [],
  huaweiImages: [],
  huaweiPdfs: [],
  chintReferences: [],
  huaweiReferences: [],
  distributionPartners: [],
  telegram: [],
  inquiries: [],
  siteContent: [],
});
