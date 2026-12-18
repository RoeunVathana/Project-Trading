// Keep shared province partner records separate from React components.
// Use stable Unsplash image URLs for the project-photo presentation layer.
import { API_BASE_URL } from "../../dashboard/dashboardApi";

export const projectImages = [
  "https://images.unsplash.com/photo-1586864387967-d02ef85d93e8?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1473341304170-971dccb5ac1e?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1509391366360-2e959784a276?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1553413077-190dd305871c?auto=format&fit=crop&w=1200&q=80",
];

// Keep backend media paths usable when the API returns a relative upload URL.
const publicMediaUrl = (value) => {
  if (!value) return "";
  if (/^https?:\/\//i.test(value)) return value;
  return `${API_BASE_URL}${String(value).startsWith("/") ? "" : "/"}${value}`;
};

// Convert nullable database coordinates into values that can safely be used by a map.
const mapCoordinate = (value) => {
  if (value === null || value === undefined || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

// Normalize one dashboard record to the shape already consumed by province pages.
export const normalizePartnerRecord = (record) => {
  const provinceName = record.provinceName || record.province || "Province";
  const provinceSlug = record.provinceSlug || toProvinceSlug(provinceName);
  const galleryImages = Array.isArray(record.galleryImages)
    ? record.galleryImages.map(publicMediaUrl).filter(Boolean)
    : [];
  const image = publicMediaUrl(record.mainImage || record.image || galleryImages[0]);
  const latitude = mapCoordinate(record.latitude);
  const longitude = mapCoordinate(record.longitude);

  return {
    ...record,
    id: String(record.partnerCode || record.id),
    backendId: record.id,
    partnerCode: String(record.partnerCode || record.id),
    province: provinceName,
    provinceSlug,
    statusLabel: record.statusLabel || STATUS_LABELS[record.status] || record.status,
    image,
    galleryImages,
    latitude,
    longitude,
    mapUrl: record.mapUrl || "",
    hasMap: Boolean(record.mapUrl || (latitude !== null && longitude !== null) || record.address),
    isBackendRecord: true,
  };
};

// Load the public province records created or edited in the dashboard.
const fetchPartnerPage = async ({ provinceSlug = "", page = 1, limit = 100 } = {}, signal) => {
  const query = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (provinceSlug) query.set("provinceSlug", provinceSlug);
  const response = await fetch(`${API_BASE_URL}/api/distribution-partners?${query}`, { signal });
  const result = await response.json().catch(() => ({}));

  if (!response.ok || result.success === false) {
    throw new Error(result.message || "Unable to load province partner records.");
  }

  return result;
};

// Load all pages for one province so a province can grow beyond the first API page.
export const fetchProvinceRecords = async (provinceNameOrSlug, { signal } = {}) => {
  const provinceProfile = getProvinceProfile(provinceNameOrSlug);
  const provinceSlug = toProvinceSlug(provinceProfile.name);
  const firstPage = await fetchPartnerPage({ provinceSlug, page: 1 }, signal);
  const totalPages = firstPage.pagination?.totalPages || 1;
  const remainingPages = await Promise.all(
    Array.from({ length: Math.max(0, totalPages - 1) }, (_, index) => (
      fetchPartnerPage({ provinceSlug, page: index + 2 }, signal)
    )),
  );

  return [firstPage, ...remainingPages]
    .flatMap((result) => Array.isArray(result.data) ? result.data : [])
    .map(normalizePartnerRecord);
};

// Load all published province projects for cross-province representative cards.
export const fetchAllProvinceRecords = async ({ signal } = {}) => {
  const firstPage = await fetchPartnerPage({ page: 1 }, signal);
  const totalPages = firstPage.pagination?.totalPages || 1;
  const remainingPages = await Promise.all(
    Array.from({ length: Math.max(0, totalPages - 1) }, (_, index) => (
      fetchPartnerPage({ page: index + 2 }, signal)
    )),
  );

  return [firstPage, ...remainingPages]
    .flatMap((result) => Array.isArray(result.data) ? result.data : [])
    .map(normalizePartnerRecord);
};

// Render a readable location while avoiding a duplicate province name when it is already in the address.
export const formatPartnerAddress = (record) => {
  const address = String(record?.address || "").trim();
  const province = String(record?.province || record?.provinceName || "").trim();
  if (!address) return province;
  if (!province || address.toLowerCase().includes(province.toLowerCase())) return address;
  return `${address}, ${province}`;
};

const STATUS_LABELS = {
  active: "Still have",
  closed: "Closed shop",
  moved: "Moved, stopped selling",
  unchecked: "Not checked",
};

export const partnerRecords = [
  {
    id: "01",
    status: "closed",
    statusLabel: "Closed shop",
    name: "Partner One",
    representative: "S-Sothea",
    address: "Main road, service area",
    hasMap: false,
    image: projectImages[0],
  },
  {
    id: "02",
    status: "moved",
    statusLabel: "Moved, stopped selling",
    name: "Partner Two",
    representative: "L-Sara",
    address: "Central market, service area",
    hasMap: false,
    image: projectImages[1],
  },
  {
    id: "03",
    status: "closed",
    statusLabel: "Closed shop",
    name: "Partner Three",
    representative: "S-Sothea",
    address: "North district, service area",
    hasMap: false,
    image: projectImages[2],
  },
  {
    id: "04",
    status: "closed",
    statusLabel: "Closed shop",
    name: "Partner Four",
    representative: "C-Veasna",
    address: "South district, service area",
    hasMap: false,
    image: projectImages[3],
  },
  {
    id: "05",
    status: "active",
    statusLabel: "Still have",
    name: "Partner Five",
    representative: "L-Sara",
    address: "City center, service area",
    hasMap: true,
    image: projectImages[4],
  },
  {
    id: "06",
    status: "active",
    statusLabel: "Still have",
    name: "Partner Six",
    representative: "L-Sara",
    address: "East district, service area",
    hasMap: true,
    image: projectImages[0],
  },
  {
    id: "07",
    status: "unchecked",
    statusLabel: "Not checked",
    name: "Partner Seven",
    representative: "C-Veasna",
    address: "West district, service area",
    hasMap: false,
    image: projectImages[1],
  },
  {
    id: "08",
    status: "active",
    statusLabel: "Still have",
    name: "Partner Eight",
    representative: "S-Sothea",
    address: "Industrial area, service area",
    hasMap: true,
    image: projectImages[2],
  },
  {
    id: "09",
    status: "active",
    statusLabel: "Still have",
    name: "Partner Nine",
    representative: "C-Veasna",
    address: "Highway area, service area",
    hasMap: true,
    image: projectImages[3],
  },
];

// Convert a province display name into the route slug used by province links.
export const toProvinceSlug = (provinceName) => provinceName.toLowerCase().replace(/\s+/g, "-");

// Keep province-specific project information in one data source so every
// province file can render its own project type without duplicating the page.
export const provinceProfiles = {
  "phnom-penh": { name: "Phnom Penh", projectType: "Urban power distribution", projectFocus: "Commercial, residential and service-area projects", areas: ["Central market", "Doun Penh", "Sen Sok"] },
  "banteay-meanchey": { name: "Banteay Meanchey", projectType: "Border and commercial distribution", projectFocus: "Border-trade, commercial and service-area projects", areas: ["Poipet border", "Sisophon market", "Malai"] },
  battambang: { name: "Battambang", projectType: "Agricultural and commercial distribution", projectFocus: "Agricultural, commercial and service-area projects", areas: ["Battambang city", "Ek Phnom", "Bavel"] },
  "kampong-cham": { name: "Kampong Cham", projectType: "Industrial and commercial distribution", projectFocus: "Industrial, commercial and service-area projects", areas: ["Kampong Cham market", "Batheay", "Kang Meas"] },
  "kampong-chhnang": { name: "Kampong Chhnang", projectType: "Rural utility distribution", projectFocus: "Rural utility and service-area projects", areas: ["Kampong Chhnang city", "Rolea Ba'ier", "Chol Kiri"] },
  "kampong-speu": { name: "Kampong Speu", projectType: "Industrial development distribution", projectFocus: "Industrial, logistics and service-area projects", areas: ["Chbar Mon", "Samraong Tong", "Oudong"] },
  "kampong-thom": { name: "Kampong Thom", projectType: "Rural infrastructure distribution", projectFocus: "Rural infrastructure and service-area projects", areas: ["Steung Sen", "Baray", "Santuk"] },
  kampot: { name: "Kampot", projectType: "Coastal and tourism distribution", projectFocus: "Tourism, coastal and service-area projects", areas: ["Kampot city", "Bokor service area", "Chhuk"] },
  kandal: { name: "Kandal", projectType: "Industrial and logistics distribution", projectFocus: "Industrial, logistics and service-area projects", areas: ["Ta Khmau", "Kien Svay", "Ang Snuol"] },
  kep: { name: "Kep", projectType: "Coastal infrastructure distribution", projectFocus: "Coastal infrastructure and service-area projects", areas: ["Kep city", "Damnak Chang'aeur", "Prey Thum"] },
  "koh-kong": { name: "Koh Kong", projectType: "Coastal and industrial distribution", projectFocus: "Coastal, industrial and service-area projects", areas: ["Khemarak Phoumin", "Sre Ambel", "Botum Sakor"] },
  kratie: { name: "Kratie", projectType: "Rural utility network", projectFocus: "Rural utility and service-area projects", areas: ["Kratie city", "Snuol", "Chhlong"] },
  mondulkiri: { name: "Mondulkiri", projectType: "Renewable and rural energy", projectFocus: "Renewable, rural and service-area projects", areas: ["Sen Monorom", "Kaev Seima", "Pechreada"] },
  "oddar-meanchey": { name: "Oddar Meanchey", projectType: "Rural network expansion", projectFocus: "Rural network expansion and service-area projects", areas: ["Samraong", "Anlong Veng", "Banteay Ampil"] },
  pailin: { name: "Pailin", projectType: "Commercial and rural distribution", projectFocus: "Commercial, rural and service-area projects", areas: ["Pailin city", "Sala Krao", "Pailin service area"] },
  "preah-vihear": { name: "Preah Vihear", projectType: "Rural infrastructure distribution", projectFocus: "Rural infrastructure and service-area projects", areas: ["Tbaeng Meanchey", "Choam Ksan", "Kuleaen"] },
  "prey-veng": { name: "Prey Veng", projectType: "Agricultural and rural distribution", projectFocus: "Agricultural, rural and service-area projects", areas: ["Prey Veng city", "Peam Ro", "Ba Phnom"] },
  pursat: { name: "Pursat", projectType: "Agricultural and commercial distribution", projectFocus: "Agricultural, commercial and service-area projects", areas: ["Pursat city", "Krakor", "Bakan"] },
  ratanakiri: { name: "Ratanakiri", projectType: "Rural and renewable energy", projectFocus: "Rural, renewable and service-area projects", areas: ["Banlung", "Ou Ya Dav", "Lumphat"] },
  "siem-reap": { name: "Siem Reap", projectType: "Tourism and commercial distribution", projectFocus: "Tourism, commercial and service-area projects", areas: ["Siem Reap city", "Puok", "Banteay Srei"] },
  "preah-sihanouk": { name: "Preah Sihanouk", projectType: "Coastal and industrial distribution", projectFocus: "Coastal, industrial and service-area projects", areas: ["Sihanoukville", "Prey Nob", "Stung Hav"] },
  "stung-treng": { name: "Stung Treng", projectType: "Rural utility network", projectFocus: "Rural utility and service-area projects", areas: ["Stung Treng city", "Siem Pang", "Thala Barivat"] },
  "svay-rieng": { name: "Svay Rieng", projectType: "Border and industrial distribution", projectFocus: "Border-trade, industrial and service-area projects", areas: ["Svay Rieng city", "Bavet border", "Romeas Hek"] },
  takeo: { name: "Takeo", projectType: "Agricultural and rural distribution", projectFocus: "Agricultural, rural and service-area projects", areas: ["Doun Kaev", "Bati", "Tram Kak"] },
  "tbong-khmum": { name: "Tbong Khmum", projectType: "Agricultural and industrial distribution", projectFocus: "Agricultural, industrial and service-area projects", areas: ["Suong", "Memot", "Ponhea Krek"] },
};

// Resolve a province name or route slug to the correct province profile.
export const getProvinceProfile = (provinceNameOrSlug) => {
  const value = String(provinceNameOrSlug || "").trim();
  const slug = value.includes(" ") ? toProvinceSlug(value) : value.toLowerCase();
  const fallbackName = value
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ") || "Province";

  return provinceProfiles[slug] || {
    name: fallbackName,
    projectType: "Distribution partner network",
    projectFocus: "Distribution partner and service-area projects",
    areas: ["Main service area"],
  };
};

// Attach the selected province's project type and service area to every card.
export const getProvinceRecords = (provinceNameOrSlug) => {
  const profile = getProvinceProfile(provinceNameOrSlug);

  return partnerRecords.map((record, index) => ({
    ...record,
    province: profile.name,
    provinceSlug: toProvinceSlug(profile.name),
    projectType: profile.projectType,
    projectFocus: profile.projectFocus,
    address: `${profile.areas[index % profile.areas.length]}, service area`,
  }));
};
