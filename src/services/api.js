// src/services/api.js
import axios from 'axios';

const BASE = import.meta.env.VITE_API_BASE_URL;

const BASE_URL = `${BASE}/api`;
const AUTH_URL = `${BASE}/auth`;

export async function fetchRecommendations() {
  const response = await axios.get(`${BASE_URL}/recommendations`,
    { withCredentials: true });
  return response.data.data;
}

export async function refreshProduct(competitorUrl, skuId) {
  const response = await axios.post(`${BASE_URL}/refresh-product`,
    { competitorUrl, skuId },
    { withCredentials: true }
  );
  return response.data;
}

export async function checkAuth() {
  try {
    const res = await axios.get(`${AUTH_URL}/me`,
      { withCredentials: true });
    return res.data;
  } catch {
    return { authenticated: false };
  }
}

// Session flag for the one-time "business variables" info toast.
// Cleared on logout so it shows again after the next sign-in.
export const BV_INFO_TOAST_KEY = 'aspire.businessVariables.infoSeen';
export const CM_INFO_TOAST_KEY = 'aspire.categoryMapping.infoSeen';

export async function logout() {
  try {
    sessionStorage.removeItem(BV_INFO_TOAST_KEY);
    sessionStorage.removeItem(CM_INFO_TOAST_KEY);
  } catch { /* storage unavailable */ }
  await axios.post(`${AUTH_URL}/logout`, {},
    { withCredentials: true });
}

// all=true (Basic table): every matched store incl. out-of-stock, no 4-row cap
export async function fetchCompetitorDetails(skuId, { all = false } = {}) {
  const response = await axios.get(`${BASE_URL}/competitor-details/${encodeURIComponent(skuId)}`,
    { withCredentials: true, params: all ? { all: 1 } : undefined }
  );
  return response.data.data;
}

// Basic table row Refresh: re-scrapes every stored competitor URL for the SKU
// and returns { row, results, message } with the freshly recalculated row.
export async function refreshSkuCompetitors(skuId) {
  const response = await axios.post(`${BASE_URL}/refresh-sku-competitors`,
    { skuId },
    { withCredentials: true }
  );
  return response.data;
}

export async function fetchPPProducts() {
  const response = await axios.get(`${BASE_URL}/pp-products`,
    { withCredentials: true }
  );
  return response.data.data;
}

export async function updatePP(skuId, newPP) {
  const response = await axios.patch(`${BASE_URL}/update-pp`,
    { skuId, newPP },
    { withCredentials: true }
  );
  return response.data.data;
}

// ── Download blank CSV template ───────────────────────────────
export async function downloadPPTemplate() {
  const response = await axios.get(`${BASE_URL}/pp-template-csv`, {
    withCredentials: true,
    responseType: 'blob',
  });
  const url      = window.URL.createObjectURL(new Blob([response.data]));
  const link     = document.createElement('a');
  link.href      = url;
  link.setAttribute('download', 'pp_update_template.csv');
  document.body.appendChild(link);
  link.click();
  link.parentNode.removeChild(link);
  window.URL.revokeObjectURL(url);
}

// ── Validate SKUs ─────────────────────────────────────────────
export async function validateBulkPP(skus) {
  const response = await axios.post(`${BASE_URL}/validate-skus`,
    { skus },
    { withCredentials: true }
  );
  return response.data;
}

// ── Bulk PP update ────────────────────────────────────────────
export async function bulkUpdatePP(rows, unidentified = [], fileName = '') {
  const response = await axios.post(`${BASE_URL}/bulk-update-pp`,
    { rows, unidentified, fileName },
    { withCredentials: true }
  );
  return response.data.data;
}

// ── Live per-location stock snapshot ──────────────────────────
// Returns { source: 'shopify-live' | 'view-fallback', locations: string[],
//           stock: { [skuLowercase]: { [locationName]: qty } } }
export async function fetchStockSnapshot(skus) {
  const response = await axios.post(`${BASE_URL}/stock-snapshot`,
    { skus },
    { withCredentials: true }
  );
  return response.data.data;
}

