/**
 * Turns req.query into a MongoDB filter object.
 * Pure function — no DB, no Express — so it's easy to unit test.
 *
 * Supports comma-separated values for multi-select filters, e.g.
 *   ?sector=Energy,Environment  ->  { sector: { $in: ['Energy','Environment'] } }
 */
function buildFilter(query = {}) {
  const filter = {};

  const multiValueFields = ["topic", "sector", "region", "pestle", "source", "country"];
  multiValueFields.forEach((field) => {
    if (query[field]) {
      const values = String(query[field])
        .split(",")
        .map((v) => v.trim())
        .filter(Boolean);
      if (values.length === 1) filter[field] = values[0];
      else if (values.length > 1) filter[field] = { $in: values };
    }
  });

  ["end_year", "start_year"].forEach((field) => {
    if (query[field]) {
      const years = String(query[field])
        .split(",")
        .map(Number)
        .filter((n) => !Number.isNaN(n));
      if (years.length === 1) filter[field] = years[0];
      else if (years.length > 1) filter[field] = { $in: years };
    }
  });

  if (query.min_intensity) filter.intensity = { $gte: Number(query.min_intensity) };
  if (query.min_likelihood) filter.likelihood = { $gte: Number(query.min_likelihood) };
  if (query.min_relevance) filter.relevance = { $gte: Number(query.min_relevance) };

  return filter;
}

module.exports = { buildFilter };
