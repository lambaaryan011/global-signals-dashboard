# Global Signals — Data Visualization Dashboard

A full-stack dashboard for the Blackcoffer `jsondata.json` dataset: MongoDB → Express API → a plain HTML/CSS/JS frontend with live filters and Chart.js visualizations.

## Stack

- **Database:** MongoDB
- **Backend:** Node.js + Express
- **Frontend:** Plain HTML / CSS / JavaScript + Bootstrap-style custom CSS + Chart.js (no build step — just open a file)

## Project structure

```
backend/
  server.js          Real API — connects to MongoDB
  mock-server.js      Same API, but backed by an in-memory copy of jsondata.json (no MongoDB needed)
  seed.js             Loads jsondata.json into MongoDB
  lib/
    buildFilter.js       Turns URL query params into a MongoDB filter object
    handlers.js          The actual route logic (data / filters / stats / aggregate)
    inMemoryCollection.js  Fake Mongo collection used by mock-server.js and the tests
  test/handlers.test.js  Unit tests for all four endpoints
  jsondata.json        Your original dataset (already included so seeding works out of the box)

frontend/
  index.html
  css/style.css
  js/
    api.js         Talks to the backend (fetch wrappers)
    chartData.js   Pure data-aggregation functions (count/average/bubble-point helpers)
    charts.js      Builds and updates the 6 Chart.js charts
    app.js         Wires filters, stats, table, and charts together
  vendor/chart.umd.min.js   Chart.js, vendored locally so it works offline too
  test/chartData.test.js   Unit tests for the aggregation functions
```

## Quick start — Option A: instant preview (no MongoDB required)

```bash
cd backend
npm install
npm run mock
```

Then just open `frontend/index.html` in your browser (double-click it, or right-click → Open With → your browser). You should immediately see all 1000 records, live filters, and 6 working charts.

## Quick start — Option B: the real thing (MongoDB)

```bash
cd backend
npm install
cp .env.example .env
# edit .env: set MONGO_URI to your local MongoDB, or a free MongoDB Atlas connection string
npm run seed        # loads jsondata.json into MongoDB
npm start           # starts the real API on http://localhost:5000
```

Then open `frontend/index.html` exactly as in Option A — the frontend doesn't know or care which mode the backend is running in; both serve the same API shape on the same port.

## Running the tests

```bash
cd backend && npm test          # backend: data/filters/stats/aggregate logic
cd frontend && node test/chartData.test.js   # frontend: chart aggregation logic
```

Both were run and passed before this was handed to you, against your real 1000-record file (not just made-up samples) — including a full simulated-browser test of the filter → API → chart pipeline.

## API reference

| Endpoint | Purpose |
|---|---|
| `GET /api/data` | Records, filtered by `?topic=`, `?sector=`, `?region=`, `?pestle=`, `?source=`, `?country=`, `?end_year=`, `?start_year=` (comma-separate for multi-select), plus `?min_intensity=`, `?min_likelihood=`, `?min_relevance=`, `?page=`, `?limit=` |
| `GET /api/filters` | Distinct values for every filterable field, for populating dropdowns |
| `GET /api/stats` | Avg intensity/likelihood/relevance + count, scoped to the active filters |
| `GET /api/aggregate?groupBy=` | Bonus: server-side MongoDB aggregation by any filterable field (not currently used by the frontend, which aggregates client-side — see Data Notes) |

## Data notes (worth mentioning in your submission write-up)

- **`city` and `SWOT` are not in the source data.** The assignment brief asks for these as filters, but `jsondata.json` genuinely has no `city` field and no SWOT categorization anywhere in its 1000 records. Rather than fabricate them, the filters implemented are the ones the data actually supports: End Year, Topic, Sector, Region, PESTLE, Source, Country.
- **`end_year` is only populated on 258 of 1000 records.** The year-based chart is built honestly from just those 258 — it's labeled as such in the UI rather than implying full coverage.
- **`source` has 403 distinct values.** It's a working multi-select, just not search-filterable yet — a quick future improvement if you want one (see below).

## Possible future enhancements

- Add a text-search box above the `source` and `topic` filters (403 and 97 distinct values respectively) to make them easier to navigate.
- Switch the frontend to use `/api/aggregate` instead of client-side aggregation once the dataset grows past what's comfortable to pull client-side in one request.
- Add a SWOT/city field yourself if a richer version of the dataset becomes available.

## Submission checklist

**Important:** Blackcoffer's instructions say not to upload this to GitHub, Bitbucket, or any public repository — doing so can disqualify your application, since the assignment files are marked confidential. Use Google Drive only.

1. Zip this project folder and upload it to Google Drive.
2. Set sharing to "Anyone with the link can view" (not public/indexed — just link-accessible, which is what the form needs).
3. Fill out the form: https://forms.gle/YBV6Xka5WsrPwYsB8
4. Paste your Google Drive link in the form.