// ── Bulk stock update (pushes to Shopify + audit log) ─────────
// rows: [{ skuId, stock: { "<Location>": "<cell text>" } }]  (blank = 0)
export async function bulkUpdateStock(rows, fileName = '', ppSessionId = null) {
  const response = await axios.post(`${BASE_URL}/bulk-update-stock`,
    { rows, fileName, ppSessionId },
    { withCredentials: true }
  );
  return response.data.data;
}

// ── Bulk upload history ───────────────────────────────────────
export async function fetchBulkUploadHistory() {
  const response = await axios.get(`${BASE_URL}/bulk-upload-history`,
    { withCredentials: true }
  );
  return response.data.data;
}

// ── Unidentified SKUs for a session ──────────────────────────
export async function fetchSessionUnidentified(sessionId) {
  const response = await axios.get(
    `${BASE_URL}/bulk-upload-session/${sessionId}/unidentified`,
    { withCredentials: true }
  );
  return response.data.data;
}

// ── Export unidentified SKUs as CSV ──────────────────────────
export async function exportSessionUnidentified(sessionId) {
  const response = await axios.get(
    `${BASE_URL}/bulk-upload-session/${sessionId}/export`,
    { withCredentials: true, responseType: 'blob' }
  );
  const url  = window.URL.createObjectURL(new Blob([response.data]));
  const link = document.createElement('a');
  link.href  = url;
  link.setAttribute('download', `unidentified_skus_${sessionId.slice(0, 8)}.csv`);
  document.body.appendChild(link);
  link.click();
  link.parentNode.removeChild(link);
  window.URL.revokeObjectURL(url);
}

// ── Category settings ─────────────────────────────────────────
export async function fetchCategorySettings() {
  const response = await axios.get(`${BASE_URL}/category-settings`,
    { withCredentials: true }
  );
  return response.data.data;
}

export async function updateCategorySettings(categoryName, payload) {
  const response = await axios.put(
    `${BASE_URL}/category-settings/${encodeURIComponent(categoryName)}`,
    payload,
    { withCredentials: true }
  );
  return response.data.data;
}

// ── Business variables (category + brand) ─────────────────────
export async function fetchBusinessVariables() {
  const response = await axios.get(`${BASE_URL}/business-variables`,
    { withCredentials: true }
  );
  return response.data.data;
}

// payload: { categoryName, brandName: '' | 'Dell', changes: [{ varKey, value, version }] }
export async function saveBusinessVariables(payload) {
  const response = await axios.put(
    `${BASE_URL}/business-variables`,
    payload,
    { withCredentials: true }
  );
  return response.data.data;
}

// ── User management (admin only) ──────────────────────────────
export async function fetchUsers() {
  const response = await axios.get(`${BASE_URL}/users`, { withCredentials: true });
  return response.data.data;
}

export async function addUser(email, role) {
  const response = await axios.post(
    `${BASE_URL}/users`,
    { email, role },
    { withCredentials: true }
  );
  return response.data.data;
}

export async function removeUser(email) {
  await axios.delete(
    `${BASE_URL}/users/${encodeURIComponent(email)}`,
    { withCredentials: true }
  );
}

// ── Recommendation engine ─────────────────────────────────────
export async function runRecommendationEngine() {
  const response = await axios.post(
    `${BASE_URL}/run-recommendation-engine`, {},
    { withCredentials: true }
  );
  return response.data;
}

export async function getRecommendationJobStatus(jobId) {
  const response = await axios.get(
    `${BASE_URL}/recommendation-job/${jobId}`,
    { withCredentials: true }
  );
  return response.data.data;
}

// ── Scraper ───────────────────────────────────────────────────

export async function getScraperCategories() {
  const response = await axios.get(
    `${BASE_URL}/scraper-categories`,
    { withCredentials: true }
  );
  return response.data.data;
}

export async function runScraper(categoryNames) {
  const response = await axios.post(
    `${BASE_URL}/run-scraper`,
    { categoryNames },
    { withCredentials: true }
  );
  return response.data;
}

export async function getScraperJobStatus(jobId) {
  const response = await axios.get(
    `${BASE_URL}/scraper-job/${jobId}`,
    { withCredentials: true }
  );
  return response.data.data; // { status, cancelRequested, logs, error, ... }
}

export async function cancelScraperJob(jobId) {
  const response = await axios.post(
    `${BASE_URL}/scraper-job/${jobId}/cancel`, {},
    { withCredentials: true }
  );
  return response.data;
}

