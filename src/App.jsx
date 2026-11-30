// src/App.jsx
import { useEffect, useState, useMemo } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { ToastProvider } from "./context/ToastContext";
import InternalRecommendationsTable from "./components/InternalRecommendationsTable";
import SearchBar from "./components/SearchBar";
import CategoryFilter from "./components/CategoryFilter";
import BrandFilter from "./components/BrandFilter";
import PPUpdateView from "./components/PPUpdateView";
import BulkPPUpdateView from "./components/BulkPPUpdateView";
import {
  fetchInternalRecommendations,
  checkAuth,
  logout,
} from "./services/api";
import SettingsView from "./components/SettingsView";
import UserManagementView from "./components/UserManagementView";
import ScrapeStatsView from "./components/ScrapeStatsView";
import { PushLockProvider } from "./context/PushLockContext";
import Header, { VIEW } from "./components/Header";
import InsightsView from "./components/insights/InsightsView";
import AuditView from "./components/audit/AuditView";
//import RunScraperButton from "./components/RunScraperButton";

export default function App() {
  return (
    <ToastProvider>
      <PushLockProvider>
        <AppInner />
      </PushLockProvider>
    </ToastProvider>
  );
}

function AppInner() {
  const [user, setUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [lastRefreshed, setLastRefreshed] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedBrand, setSelectedBrand] = useState("");
  const [ppFilter, setPpFilter] = useState("all");     // all | available | unavailable
  const [compFilter, setCompFilter] = useState("all"); // all | matched | unmatched

  // ── view is derived from the URL, not separate state ──
  const navigate = useNavigate();
  const location = useLocation();
  const view = location.pathname;

  // ── The one recommendations table (formerly "Basic Recommendations") ──
  // The old Intelligence (competitor-based) table has been merged into this
  // one: every row carries its competitor info (when the SKU is matched), and
  // the "Has competitor" filter shows what the Intelligence table used to.
  const [internalData, setInternalData] = useState([]);
  const [internalLoading, setInternalLoading] = useState(true);
  const [internalError, setInternalError] = useState(null);

  const API_BASE = import.meta.env.VITE_API_BASE_URL;

  // ── Auth ──────────────────────────────────────────────────
  useEffect(() => {
    checkAuth().then((res) => {
      if (res.authenticated) setUser(res.user);
      setAuthChecked(true);
    });
  }, []);

  // Keyed on the user's email, not the user object: in dev, React StrictMode
  // runs the auth check twice, which creates two different user objects for the
  // same person and used to trigger the (heavy) table load twice.
  const userKey = user ? (user.email ?? "signed-in") : null;
  useEffect(() => {
    if (userKey) loadInternalData();
  }, [userKey]);

  async function loadInternalData() {
    setInternalLoading(true);
    setInternalError(null);
    try {
      const rows = await fetchInternalRecommendations();
      setInternalData(rows);
      setLastRefreshed(new Date());
    } catch (err) {
      setInternalError(
        "Failed to fetch recommendations. Make sure the API server is running.",
      );
    } finally {
      setInternalLoading(false);
    }
  }

  async function handleLogout() {
    await logout();
    setUser(null);
    setInternalData([]);
  }

  function clearFilters() {
    setSearchQuery("");
    setSelectedCategory("");
    setSelectedBrand("");
    setPpFilter("all");
    setCompFilter("all");
  }

  // Alert bell / Insights "Take Action": land on the table with only that SKU
  // showing. Other filters are cleared too, so a leftover filter can't hide it.
  function handleAlertTakeAction(alert) {
    navigate(VIEW.HOME);
    setSelectedCategory("");
    setSelectedBrand("");
    setPpFilter("all");
    setCompFilter("all");
    setSearchQuery(alert.SKU_ID);
  }

  // Category and Brand narrow each other: the Category list only shows
  // categories that have the selected brand, and the Brand list only shows
  // brands that exist in the selected category.
  const categories = useMemo(() => {
    const rows = selectedBrand ? internalData.filter((r) => r.Brand === selectedBrand) : internalData;
    const cats = [...new Set(rows.map((r) => r.Category).filter(Boolean))];
    return cats.sort((a, b) => a.localeCompare(b));
  }, [internalData, selectedBrand]);

  const brands = useMemo(() => {
    const rows = selectedCategory ? internalData.filter((r) => r.Category === selectedCategory) : internalData;
    const list = [...new Set(rows.map((r) => r.Brand).filter(Boolean))];
    return list.sort((a, b) => a.localeCompare(b));
  }, [internalData, selectedCategory]);

  // Drop a selection that no longer exists in the data instead of showing an empty table.
  useEffect(() => {
    if (selectedBrand && !brands.includes(selectedBrand)) setSelectedBrand("");
    if (selectedCategory && !categories.includes(selectedCategory)) setSelectedCategory("");
  }, [brands, categories, selectedBrand, selectedCategory]);

  const filteredData = useMemo(() => {
    let result = internalData;
    if (selectedCategory)
      result = result.filter((r) => r.Category === selectedCategory);
    if (selectedBrand)
      result = result.filter((r) => r.Brand === selectedBrand);
    if (ppFilter !== "all") {
      result = result.filter((r) =>
        ppFilter === "available" ? r.PP != null : r.PP == null
      );
    }
    if (compFilter !== "all") {
      result = result.filter((r) =>
        compFilter === "matched" ? r.HasCompetitor : !r.HasCompetitor
      );
    }
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter((r) => (r.SKU_ID || "").toLowerCase().includes(q));
    }
    return result;
  }, [internalData, searchQuery, selectedCategory, selectedBrand, ppFilter, compFilter]);

  const totalInternalProducts = internalData.length;
  const internalNoPPCount = internalData.filter((r) => r.PP == null).length;
  const internalPPSetCount = totalInternalProducts - internalNoPPCount;

  // A PP was just set / edited in one row — swap in that row's freshly
  // recalculated data (PP + recommended SP). Every other row stays untouched.
  function handleInternalRowUpdated(updatedRow) {
    setInternalData((prev) =>
      prev.map((r) => (r.SKU_ID === updatedRow.SKU_ID ? updatedRow : r))
    );
  }

  // The table goes back to page 1 only when the filters change — not when a
  // single row is updated (editing a PP on page 3 must keep you on page 3).
  const pageResetKey = [searchQuery, selectedCategory, selectedBrand, ppFilter, compFilter].join("|");

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-[#0f1117] flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#0f1117] font-sans">
        <div className="min-h-screen bg-[#0f1117] flex items-center justify-center">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl p-10 flex flex-col items-center gap-6 w-full max-w-sm">
            <div className="w-12 h-12 rounded-xl bg-violet-600 flex items-center justify-center">
              <svg
                className="w-6 h-6 text-white"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                />
              </svg>
            </div>
            <div className="text-center">
              <h1 className="text-xl font-bold text-white">
                TPS Price Intelligence
              </h1>
              <p className="text-sm text-slate-400 mt-1">
                Sign in with your TPS account to continue
              </p>
            </div>

            <a
              href={`${API_BASE}/auth/login`}
              className="w-full flex items-center justify-center gap-3 px-4 py-2.5
                bg-white hover:bg-slate-100 text-slate-800 font-medium text-sm
                rounded-lg transition-colors"
            >
              <svg width="20" height="20" viewBox="0 0 21 21" fill="none">
                <rect x="1" y="1" width="9" height="9" fill="#f25022" />
                <rect x="11" y="1" width="9" height="9" fill="#7fba00" />
                <rect x="1" y="11" width="9" height="9" fill="#00a4ef" />
                <rect x="11" y="11" width="9" height="9" fill="#ffb900" />
              </svg>
              Sign in with Microsoft
            </a>
          </div>
        </div>
      </div>
    );
  }

  // ── Main app: Header renders on EVERY view, unconditionally ──
  return (
    <div className="min-h-screen bg-[#0f1117] font-sans">
      <Header
        view={view}
        navigate={navigate}
        user={user}
        onLogout={handleLogout}
        onRefresh={loadInternalData}
        currentLoading={internalLoading}
        lastRefreshed={lastRefreshed}
        onAlertTakeAction={handleAlertTakeAction}
      />

      {/* ── Tool views ── */}
      {view === VIEW.PP_UPDATE && (
        <PPUpdateView
          onClose={() => {
            navigate(VIEW.HOME);
            loadInternalData();
          }}
        />
      )}

      {view === VIEW.BULK_PP && (
        <BulkPPUpdateView
          onClose={() => {
            navigate(VIEW.HOME);
            loadInternalData();
          }}
          user={user}
        />
      )}

      {view === VIEW.USER_MGMT && (
        <UserManagementView onClose={() => navigate(VIEW.HOME)} user={user} />
      )}

      {view === VIEW.SETTINGS && (
        <SettingsView onClose={() => navigate(VIEW.HOME)} user={user} />
      )}

      {view === VIEW.INSIGHTS && (
        <InsightsView onTakeAction={handleAlertTakeAction} />
      )}

      {view === VIEW.SCRAPE_STATS && (
        <ScrapeStatsView onClose={() => navigate(VIEW.HOME)} user={user} />
      )}

      {view === VIEW.AUDIT && (
        <AuditView onClose={() => navigate(VIEW.HOME)} user={user} />
      )}

      {/* ── Dashboard (Home) ── */}
      {view === VIEW.HOME && (
        <main className="max-w-[1600px] mx-auto px-3 sm:px-6 py-5 sm:py-8">
          {/* Stats cards */}
          {!internalLoading && !internalError && (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-8">
              <StatCard
                label="Total Products"
                value={totalInternalProducts}
                sub="Active & in stock"
                color="violet"
              />
              <StatCard
                label="PP Set"
                value={internalPPSetCount}
                sub="Recommended SP available"
                color="emerald"
              />
              <StatCard
                label="No PP Set"
                value={internalNoPPCount}
                sub="Set PP to get a recommendation"
                color="sky"
              />
            </div>
          )}

          {internalLoading && (
            <div className="flex flex-col items-center justify-center py-24 gap-4">
              <div className="w-8 h-8 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
              <p className="text-slate-400 text-sm">Calculating recommended prices...</p>
            </div>
          )}

          {internalError && (
            <div className="p-4 rounded-xl bg-red-900/30 border border-red-700/50 text-red-400 text-sm">
              {internalError}
            </div>
          )}

          {!internalLoading && !internalError && internalData.length === 0 && (
            <div className="text-center py-24 text-slate-500">
              No active, in-stock products found.
            </div>
          )}

          {!internalLoading && !internalError && internalData.length > 0 && (
            <>
              <div className="flex items-center justify-between gap-3 mb-3 flex-wrap">
                <div className="flex items-center gap-3 flex-wrap w-full sm:w-auto">
                  <SearchBar onSearch={setSearchQuery} value={searchQuery} />
                  <CategoryFilter
                    categories={categories}
                    value={selectedCategory}
                    onChange={setSelectedCategory}
                  />
                  <BrandFilter
                    brands={brands}
                    value={selectedBrand}
                    onChange={setSelectedBrand}
                  />

                  <div className="flex items-center gap-1.5">
                    <select
                      value={ppFilter}
                      onChange={(e) => setPpFilter(e.target.value)}
                      className="pl-2 pr-6 py-1.5 text-xs text-slate-200 bg-slate-800 border border-slate-700
                        rounded-lg outline-none cursor-pointer focus:border-violet-500 focus:ring-1
                        focus:ring-violet-500/40 transition-colors"
                    >
                      <option value="all">All</option>
                      <option value="available">PP Available</option>
                      <option value="unavailable">PP Not Available</option>
                    </select>
                    <select
                      value={compFilter}
                      onChange={(e) => setCompFilter(e.target.value)}
                      className="pl-2 pr-6 py-1.5 text-xs text-slate-200 bg-slate-800 border border-slate-700
                        rounded-lg outline-none cursor-pointer focus:border-violet-500 focus:ring-1
                        focus:ring-violet-500/40 transition-colors"
                    >
                      <option value="all">All competitors</option>
                      <option value="matched">Has competitor</option>
                      <option value="unmatched">No competitor</option>
                    </select>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {(searchQuery || selectedCategory || selectedBrand || ppFilter !== "all" || compFilter !== "all") && (
                    <button
                      onClick={clearFilters}
                      className="text-xs text-slate-500 hover:text-slate-300 underline underline-offset-2 transition-colors"
                    >
                      Clear filters
                    </button>
                  )}
                  <span className="text-xs text-slate-500">
                    {filteredData.length === internalData.length
                      ? `${internalData.length} products`
                      : `${filteredData.length} of ${internalData.length} products`}
                  </span>
                </div>
              </div>

              {filteredData.length === 0 ? (
                <div className="text-center py-20 text-slate-500">
                  <p className="text-sm">No products match your search.</p>
                  <button
                    onClick={clearFilters}
                    className="mt-2 text-xs text-violet-400 hover:text-violet-300 transition-colors"
                  >
                    Clear filters
                  </button>
                </div>
              ) : (
                <InternalRecommendationsTable
                  data={filteredData}
                  onRowUpdated={handleInternalRowUpdated}
                  pageResetKey={pageResetKey}
                />
              )}
            </>
          )}
        </main>
      )}
    </div>
  );
}

function StatCard({ label, value, sub, color }) {
  const colors = {
    violet: "text-violet-400 bg-violet-900/30 border-violet-700/40",
    emerald: "text-emerald-400 bg-emerald-900/30 border-emerald-700/40",
    sky: "text-sky-400 bg-sky-900/30 border-sky-700/40",
    amber: "text-amber-400 bg-amber-900/30 border-amber-700/40",
  };
  return (
    <div className={`rounded-xl border p-4 ${colors[color]}`}>
      <p className="text-xs text-slate-500 mb-1">{label}</p>
      <p className={`text-2xl font-bold ${colors[color].split(" ")[0]}`}>
        {value}
      </p>
      {sub && <p className="text-xs text-slate-500 mt-0.5">{sub}</p>}
    </div>
  );
}