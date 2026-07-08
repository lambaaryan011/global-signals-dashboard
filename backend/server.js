require("dotenv").config();
const express = require("express");
const cors = require("cors");
const { MongoClient } = require("mongodb");
const { makeGetData, makeGetFilters, makeGetStats, makeGetAggregate } = require("./lib/handlers");

const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017";
const DB_NAME = process.env.DB_NAME || "blackcoffer_dashboard";
const COLLECTION_NAME = process.env.COLLECTION_NAME || "insights";
const PORT = process.env.PORT || 5000;

async function createApp() {
  const client = new MongoClient(MONGO_URI);
  await client.connect();
  const db = client.db(DB_NAME);
  const collection = db.collection(COLLECTION_NAME);

  const app = express();
  app.use(cors());
  app.use(express.json());

  app.get("/api/health", (req, res) => res.json({ status: "ok" }));
  app.get("/api/data", makeGetData(collection));
  app.get("/api/filters", makeGetFilters(collection));
  app.get("/api/stats", makeGetStats(collection));
  app.get("/api/aggregate", makeGetAggregate(collection));

  app.use((req, res) => res.status(404).json({ error: "Not found" }));

  return app;
}

// Only actually connect + listen when this file is run directly
// (node server.js), not when it's required by a test.
if (require.main === module) {
  createApp()
    .then((app) => {
      app.listen(PORT, () => console.log(`API running at http://localhost:${PORT}`));
    })
    .catch((err) => {
      console.error("Failed to start server:", err.message);
      console.error("Is MongoDB running, and did you run `npm run seed`?");
      process.exit(1);
    });
}

module.exports = { createApp };
