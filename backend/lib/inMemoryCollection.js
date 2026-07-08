/**
 * A small in-memory stand-in for a MongoDB collection.
 * Supports exactly the operations our handlers use: find().skip().limit().toArray(),
 * countDocuments(), distinct(), and aggregate() with $match/$group/$sort/$limit.
 *
 * Used in two places:
 *   1. test/handlers.test.js  - to unit test the real route handlers with no DB running
 *   2. mock-server.js         - so you can preview the whole dashboard before MongoDB is set up
 */

function applyFilter(docs, filter) {
  return docs.filter((doc) =>
    Object.entries(filter || {}).every(([key, cond]) => {
      if (cond && typeof cond === "object" && "$in" in cond) return cond.$in.includes(doc[key]);
      if (cond && typeof cond === "object" && "$ne" in cond) return doc[key] !== cond.$ne;
      if (cond && typeof cond === "object" && "$gte" in cond) return (doc[key] || 0) >= cond.$gte;
      return doc[key] === cond;
    })
  );
}

function runAggregate(docs, pipeline) {
  let result = docs;

  for (const stage of pipeline) {
    if (stage.$match) {
      result = applyFilter(result, stage.$match);
    } else if (stage.$group) {
      const spec = stage.$group;
      const idField = spec._id; // null, or "$fieldName"
      const groups = new Map();

      for (const doc of result) {
        const key = idField === null ? null : doc[String(idField).slice(1)];
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(doc);
      }

      result = Array.from(groups.entries()).map(([key, groupDocs]) => {
        const out = { _id: key };
        for (const [outField, agg] of Object.entries(spec)) {
          if (outField === "_id") continue;
          if (agg && agg.$sum === 1) {
            out[outField] = groupDocs.length;
          } else if (agg && agg.$avg) {
            const field = String(agg.$avg).slice(1);
            const vals = groupDocs.map((d) => d[field]).filter((v) => typeof v === "number");
            out[outField] = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
          }
        }
        return out;
      });
    } else if (stage.$sort) {
      const [[sortField, dir]] = Object.entries(stage.$sort);
      result = [...result].sort((a, b) => ((a[sortField] ?? 0) - (b[sortField] ?? 0)) * dir);
    } else if (stage.$limit) {
      result = result.slice(0, stage.$limit);
    }
  }

  return result;
}

function makeInMemoryCollection(docs) {
  return {
    find(filter) {
      const filtered = applyFilter(docs, filter);
      let _skip = 0;
      let _limit = filtered.length;
      return {
        skip(n) {
          _skip = n;
          return this;
        },
        limit(n) {
          _limit = n;
          return this;
        },
        toArray: async () => filtered.slice(_skip, _skip + _limit),
      };
    },
    countDocuments: async (filter) => applyFilter(docs, filter).length,
    distinct: async (field) => [...new Set(docs.map((d) => d[field]).filter((v) => v !== null && v !== undefined && v !== ""))],
    aggregate(pipeline) {
      const result = runAggregate(docs, pipeline);
      return { toArray: async () => result };
    },
  };
}

module.exports = { makeInMemoryCollection, applyFilter, runAggregate };
