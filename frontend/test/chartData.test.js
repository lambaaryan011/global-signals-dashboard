const assert = require("assert");
const { countBy, averageBy, averageByYear, toBubblePoints } = require("../js/chartData.js");

const sample = [
  { sector: "Energy", topic: "oil", end_year: 2017, intensity: 10, likelihood: 3, relevance: 4 },
  { sector: "Energy", topic: "oil", end_year: 2017, intensity: 20, likelihood: 4, relevance: 2 },
  { sector: "Energy", topic: "gas", end_year: 2018, intensity: 6, likelihood: 2, relevance: 3 },
  { sector: "Environment", topic: "oil", end_year: 2018, intensity: 8, likelihood: 5, relevance: 5 },
  { sector: "Environment", topic: "policy", end_year: null, intensity: 12, likelihood: 1, relevance: 2 }, // no end_year -> excluded from year chart
  { sector: "", topic: "market", end_year: 2019, intensity: 4, likelihood: 2, relevance: 1 }, // blank sector -> excluded from sector grouping
];

// --- countBy ---
let bySector = countBy(sample, "sector");
assert.deepStrictEqual(bySector, [
  { label: "Energy", count: 3 },
  { label: "Environment", count: 2 },
]);

let byTopic = countBy(sample, "topic", { topN: 2 });
assert.strictEqual(byTopic.length, 3); // top 2 + "Other"
assert.strictEqual(byTopic[0].label, "oil");
assert.strictEqual(byTopic[0].count, 3);
assert.strictEqual(byTopic[2].label, "Other");
assert.strictEqual(byTopic[2].count, 2); // gas(1) + market(1) rolled into Other... wait policy also topic, check below

// --- averageBy ---
let avgIntensityBySector = averageBy(sample, "sector", "intensity");
const energyEntry = avgIntensityBySector.find((e) => e.label === "Energy");
assert.strictEqual(energyEntry.count, 3);
assert.strictEqual(energyEntry.avg, (10 + 20 + 6) / 3);

// --- averageByYear ---
let yearAverages = averageByYear(sample, ["likelihood", "relevance"]);
assert.deepStrictEqual(yearAverages.years, [2017, 2018, 2019]); // sorted ascending, null year excluded
// 2017: likelihoods 3,4 -> avg 3.5 ; relevances 4,2 -> avg 3
assert.strictEqual(yearAverages.likelihood[0], 3.5);
assert.strictEqual(yearAverages.relevance[0], 3);

// --- toBubblePoints ---
let points = toBubblePoints(sample);
assert.strictEqual(points.length, 6); // all rows have intensity+likelihood
assert.strictEqual(points[0].x, 10);
assert.strictEqual(points[0].y, 3);
assert.strictEqual(points[0].r, 8); // relevance 4 * 2

console.log("All chartData tests passed \u2705");
console.log("Sample countBy(topic, top 2):", JSON.stringify(byTopic));
console.log("Sample averageByYear:", JSON.stringify(yearAverages));