export async function getScraperJobLogs(jobId, from = 0) {
  const response = await axios.get(
    `${BASE_URL}/scraper-job/${jobId}/logs?from=${from}`,
    { withCredentials: true }
  );
  return response.data.data; // { lines, total, status }
}



// ── Category Mappings ─────────────────────────────────────────

export async function fetchStoreCategories() {
  const response = await axios.get(`${BASE_URL}/store-categories`, {
    withCredentials: true,
  });
  return response.data.data;
}

export async function fetchInternalCategories() {
  const response = await axios.get(`${BASE_URL}/internal-categories`, {
    withCredentials: true,
  });
  return response.data.data;
}

export async function fetchCategoryMappings() {
  const response = await axios.get(`${BASE_URL}/category-mappings`, {
    withCredentials: true,
  });
  return response.data.data;
}


export async function saveCategoryMapping(internalCategory, storeName, storeSlug) {
  const response = await axios.post(
    `${BASE_URL}/category-mappings`,
    { internalCategory, storeName, storeSlug },
    { withCredentials: true }
  );
  return response.data.data;
}


export async function deleteCategoryMapping(id) {
  await axios.delete(
    `${BASE_URL}/category-mappings/${id}`,
    { withCredentials: true }
  );
}


// ── Internal-only recommendations (no competitor matching) ────
export async function fetchInternalRecommendations() {
  const response = await axios.get(`${BASE_URL}/internal-recommendations`,
    { withCredentials: true }
  );
  return response.data.data;
}

// Recalculate ONE Basic Recommendations row (used right after its PP is edited)
export async function fetchInternalRecommendationRow(skuId) {
  const response = await axios.get(
    `${BASE_URL}/internal-recommendations/${encodeURIComponent(skuId)}`,
    { withCredentials: true }
  );
  return response.data.data;
}


export async function fetchScrapeRuns(limit = 25) {
  const response = await axios.get(`${BASE_URL}/scrape-stats/runs`,
    { params: { limit }, withCredentials: true }
  );
  return response.data.data;
}

export async function fetchScrapeRunDetail(runId = 'latest') {
  const response = await axios.get(`${BASE_URL}/scrape-stats/${encodeURIComponent(runId)}`,
    { withCredentials: true }
  );
  return response.data.data;
}


// Returns a Blob — fetched via axios (not a plain <a href>) so the same
// auth/cookie handling used everywhere else in this app applies here too.
export async function downloadScrapeRunSkuMatchesCsv(runId = 'latest') {
  const response = await axios.get(
    `${BASE_URL}/scrape-stats/${encodeURIComponent(runId)}/sku-matches.csv`,
    { withCredentials: true, responseType: 'blob' }
  );
  return response.data;
}




export async function pushToShopify(skuId, sp, isManual = false, confirmVariance = false) {
  const response = await axios.post(`${BASE_URL}/push-to-shopify`,
    { skuId, sp, isManual, confirmVariance },
    { withCredentials: true }
  );
  return response.data;
}



export async function fetchAppSetting(key) {
  const response = await axios.get(`${BASE_URL}/app-settings/${key}`, { withCredentials: true });
  return response.data.data;
}

// ── Automated scraping switches ───────────────────────────────
// Global: { enabled, updatedAt, updatedBy, running: { kind, until } | null }
export async function getAutoScrape() {
  const response = await axios.get(`${BASE_URL}/scraper/auto-scrape`, { withCredentials: true });
  return response.data.data;
}

export async function setAutoScrape(enabled) {
  const response = await axios.put(`${BASE_URL}/scraper/auto-scrape`, { enabled }, { withCredentials: true });
  return response.data.data;
}

// Per category: changes only IsScrapEnabled.
export async function setCategoryScrapeEnabled(categoryName, enabled) {
  const response = await axios.patch(
    `${BASE_URL}/category-settings/${encodeURIComponent(categoryName)}/scrape-enabled`,
    { enabled },
    { withCredentials: true }
  );
  return response.data.data;
}

// Background job run history (syncs, scheduler, watchdog).
export async function getSystemHealth() {
  const response = await axios.get(`${BASE_URL}/system-health`, { withCredentials: true });
  return response.data.data;
}

