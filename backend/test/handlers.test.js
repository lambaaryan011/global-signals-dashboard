const assert = require("assert");
const { makeGetData, makeGetFilters, makeGetStats, makeGetAggregate } = require("../lib/handlers");
const { makeInMemoryCollection } = require("../lib/inMemoryCollection");

function makeRes() {
  const res = { statusCode: 200 };
  res.status = (code) => {
    res.statusCode = code;
    return res;
  };
  res.json = (payload) => {
    res.body = payload;
    return res;
  };
  return res;
}

const sample = [
  { topic: "oil", sector: "Energy", region: "World", country: "USA", pestle: "Economic", source: "Reuters", end_year: 2017, intensity: 10, likelihood: 3, relevance: 4 },
  { topic: "gas", sector: "Energy", region: "Asia", country: "China", pestle: "Political", source: "BBC", end_year: 2020, intensity: 20, likelihood: 4, relevance: 2 },
  { topic: "oil", sector: "Environment", region: "World", country: "India", pestle: "Economic", source: "Reuters", end_year: 2017, intensity: 5, likelihood: 2, relevance: 3 },
  { topic: "solar", sector: "Energy", region: "Asia", country: "China", pestle: "Environmental", source: "BBC", end_year: null, intensity: 8, likelihood: 3, relevance: 3 },
];

(async () => {
  const collection = makeInMemoryCollection(sample);

  // ---- /api/data ----
  let res = makeRes();
  await makeGetData(collection)({ query: {} }, res);
  assert.strictEqual(res.body.total, 4, "no filter should return all 4 docs");

  res = makeRes();
  await makeGetData(collection)({ query: { topic: "oil" } }, res);
  assert.strictEqual(res.body.total, 2, "topic=oil should match 2 docs");

  res = makeRes();
  await makeGetData(collection)({ query: { sector: "Energy,Environment" } }, res);
  assert.strictEqual(res.body.total, 4, "both sectors together should match all docs");

  res = makeRes();
  await makeGetData(collection)({ query: { min_intensity: "10" } }, res);
  assert.strictEqual(res.body.total, 2, "intensity >= 10 should match 2 docs");

  res = makeRes();
  await makeGetData(collection)({ query: { limit: "1", page: "2" } }, res);
  assert.strictEqual(res.body.data.length, 1, "limit=1 should return exactly 1 doc");

  // ---- /api/filters ----
  res = makeRes();
  await makeGetFilters(collection)({ query: {} }, res);
  assert.deepStrictEqual(res.body.topic.sort(), ["gas", "oil", "solar"]);
  assert.deepStrictEqual(res.body.sector.sort(), ["Energy", "Environment"]);

  // ---- /api/stats ----
  res = makeRes();
  await makeGetStats(collection)({ query: { topic: "oil" } }, res);
  assert.strictEqual(res.body.count, 2, "stats should scope to the filter (2 oil docs)");
  assert.strictEqual(res.body.avgIntensity, 7.5, "avg intensity of 10 and 5 should be 7.5");

  // ---- /api/aggregate ----
  res = makeRes();
  await makeGetAggregate(collection)({ query: { groupBy: "sector" } }, res);
  assert.strictEqual(res.body.groupBy, "sector");
  const energyGroup = res.body.results.find((r) => r.key === "Energy");
  assert.strictEqual(energyGroup.count, 3, "3 Energy-sector docs (oil, gas, solar)");
  assert.strictEqual(energyGroup.avgIntensity, 12.7, "avg of 10, 20, 8 rounded to 1dp");

  res = makeRes();
  await makeGetAggregate(collection)({ query: { groupBy: "region", country: "China" } }, res);
  assert.strictEqual(res.body.results.length, 1, "only Asia region should show up for country=China");
  assert.strictEqual(res.body.results[0].key, "Asia");
  assert.strictEqual(res.body.results[0].count, 2);

  // groupBy on a field with a null value (end_year) should exclude nulls
  res = makeRes();
  await makeGetAggregate(collection)({ query: { groupBy: "end_year" } }, res);
  const total = res.body.results.reduce((s, r) => s + r.count, 0);
  assert.strictEqual(total, 3, "the null end_year doc should be excluded from grouping");

  // sortBy=key should order chronologically instead of by count
  res = makeRes();
  await makeGetAggregate(collection)({ query: { groupBy: "end_year", sortBy: "key" } }, res);
  const years = res.body.results.map((r) => r.key);
  assert.deepStrictEqual(years, [2017, 2020], "years should be ascending: 2017 before 2020");

  // invalid groupBy should 400
  res = makeRes();
  await makeGetAggregate(collection)({ query: { groupBy: "not_a_real_field" } }, res);
  assert.strictEqual(res.statusCode, 400, "invalid groupBy should return 400");

  console.log("All handler tests passed \u2705 (data, filters, stats, aggregate)");
})();
