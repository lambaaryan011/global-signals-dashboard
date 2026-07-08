(function (global) {
  // Count occurrences of each value in `field`, sorted descending.
  // Optionally collapse everything past topN into an "Other" bucket.
  function countBy(rows, field, opts) {
    opts = opts || {};
    const topN = opts.topN;
    const otherLabel = opts.otherLabel || "Other";

    const counts = new Map();
    rows.forEach((row) => {
      const key = row[field];
      if (key === null || key === undefined || key === "") return;
      counts.set(key, (counts.get(key) || 0) + 1);
    });

    let entries = Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
    if (topN && entries.length > topN) {
      const top = entries.slice(0, topN);
      const restCount = entries.slice(topN).reduce((sum, pair) => sum + pair[1], 0);
      entries = restCount > 0 ? top.concat([[otherLabel, restCount]]) : top;
    }
    return entries.map((pair) => ({ label: pair[0], count: pair[1] }));
  }

  // Average of `valueField` grouped by `groupField`, sorted descending by average.
  function averageBy(rows, groupField, valueField) {
    const sums = new Map();
    const counts = new Map();
    rows.forEach((row) => {
      const key = row[groupField];
      const val = row[valueField];
      if (key === null || key === undefined || key === "") return;
      if (val === null || val === undefined) return;
      sums.set(key, (sums.get(key) || 0) + val);
      counts.set(key, (counts.get(key) || 0) + 1);
    });
    return Array.from(sums.keys())
      .map((key) => ({ label: key, avg: sums.get(key) / counts.get(key), count: counts.get(key) }))
      .sort((a, b) => b.avg - a.avg);
  }

  // Average of one or more numeric fields, grouped by end_year, sorted ascending by year.
  function averageByYear(rows, valueFields) {
    const grouped = new Map();
    rows.forEach((row) => {
      const year = row.end_year;
      if (year === null || year === undefined) return;
      if (!grouped.has(year)) grouped.set(year, {});
      const bucket = grouped.get(year);
      valueFields.forEach((f) => {
        const val = row[f];
        if (val === null || val === undefined) return;
        if (!bucket[f]) bucket[f] = { sum: 0, count: 0 };
        bucket[f].sum += val;
        bucket[f].count += 1;
      });
    });
    const years = Array.from(grouped.keys()).sort((a, b) => a - b);
    const result = { years: years };
    valueFields.forEach((f) => {
      result[f] = years.map((y) => {
        const bucket = grouped.get(y)[f];
        return bucket ? bucket.sum / bucket.count : null;
      });
    });
    return result;
  }

  // Rows shaped for a bubble chart: x/y/r plus a couple of fields for tooltips.
  function toBubblePoints(rows, opts) {
    opts = opts || {};
    const xField = opts.xField || "intensity";
    const yField = opts.yField || "likelihood";
    const rField = opts.rField || "relevance";
    return rows
      .filter((r) => r[xField] != null && r[yField] != null)
      .map((r) => ({
        x: r[xField],
        y: r[yField],
        r: Math.max(3, (r[rField] || 1) * 2),
        sector: r.sector,
        title: r.title,
      }));
  }

  const chartData = { countBy: countBy, averageBy: averageBy, averageByYear: averageByYear, toBubblePoints: toBubblePoints };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = chartData;
  } else {
    global.ChartData = chartData;
  }
})(typeof window !== "undefined" ? window : globalThis);
