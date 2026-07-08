const { buildFilter } = require("./buildFilter");

// Fields the dashboard offers as dropdown filters.
// (No 'city' or 'swot' here on purpose -- the source JSON doesn't have those fields.)
const FILTERABLE_FIELDS = ["topic", "sector", "region", "pestle", "source", "country", "end_year"];

function makeGetData(collection) {
  return async (req, res) => {
    try {
      const filter = buildFilter(req.query);
      const limit = Math.min(Number(req.query.limit) || 500, 2000);
      const page = Math.max(Number(req.query.page) || 1, 1);
      const skip = (page - 1) * limit;

      const [data, total] = await Promise.all([
        collection.find(filter).skip(skip).limit(limit).toArray(),
        collection.countDocuments(filter),
      ]);

      res.json({ total, page, limit, count: data.length, data });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Failed to fetch data" });
    }
  };
}

function makeGetFilters(collection) {
  return async (req, res) => {
    try {
      const results = {};
      for (const field of FILTERABLE_FIELDS) {
        const values = await collection.distinct(field);
        results[field] = values.filter((v) => v !== null && v !== "").sort();
      }
      res.json(results);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Failed to fetch filter options" });
    }
  };
}

function makeGetStats(collection) {
  return async (req, res) => {
    try {
      const filter = buildFilter(req.query);
      const pipeline = [
        { $match: filter },
        {
          $group: {
            _id: null,
            avgIntensity: { $avg: "$intensity" },
            avgLikelihood: { $avg: "$likelihood" },
            avgRelevance: { $avg: "$relevance" },
            count: { $sum: 1 },
          },
        },
      ];
      const result = await collection.aggregate(pipeline).toArray();
      res.json(result[0] || { avgIntensity: 0, avgLikelihood: 0, avgRelevance: 0, count: 0 });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Failed to fetch stats" });
    }
  };
}

function round1(n) {
  return typeof n === "number" && !Number.isNaN(n) ? Math.round(n * 10) / 10 : null;
}

// Powers every chart: "group all currently-filtered records by X, give me
// count + average intensity/likelihood/relevance for each group".
function makeGetAggregate(collection) {
  return async (req, res) => {
    try {
      const groupBy = req.query.groupBy;
      if (!FILTERABLE_FIELDS.includes(groupBy)) {
        return res.status(400).json({ error: `groupBy must be one of: ${FILTERABLE_FIELDS.join(", ")}` });
      }

      const filter = buildFilter(req.query);
      const limit = Math.min(Number(req.query.limit) || 15, 50);
      const sortByKey = req.query.sortBy === "key"; // e.g. chronological order for a year-based chart

      const pipeline = [
        { $match: { ...filter, [groupBy]: { $ne: null } } },
        {
          $group: {
            _id: `$${groupBy}`,
            count: { $sum: 1 },
            avgIntensity: { $avg: "$intensity" },
            avgLikelihood: { $avg: "$likelihood" },
            avgRelevance: { $avg: "$relevance" },
          },
        },
        sortByKey ? { $sort: { _id: 1 } } : { $sort: { count: -1 } },
        { $limit: limit },
      ];

      const results = await collection.aggregate(pipeline).toArray();
      res.json({
        groupBy,
        results: results.map((r) => ({
          key: r._id,
          count: r.count,
          avgIntensity: round1(r.avgIntensity),
          avgLikelihood: round1(r.avgLikelihood),
          avgRelevance: round1(r.avgRelevance),
        })),
      });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Failed to fetch aggregate" });
    }
  };
}

module.exports = { makeGetData, makeGetFilters, makeGetStats, makeGetAggregate, FILTERABLE_FIELDS };
