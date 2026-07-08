(function (global) {
  const PALETTE = ["#d98e2b", "#1f6f6b", "#c1554b", "#6b7a99", "#8a8f4f", "#a97cae", "#4b5164", "#b0a08c"];
  const instances = {}; // canvasId -> Chart.js instance, so refresh() updates instead of recreating

  function baseOptions(subtitle, extra) {
    extra = extra || {};
    return Object.assign(
      {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: extra.legendPosition !== "none", position: extra.legendPosition || "top" },
          title: { display: !!subtitle, text: subtitle, font: { size: 13 }, color: "#4b5164", padding: { bottom: 10 } },
        },
      },
      extra.options || {}
    );
  }

  function upsertChart(canvasId, config) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    if (instances[canvasId]) {
      instances[canvasId].data = config.data;
      instances[canvasId].options = config.options;
      instances[canvasId].update();
    } else {
      instances[canvasId] = new Chart(canvas.getContext("2d"), config);
    }
  }

  function renderSectorIntensity(rows) {
    const agg = ChartData.averageBy(rows, "sector", "intensity").slice(0, 10);
    upsertChart("chart-sector-intensity", {
      type: "bar",
      data: {
        labels: agg.map((d) => d.label),
        datasets: [
          {
            label: "Avg Intensity",
            data: agg.map((d) => Math.round(d.avg * 10) / 10),
            backgroundColor: PALETTE[0],
            borderRadius: 4,
          },
        ],
      },
      options: baseOptions("Average intensity by sector (top 10)", { legendPosition: "none" }),
    });
  }

  function renderYearTrend(rows) {
    const yearData = ChartData.averageByYear(rows, ["likelihood", "relevance"]);
    upsertChart("chart-year-trend", {
      type: "line",
      data: {
        labels: yearData.years,
        datasets: [
          {
            label: "Avg Likelihood",
            data: yearData.likelihood,
            borderColor: PALETTE[0],
            backgroundColor: PALETTE[0],
            tension: 0.3,
            spanGaps: true,
          },
          {
            label: "Avg Relevance",
            data: yearData.relevance,
            borderColor: PALETTE[1],
            backgroundColor: PALETTE[1],
            tension: 0.3,
            spanGaps: true,
          },
        ],
      },
      options: baseOptions("Likelihood & relevance by projected end year"),
    });
  }

  function renderTopicsDoughnut(rows) {
    const agg = ChartData.countBy(rows, "topic", { topN: 7 });
    upsertChart("chart-topics", {
      type: "doughnut",
      data: {
        labels: agg.map((d) => d.label),
        datasets: [{ data: agg.map((d) => d.count), backgroundColor: PALETTE, borderColor: "#ffffff", borderWidth: 2 }],
      },
      options: baseOptions("Most-discussed topics", { legendPosition: "right" }),
    });
  }

  function renderPestle(rows) {
    const agg = ChartData.countBy(rows, "pestle");
    upsertChart("chart-pestle", {
      type: "bar",
      data: {
        labels: agg.map((d) => d.label),
        datasets: [{ label: "Signals", data: agg.map((d) => d.count), backgroundColor: PALETTE[1], borderRadius: 4 }],
      },
      options: baseOptions("PESTLE category breakdown", { legendPosition: "none", options: { indexAxis: "y" } }),
    });
  }

  function renderCountries(rows) {
    const agg = ChartData.countBy(rows, "country", { topN: 10 });
    upsertChart("chart-country", {
      type: "bar",
      data: {
        labels: agg.map((d) => d.label),
        datasets: [{ label: "Signals", data: agg.map((d) => d.count), backgroundColor: PALETTE[2], borderRadius: 4 }],
      },
      options: baseOptions("Top 10 countries by signal count", { legendPosition: "none", options: { indexAxis: "y" } }),
    });
  }

  function renderBubble(rows) {
    const points = ChartData.toBubblePoints(rows);
    upsertChart("chart-bubble", {
      type: "bubble",
      data: {
        datasets: [
          {
            label: "Signal (bubble size = relevance)",
            data: points,
            backgroundColor: "rgba(217,142,43,0.45)",
            borderColor: PALETTE[0],
          },
        ],
      },
      options: baseOptions("Intensity vs. likelihood (bubble size = relevance)", {
        legendPosition: "none",
        options: {
          scales: {
            x: { title: { display: true, text: "Intensity" } },
            y: { title: { display: true, text: "Likelihood" } },
          },
        },
      }),
    });
  }

  function renderAll(rows) {
    renderSectorIntensity(rows);
    renderYearTrend(rows);
    renderTopicsDoughnut(rows);
    renderPestle(rows);
    renderCountries(rows);
    renderBubble(rows);
  }

  global.DashboardCharts = { renderAll: renderAll };
})(typeof window !== "undefined" ? window : globalThis);