export async function updateAppSetting(key, value) {
  const response = await axios.put(
    `${BASE_URL}/app-settings/${key}`,
    { value },
    { withCredentials: true }
  );
  return response.data.data;
}





export async function fetchScrapeRunSkuMatches(runId = 'latest') {
  const response = await axios.get(
    `${BASE_URL}/scrape-stats/${encodeURIComponent(runId)}/sku-matches`,
    { withCredentials: true }
  );
  return response.data.data; // { runId, rows }
}


export async function getActiveScraperJobs() {
  const response = await axios.get(
    `${BASE_URL}/scraper-jobs/active`,
    { withCredentials: true }
  );
  return response.data.data; // array of { jobId, status, startedBy, categoryNames, startedAt, finishedAt, error }
}




// export async function fetchInsights({ category = null, minThreshold = null } = {}) {
//   const params = {};
//   if (category)     params.category     = category;
//   if (minThreshold != null) params.minThreshold = minThreshold;

//   const response = await axios.get(`${BASE_URL}/insights`, { withCredentials: true, params });
//   return response.data; // { success, data, total, defaultThreshold }
// }

export async function dismissInsight(id) {
  const response = await axios.post(`${BASE_URL}/insights/${id}/dismiss`, {}, { withCredentials: true });
  return response.data.data;
}

export async function fetchInsights(opts = {}) {
  const { category = null, brand = null, minThreshold = null, alertType = null, search = null,
          days = null, sortBy = null, page = null, pageSize = null, skipRecompute = null, refresh = null } = opts;
  const params = {};
  if (category) params.category = category;
  if (brand) params.brand = brand;
  if (minThreshold != null) params.minThreshold = minThreshold;
  if (alertType) params.alertType = alertType;
  if (search) params.search = search;
  if (days) params.days = days;
  if (sortBy) params.sortBy = sortBy;
  if (page) params.page = page;
  if (pageSize) params.pageSize = pageSize;
  if (skipRecompute != null) params.skipRecompute = skipRecompute;
  if (refresh) params.refresh = true; // force a recompute from the latest scrape

  const response = await axios.get(`${BASE_URL}/insights`, { withCredentials: true, params });
  return response.data;
}

// One cheap call for the summary cards: { all, price, oos, listing, defaultThreshold }
export async function fetchInsightCounts({ days = null } = {}) {
  const params = {};
  if (days) params.days = days;
  const response = await axios.get(`${BASE_URL}/insights/counts`, { withCredentials: true, params });
  return response.data;
}

// CSV for the Out of stock / Not in catalog tabs. Same filters as the table,
// but the server returns ALL matching rows, not just the current page.
// Fetched via axios (not <a href>) so the usual cookie/auth handling applies.
export async function downloadInsightsExportCsv({ alertType, category = null, brand = null, search = null, days = null }) {
  const params = { alertType };
  if (category) params.category = category;
  if (brand) params.brand = brand;
  if (search) params.search = search;
  if (days) params.days = days;

  const response = await axios.get(`${BASE_URL}/insights/export.csv`, {
    withCredentials: true,
    responseType: 'blob',
    params,
  });
  return response.data; // Blob
}



export async function fetchTakeActionContext(skuId) {
  const response = await axios.get(`${BASE_URL}/insights/take-action/${encodeURIComponent(skuId)}`, { withCredentials: true });
  return response.data.data; // { skuId, title, category, pp, sp, recommendedSP, lowestCompetitorPrice, competitorPriceAsOf }
}



export async function bulkDismissInsights(ids) {
  const response = await axios.post(`${BASE_URL}/insights/dismiss-bulk`, { ids }, { withCredentials: true });
  return response.data.data;
}



export async function fetchSalespersonMapping({ search = '', category = '', brand = '' } = {}) {
  const params = {};
  if (search)   params.search   = search;
  if (category) params.category = category;
  if (brand)    params.brand    = brand;
  const response = await axios.get(`${BASE_URL}/salesperson-mapping`,
    { withCredentials: true, params });
  return response.data.data;
}

export async function fetchSalespersonMappingFilters() {
  const response = await axios.get(`${BASE_URL}/salesperson-mapping/filters`,
    { withCredentials: true });
  return response.data.data;
}