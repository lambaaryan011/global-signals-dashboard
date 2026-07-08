/**
 * mock-server.js
 * Runs the exact same route handlers as server.js, but backed by an
 * in-memory copy of jsondata.json instead of a real MongoDB connection.
 *
 * Use this to preview the whole dashboard immediately, before you've
 * set up MongoDB. Once MongoDB is ready, switch to `npm start` instead --
 * the frontend doesn't need to change at all, both run on port 5000.
 *
 * Usage: npm run mock
 */
const fs = require("fs");
const path = require("path");
const express = require("express");
const cors = require("cors");
const { makeGetData, makeGetFilters, makeGetStats, makeGetAggregate } = require("./lib/handlers");
const { makeInMemoryCollection } = require("./lib/inMemoryCollection");

const PORT = process.env.PORT || 5000;

function toNumberOrNull(val) {
  if (val === "" || val === null || val === undefined) return null;
  const n = Number(val);
  return Number.isNaN(n) ? null : n;
}
function toStringOrNull(val) {
  if (val === "" || val === null || val === undefined) return null;
  return String(val).trim();
}

function loadSampleData() {
  const jsonPath = path.join(__dirname, "jsondata.json");
  if (!fs.existsSync(jsonPath)) {
    console.error(`ERROR: could not find ${jsonPath}. Put jsondata.json in the backend/ folder.`);
    process.exit(1);
  }
  const raw = JSON.parse(fs.readFileSync(jsonPath, "utf-8"));
  return raw.map((r) => ({
    end_year: toNumberOrNull(r.end_year),
    start_year: toNumberOrNull(r.start_year),
    intensity: toNumberOrNull(r.intensity),
    likelihood: toNumberOrNull(r.likelihood),
    relevance: toNumberOrNull(r.relevance),
    impact: toNumberOrNull(r.impact),
    sector: toStringOrNull(r.sector),
    topic: toStringOrNull(r.topic),
    region: toStringOrNull(r.region),
    country: toStringOrNull(r.country),
    pestle: toStringOrNull(r.pestle),
    source: toStringOrNull(r.source),
    title: toStringOrNull(r.title),
  }));
}

const docs = loadSampleData();
const collection = makeInMemoryCollection(docs);

const app = express();
app.use(cors());

app.get("/api/health", (req, res) =>
  res.json({ status: "ok", mode: "mock (in-memory, no MongoDB needed)", records: docs.length })
);
app.get("/api/data", makeGetData(collection));
app.get("/api/filters", makeGetFilters(collection));
app.get("/api/stats", makeGetStats(collection));
app.get("/api/aggregate", makeGetAggregate(collection));
app.use((req, res) => res.status(404).json({ error: "Not found" }));

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`MOCK API running at http://localhost:${PORT}`);
    console.log(`Serving ${docs.length} in-memory records -- no MongoDB required.`);
    console.log(`Open frontend/index.html in your browser now to see it working.`);
  });
}

module.exports = { app, docs };
