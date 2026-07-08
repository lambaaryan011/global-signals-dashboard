(function (global) {
  const API_BASE = "http://localhost:5000";

  // Pure function: { sector: ['Energy','Environment'], end_year: '2017' } -> "sector=Energy%2CEnvironment&end_year=2017"
  function buildQueryString(filters) {
    const params = new URLSearchParams();
    Object.entries(filters || {}).forEach(([key, value]) => {
      if (Array.isArray(value)) {
        if (value.length) params.set(key, value.join(","));
      } else if (value !== undefined && value !== null && value !== "") {
        params.set(key, value);
      }
    });
    return params.toString();
  }

  async function fetchFilters() {
    const res = await fetch(`${API_BASE}/api/filters`);
    if (!res.ok) throw new Error(`Failed to load filters (${res.status})`);
    return res.json();
  }

  async function fetchData(filters) {
    const qs = buildQueryString(filters);
    const res = await fetch(`${API_BASE}/api/data${qs ? "?" + qs : ""}`);
    if (!res.ok) throw new Error(`Failed to load data (${res.status})`);
    return res.json();
  }

  async function fetchStats(filters) {
    const qs = buildQueryString(filters);
    const res = await fetch(`${API_BASE}/api/stats${qs ? "?" + qs : ""}`);
    if (!res.ok) throw new Error(`Failed to load stats (${res.status})`);
    return res.json();
  }

  // Optional: the backend can also aggregate server-side via MongoDB's pipeline
  // (GET /api/aggregate?groupBy=region). Not used by the current charts (which
  // aggregate client-side via chartData.js), but available if you want to move
  // aggregation to the server as the dataset grows.
  async function fetchAggregate(groupBy, filters, extra) {
    const qs = buildQueryString(Object.assign({}, filters, extra, { groupBy }));
    const res = await fetch(`${API_BASE}/api/aggregate?${qs}`);
    if (!res.ok) throw new Error(`Failed to load aggregate (${res.status})`);
    return res.json();
  }

  const api = { API_BASE, buildQueryString, fetchFilters, fetchData, fetchStats, fetchAggregate };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    global.DashboardAPI = api;
  }
})(typeof window !== "undefined" ? window : globalThis);
