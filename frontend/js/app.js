(function () {
  const FILTER_FIELDS = [
    { key: "end_year", label: "End Year" },
    { key: "topic", label: "Topic" },
    { key: "sector", label: "Sector" },
    { key: "region", label: "Region" },
    { key: "pestle", label: "PEST(LE)" },
    { key: "source", label: "Source" },
    { key: "country", label: "Country" },
  ];

  const state = {
    filters: {}, // e.g. { sector: ['Energy'], end_year: ['2017'] }
  };

  const els = {};

  function cacheEls() {
    els.filtersContainer = document.getElementById("filters");
    els.resetBtn = document.getElementById("reset-filters");
    els.resultSummary = document.getElementById("result-summary");
    els.statCount = document.getElementById("stat-count");
    els.statIntensity = document.getElementById("stat-intensity");
    els.statLikelihood = document.getElementById("stat-likelihood");
    els.statRelevance = document.getElementById("stat-relevance");
    els.previewBody = document.getElementById("preview-body");
  }

  function renderFilterGroups(filterOptions) {
    els.filtersContainer.innerHTML = "";
    FILTER_FIELDS.forEach(({ key, label }) => {
      const values = filterOptions[key] || [];

      const group = document.createElement("div");
      group.className = "filter-group";

      const heading = document.createElement("label");
      heading.textContent = `${label} (${values.length})`;
      heading.setAttribute("for", `filter-${key}`);
      group.appendChild(heading);

      const select = document.createElement("select");
      select.id = `filter-${key}`;
      select.multiple = true;
      select.size = Math.min(6, Math.max(3, values.length || 1));

      values.forEach((val) => {
        const opt = document.createElement("option");
        opt.value = String(val);
        opt.textContent = String(val);
        select.appendChild(opt);
      });

      select.addEventListener("change", () => {
        const selected = Array.from(select.selectedOptions).map((o) => o.value);
        if (selected.length) state.filters[key] = selected;
        else delete state.filters[key];
        refresh();
      });

      group.appendChild(select);
      els.filtersContainer.appendChild(group);
    });
  }

  function resetFilters() {
    state.filters = {};
    els.filtersContainer.querySelectorAll("select").forEach((select) => {
      Array.from(select.options).forEach((opt) => {
        opt.selected = false;
      });
    });
    refresh();
  }

  function formatNumber(n) {
    if (n === null || n === undefined || Number.isNaN(n)) return "\u2014";
    return String(Math.round(n * 10) / 10);
  }

  function td(text) {
    const cell = document.createElement("td");
    cell.textContent = text === null || text === undefined || text === "" ? "\u2014" : text;
    return cell;
  }

  function renderPreviewTable(rows) {
    els.previewBody.innerHTML = "";
    if (!rows || !rows.length) {
      const tr = document.createElement("tr");
      const cell = document.createElement("td");
      cell.colSpan = 8;
      cell.className = "muted";
      cell.textContent = "No records match these filters.";
      tr.appendChild(cell);
      els.previewBody.appendChild(tr);
      return;
    }
    rows.forEach((row) => {
      const tr = document.createElement("tr");
      [row.title, row.sector, row.region, row.country, row.end_year, row.intensity, row.likelihood, row.relevance].forEach(
        (val) => tr.appendChild(td(val))
      );
      els.previewBody.appendChild(tr);
    });
  }

  async function refresh() {
    els.resultSummary.textContent = "Loading\u2026";
    try {
      // Fetch the full filtered set (up to the API's cap) once: the preview table
      // uses the first 15 rows, and the charts aggregate across all of them.
      const [dataRes, statsRes] = await Promise.all([
        DashboardAPI.fetchData(Object.assign({}, state.filters, { limit: 2000 })),
        DashboardAPI.fetchStats(state.filters),
      ]);

      els.resultSummary.textContent = `${dataRes.total} matching signal${dataRes.total === 1 ? "" : "s"}`;
      els.statCount.textContent = statsRes.count != null ? statsRes.count : 0;
      els.statIntensity.textContent = formatNumber(statsRes.avgIntensity);
      els.statLikelihood.textContent = formatNumber(statsRes.avgLikelihood);
      els.statRelevance.textContent = formatNumber(statsRes.avgRelevance);

      renderPreviewTable(dataRes.data.slice(0, 15));

      try {
        if (typeof DashboardCharts !== "undefined") {
          DashboardCharts.renderAll(dataRes.data);
        }
      } catch (chartErr) {
        // A charting problem shouldn't be reported as an API connectivity problem.
        // eslint-disable-next-line no-console
        console.error("Chart rendering failed:", chartErr);
      }
    } catch (err) {
      els.resultSummary.textContent = "Could not reach the API \u2014 is the backend running on port 5000?";
      // eslint-disable-next-line no-console
      console.error(err);
    }
  }

  async function init() {
    cacheEls();
    els.resetBtn.addEventListener("click", resetFilters);
    try {
      const filterOptions = await DashboardAPI.fetchFilters();
      renderFilterGroups(filterOptions);
    } catch (err) {
      els.filtersContainer.innerHTML = '<p class="muted">Could not load filters \u2014 is the backend running?</p>';
      // eslint-disable-next-line no-console
      console.error(err);
    }
    refresh();
  }

  if (typeof module !== "undefined" && module.exports) {
    // Export for testing in Node (jsdom-driven test harness)
    module.exports = { init, renderFilterGroups, renderPreviewTable, resetFilters, formatNumber, state };
  }

  if (typeof document !== "undefined") {
    document.addEventListener("DOMContentLoaded", init);
  }
})();
