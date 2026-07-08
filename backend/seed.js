/**
 * seed.js
 * Reads jsondata.json, cleans it up, and loads it into MongoDB.
 *
 * Usage:
 *   1. Put jsondata.json in this same backend/ folder
 *   2. Copy .env.example to .env and set your MONGO_URI
 *   3. npm install
 *   4. npm run seed
 */

require("dotenv").config();
const fs = require("fs");
const path = require("path");
const { MongoClient } = require("mongodb");

const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017";
const DB_NAME = process.env.DB_NAME || "blackcoffer_dashboard";
const COLLECTION_NAME = process.env.COLLECTION_NAME || "insights";

// Turn "" into null, and make sure numeric fields are actually numbers.
function cleanRecord(raw) {
  const toNumberOrNull = (val) => {
    if (val === "" || val === null || val === undefined) return null;
    const n = Number(val);
    return Number.isNaN(n) ? null : n;
  };

  const toStringOrNull = (val) => {
    if (val === "" || val === null || val === undefined) return null;
    return String(val).trim();
  };

  return {
    end_year: toNumberOrNull(raw.end_year),
    start_year: toNumberOrNull(raw.start_year),
    intensity: toNumberOrNull(raw.intensity),
    likelihood: toNumberOrNull(raw.likelihood),
    relevance: toNumberOrNull(raw.relevance),
    impact: toNumberOrNull(raw.impact),
    sector: toStringOrNull(raw.sector),
    topic: toStringOrNull(raw.topic),
    insight: toStringOrNull(raw.insight),
    url: toStringOrNull(raw.url),
    region: toStringOrNull(raw.region),
    country: toStringOrNull(raw.country),
    pestle: toStringOrNull(raw.pestle),
    source: toStringOrNull(raw.source),
    title: toStringOrNull(raw.title),
    added: toStringOrNull(raw.added),
    published: toStringOrNull(raw.published),
  };
}

async function main() {
  const jsonPath = path.join(__dirname, "jsondata.json");
  if (!fs.existsSync(jsonPath)) {
    console.error(`ERROR: could not find ${jsonPath}`);
    console.error("Place jsondata.json in the backend/ folder before seeding.");
    process.exit(1);
  }

  const rawData = JSON.parse(fs.readFileSync(jsonPath, "utf-8"));
  console.log(`Read ${rawData.length} records from jsondata.json`);

  const cleaned = rawData.map(cleanRecord);

  const client = new MongoClient(MONGO_URI);
  try {
    await client.connect();
    console.log("Connected to MongoDB");

    const db = client.db(DB_NAME);
    const collection = db.collection(COLLECTION_NAME);

    await collection.deleteMany({}); // start fresh each time we seed
    const result = await collection.insertMany(cleaned);
    console.log(`Inserted ${result.insertedCount} documents into '${COLLECTION_NAME}'`);

    // Helpful indexes for the filters we'll query on
    await collection.createIndex({ end_year: 1 });
    await collection.createIndex({ topic: 1 });
    await collection.createIndex({ sector: 1 });
    await collection.createIndex({ region: 1 });
    await collection.createIndex({ pestle: 1 });
    await collection.createIndex({ source: 1 });
    await collection.createIndex({ country: 1 });
    await collection.createIndex({ city: 1 });
    console.log("Indexes created");

    console.log("Seeding complete.");
  } catch (err) {
    console.error("Seeding failed:", err);
    process.exit(1);
  } finally {
    await client.close();
  }
}

main();
