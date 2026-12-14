import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const siteDir = path.resolve(scriptDir, "..");
const dataDir = path.join(siteDir, "data");
const checkOnly = process.argv.includes("--check");

const expectedRoutes = new Map([
  ["r1", 19],
  ["r2", 23],
  ["r3", 17],
  ["r4", 22],
  ["r5", 22],
  ["r6", 21],
  ["r7", 18],
  ["r8", 13],
]);
const expectedDestinations = new Set([
  "kathmandu-durbar-square",
  "patan-durbar-square",
  "bhaktapur-durbar-square",
  "swayambhunath",
  "boudhanath",
  "pashupatinath",
  "changu-narayan",
]);
const allowedFeeStatuses = new Set(["verified", "reported", "combined_with_museum", "conflicting", "unknown"]);
const allowedAuthorityLevels = new Set([
  "official_operator",
  "government_aggregator",
  "official_site",
  "municipal_government",
  "secondary_reporting",
  "international_heritage_body",
]);
const allowedCategories = new Set([
  "foreign_national",
  "saarc_national",
  "saarc_bimstec",
  "indian_national",
  "chinese",
  "nepali",
  "nepali_student",
]);
const categoryLabels = {
  foreign_national: "Foreign nationals",
  saarc_national: "SAARC nationals",
  saarc_bimstec: "SAARC / BIMSTEC nationals",
  indian_national: "Indian nationals",
  chinese: "Chinese nationals",
  nepali: "Nepali nationals",
  nepali_student: "Nepali students",
};
const statusLabels = {
  verified: "Source-listed",
  reported: "Reported by the source",
  combined_with_museum: "Combined ticket including the museum",
  conflicting: "Sources conflict",
  unknown: "Unknown",
};

function readJson(name) {
  return JSON.parse(readFileSync(path.join(dataDir, name), "utf8"));
}

const routesFile = readJson("routes.json");
const destinationsFile = readJson("destinations.json");
const sourcesFile = readJson("sources.json");
const sources = sourcesFile.sources;
const sourceById = new Map(sources.map((source) => [source.id, source]));
const errors = [];

function fail(message) {
  errors.push(message);
}

function checkSource(sourceId, where) {
  if (!sourceById.has(sourceId)) {
    fail(`${where}: unknown source_id ${sourceId}`);
  }
}

function validate() {
  if (routesFile.schema_version !== 1 || destinationsFile.schema_version !== 1 || sourcesFile.schema_version !== 1) {
    fail("All data files must use schema_version 1.");
  }
  if (!Array.isArray(routesFile.routes) || routesFile.routes.length !== expectedRoutes.size) {
    fail(`Expected exactly ${expectedRoutes.size} routes.`);
  }
  if (!Array.isArray(destinationsFile.destinations) || destinationsFile.destinations.length !== expectedDestinations.size) {
    fail(`Expected exactly ${expectedDestinations.size} destinations.`);
  }
  if (!Array.isArray(sources) || sources.length === 0) {
    fail("At least one source is required.");
  }
  const sourceIds = new Set();
  for (const source of sources) {
    if (!source.id || sourceIds.has(source.id)) {
      fail(`Duplicate or empty source id: ${source.id}`);
    }
    sourceIds.add(source.id);
    for (const field of ["title", "publisher", "url", "retrieved_date", "scope"]) {
      if (!source[field] || typeof source[field] !== "string") {
        fail(`Source ${source.id}: missing ${field}`);
      }
    }
    if (source.url !== null && !/^https?:\/\//.test(source.url)) {
      fail(`Source ${source.id}: url must be http(s)`);
    }
    if (!allowedAuthorityLevels.has(source.authority_level)) {
      fail(`Source ${source.id}: invalid authority_level ${source.authority_level}`);
    }
    if (!Array.isArray(source.supports) || source.supports.length === 0) {
      fail(`Source ${source.id}: supports must be a non-empty array`);
    } else if (source.supports.some((claim) => typeof claim !== "string" || !claim.trim())) {
      fail(`Source ${source.id}: supports must contain non-empty strings`);
    }
  }
  checkSource(routesFile.source_id, "routes.json");
  const routeIds = new Set();
  const allStops = new Set();
  for (const route of routesFile.routes) {
    if (!route.id || routeIds.has(route.id)) {
      fail(`Duplicate or empty route id: ${route.id}`);
    }
    routeIds.add(route.id);
    const expectedCount = expectedRoutes.get(route.id);
    if (expectedCount === undefined) {
      fail(`Unexpected route id: ${route.id}`);
    } else if (route.stop_count !== expectedCount) {
      fail(`${route.id}: stop_count is ${route.stop_count}, expected ${expectedCount}`);
    }
    if (!Array.isArray(route.stops) || route.stops.length !== route.stop_count) {
      fail(`${route.id}: stops length does not match stop_count`);
    }
    const seen = new Set();
    for (const stop of route.stops) {
      if (typeof stop !== "string" || !stop.trim()) {
        fail(`${route.id}: empty stop`);
      }
      if (seen.has(stop)) {
        fail(`${route.id}: duplicate stop ${stop}`);
      }
      seen.add(stop);
      allStops.add(stop);
    }
    if (!route.name || typeof route.name !== "string") {
      fail(`${route.id}: missing name`);
    }
  }
  for (const [canonical, aliases] of Object.entries(routesFile.stop_aliases || {})) {
    if (!allStops.has(canonical)) {
      fail(`Alias canonical stop is not in any route: ${canonical}`);
    }
    if (!Array.isArray(aliases) || aliases.length === 0) {
      fail(`Alias list for ${canonical} must be a non-empty array`);
    }
  }
  const destinationIds = new Set();
  for (const destination of destinationsFile.destinations) {
    if (!destination.id || destinationIds.has(destination.id)) {
      fail(`Duplicate or empty destination id: ${destination.id}`);
    }
    destinationIds.add(destination.id);
    if (!expectedDestinations.has(destination.id)) {
      fail(`Unexpected destination id: ${destination.id}`);
    }
    for (const field of ["name", "area", "summary"]) {
      if (!destination[field] || typeof destination[field] !== "string") {
        fail(`Destination ${destination.id}: missing ${field}`);
      }
    }
    if (!Array.isArray(destination.themes) || destination.themes.length === 0) {
      fail(`Destination ${destination.id}: themes must be a non-empty array`);
    }
    if (!Array.isArray(destination.source_ids) || destination.source_ids.length === 0) {
      fail(`Destination ${destination.id}: source_ids must be a non-empty array`);
    }
    for (const sourceId of destination.source_ids) {
      checkSource(sourceId, `Destination ${destination.id}`);
    }
    if (!Array.isArray(destination.fees) || destination.fees.length === 0) {
      fail(`Destination ${destination.id}: fees must be a non-empty array`);
    }
    for (const fee of destination.fees) {
      if (!allowedFeeStatuses.has(fee.status)) {
        fail(`Destination ${destination.id}: invalid fee status ${fee.status}`);
      }
      if (!fee.kind || !fee.label) {
        fail(`Destination ${destination.id}: fee kind and label are required`);
      }
      if (!Array.isArray(fee.reports) || fee.reports.length === 0) {
        fail(`Destination ${destination.id}: fee reports are required`);
      }
      for (const report of fee.reports) {
        checkSource(report.source_id, `Destination ${destination.id} fee ${fee.kind}`);
        if (!Array.isArray(report.amounts) || report.amounts.length === 0) {
          fail(`Destination ${destination.id} fee ${fee.kind}: amounts are required`);
        }
        for (const amount of report.amounts) {
          if (!allowedCategories.has(amount.category)) {
            fail(`Destination ${destination.id}: invalid amount category ${amount.category}`);
          }
          if (amount.amount === null) {
            if (amount.currency !== "NPR") {
              fail(`Destination ${destination.id}: unknown amounts must still use NPR`);
            }
            if (amount.alternate) {
              fail(`Destination ${destination.id}: unknown amounts cannot have an alternate`);
            }
            continue;
          }
          if (!Number.isInteger(amount.amount) || amount.amount < 0) {
            fail(`Destination ${destination.id}: amount must be a non-negative integer or null`);
          }
          if (amount.currency !== "NPR") {
            fail(`Destination ${destination.id}: amounts must use NPR`);
          }
          if (amount.alternate && (!Number.isInteger(amount.alternate.amount) || amount.alternate.amount < 0)) {
            fail(`Destination ${destination.id}: alternate amount must be a non-negative integer`);
          }
        }
      }
    }
  }
  if (destinationIds.size !== expectedDestinations.size) {
    fail(`Expected destination ids: ${[...expectedDestinations].join(", ")}`);
  }
  if (routeIds.size !== expectedRoutes.size) {
    fail(`Expected route ids: ${[...expectedRoutes.keys()].join(", ")}`);
  }
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function formatAmount(amount) {
  if (amount.amount === null || amount.amount === undefined) {
    return "Unknown";
  }
  if (amount.amount === 0) {
    return "Free";
  }
  const primary = `${amount.currency} ${new Intl.NumberFormat("en-US").format(amount.amount)}`;
  if (!amount.alternate) {
    return primary;
  }
  return `${primary} (${amount.alternate.currency} ${new Intl.NumberFormat("en-US").format(amount.alternate.amount)})`;
}

function feeStatus(fee) {
  return statusLabels[fee.status] || fee.status;
}

function sourceLink(sourceId) {
  const source = sourceById.get(sourceId);
  if (!source) {
    return escapeHtml(sourceId);
  }
  return `<a href="${escapeHtml(source.url)}">${escapeHtml(source.publisher)}: ${escapeHtml(source.title)}</a>`;
}

function page(title, content, prefix) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(title)} | Kathmandu Mobility Concierge</title>
  <meta name="description" content="Curated Kathmandu Valley route and heritage destination information with source-linked fees.">
  <link rel="stylesheet" href="${prefix}styles/site.css">
  <script type="module" src="${prefix}scripts/app.js"></script>
</head>
<body>
  <a class="skip" href="#main">Skip to content</a>
  <header class="site-header">
    <div class="wrap">
      <a class="brand" href="${prefix}index.html">Kathmandu Mobility Concierge</a>
      <nav aria-label="Main navigation">
        <a href="${prefix}routes/index.html">Routes</a>
        <a href="${prefix}destinations/index.html">Destinations</a>
        <a href="${prefix}about.html">About</a>
      </nav>
    </div>
  </header>
  <main id="main" class="wrap">
${content}
  </main>
  <footer class="site-footer">
    <div class="wrap">
      <p>Static reference release. Route order is not a timetable. Fees are reported from cited sources and may change.</p>
      <p>No AI inference, booking, payment or live tracking is enabled.</p>
    </div>
  </footer>
</body>
</html>
`;
}

function routeCard(route, prefix) {
  return `<article class="card" data-route-id="${escapeHtml(route.id)}">
  <h2><a href="${prefix}routes/${escapeHtml(route.id)}.html">${escapeHtml(route.name)}</a></h2>
  <p class="meta">${route.stops.length} published stops</p>
  <ol class="stops">
    ${route.stops.map((stop) => `<li>${escapeHtml(stop)}</li>`).join("\n    ")}
  </ol>
  ${route.return_note ? `<p class="note">${escapeHtml(route.return_note)}.</p>` : ""}
</article>`;
}

function destinationCard(destination, prefix) {
  return `<article class="card" data-destination-id="${escapeHtml(destination.id)}">
  <h2><a href="${prefix}destinations/${escapeHtml(destination.id)}.html">${escapeHtml(destination.name)}</a></h2>
  <p class="meta">${escapeHtml(destination.area)} · ${destination.themes.map(escapeHtml).join(", ")}</p>
  <p>${escapeHtml(destination.summary)}</p>
  <p class="meta">${destination.fees.map((fee) => `${escapeHtml(fee.label)}: ${escapeHtml(feeStatus(fee))}`).join("<br>")}</p>
</article>`;
}

function indexPage() {
  const routeItems = routesFile.routes.map((route) => routeCard(route, "")).join("\n");
  const destinationItems = destinationsFile.destinations.map((destination) => destinationCard(destination, "")).join("\n");
  return page("Home", `<section class="hero">
  <h1>Kathmandu Valley routes and heritage places</h1>
  <p>Search the eight published Sajha short routes and seven curated heritage destinations. The full directory is readable without JavaScript.</p>
  <p class="note">Route listings show published stop order only. They do not establish schedules, fares, travel times, live tracking or confirmed transfers.</p>
</section>
<section>
  <h2>Route search</h2>
  <p class="note">The forms below are enhanced with JavaScript. The directory beneath them works without it.</p>
  <div class="forms">
    <form data-route-stop-form>
      <label>Find a stop <input name="stop" autocomplete="off" placeholder="e.g. Ratnapark"></label>
      <button type="submit">Find stop</button>
    </form>
    <form data-route-compare-form>
      <label>Origin <input name="origin" autocomplete="off" placeholder="e.g. Ratnapark"></label>
      <label>Destination <input name="destination" autocomplete="off" placeholder="e.g. Tribhuvan International Airport"></label>
      <button type="submit">Compare</button>
    </form>
  </div>
  <div data-route-results aria-live="polite"></div>
</section>
<section>
  <h2>Destination search</h2>
  <form data-destination-form>
    <label>Name or keyword <input name="query" autocomplete="off" placeholder="e.g. museum"></label>
    <label>Area <input name="area" autocomplete="off" placeholder="e.g. Lalitpur"></label>
    <label>Theme <input name="theme" autocomplete="off" placeholder="e.g. buddhist"></label>
    <button type="submit">Search destinations</button>
  </form>
  <div data-destination-results aria-live="polite"></div>
</section>
<section>
  <h2>Route directory</h2>
  ${routeItems}
</section>
<section>
  <h2>Destination directory</h2>
  ${destinationItems}
</section>`, "");
}

function routesIndexPage() {
  return page("Routes", `<h1>Published routes</h1>
<p>These are the eight short routes in the curated release. Stop order is reproduced from the cited Sajha Yatayat page.</p>
${routesFile.routes.map((route) => routeCard(route, "../")).join("\n")}`, "../");
}

function routePage(route) {
  return page(route.name, `<p class="eyebrow"><a href="../routes/index.html">Routes</a></p>
<h1>${escapeHtml(route.name)}</h1>
<p class="meta">${route.stops.length} published stops · Source: ${sourceLink(route.source_id || "sajha-short-routes")}</p>
<ol class="stops detail">
  ${route.stops.map((stop) => `<li>${escapeHtml(stop)}</li>`).join("\n  ")}
</ol>
${route.return_note ? `<p class="note">${escapeHtml(route.return_note)}.</p>` : ""}
${route.notes ? `<p class="note">${escapeHtml(route.notes)}</p>` : ""}
<h2>Limits</h2>
<ul>
  <li>This is the published stop order, not a timetable.</li>
  <li>No schedule, frequency, fare, travel time or live tracking is confirmed.</li>
  <li>Reverse service is not inferred unless the source lists it.</li>
</ul>`, "../");
}

function destinationPage(destination) {
  const fees = destination.fees.map((fee) => {
    const reports = fee.reports.map((report) => {
      const source = sourceById.get(report.source_id);
      const effective = report.effective_date ? ` Effective ${escapeHtml(report.effective_date)}.` : "";
      const amounts = report.amounts.map((amount) => `<li>${escapeHtml(categoryLabels[amount.category] || amount.category)}: ${escapeHtml(formatAmount(amount))}</li>`).join("\n        ");
      return `<div class="report">
      <p class="meta">${source ? `<a href="${escapeHtml(source.url)}">${escapeHtml(source.publisher)}</a>` : escapeHtml(report.source_id)}.${effective}</p>
      <ul>
        ${amounts}
      </ul>
    </div>`;
    }).join("\n");
    return `<section class="fee" data-fee-status="${escapeHtml(fee.status)}">
  <h3>${escapeHtml(fee.label)}</h3>
  <p><strong>${escapeHtml(feeStatus(fee))}</strong></p>
  ${reports}
  ${fee.notes ? `<p class="note">${escapeHtml(fee.notes)}</p>` : ""}
</section>`;
  }).join("\n");
  const notes = (destination.visitor_notes || []).map((note) => `<li>${escapeHtml(note)}</li>`).join("\n");
  const sourceItems = destination.source_ids.map((sourceId) => {
    const source = sourceById.get(sourceId);
    return source ? `<li><a href="${escapeHtml(source.url)}">${escapeHtml(source.publisher)}: ${escapeHtml(source.title)}</a>${source.source_date ? ` (source date ${escapeHtml(source.source_date)})` : ""}</li>` : `<li>${escapeHtml(sourceId)}</li>`;
  }).join("\n");
  return page(destination.name, `<p class="eyebrow"><a href="../destinations/index.html">Destinations</a></p>
<h1>${escapeHtml(destination.name)}</h1>
<p class="meta">${escapeHtml(destination.area)} · ${destination.themes.map(escapeHtml).join(", ")}</p>
<p>${escapeHtml(destination.summary)}</p>
<h2>Entry fees</h2>
<p class="note">These are reported amounts, not live prices. Conflicting and unverified records are labeled.</p>
${fees}
<h2>Visitor notes</h2>
<ul>
  ${notes}
</ul>
<h2>Sources</h2>
<ul>
  ${sourceItems}
</ul>
<h2>Limits</h2>
<ul>
  <li>No opening hours, accessibility guarantee or ticket availability is confirmed by this record.</li>
  <li>No live fee, booking or payment service is provided.</li>
  <li>Confirm current fees and access rules before travel.</li>
</ul>`, "../");
}

function destinationsIndexPage() {
  return page("Destinations", `<h1>Heritage destinations</h1>
<p>Seven curated places in the Kathmandu Valley. Fees are separated by ticket type and source.</p>
${destinationsFile.destinations.map((destination) => destinationCard(destination, "../")).join("\n")}`, "../");
}

function aboutPage() {
  const sourceItems = sources.map((source) => `<li><a href="${escapeHtml(source.url)}">${escapeHtml(source.publisher)}: ${escapeHtml(source.title)}</a>${source.source_date ? ` (source date ${escapeHtml(source.source_date)})` : ""}<br><span class="meta">${escapeHtml(source.scope)}</span></li>`).join("\n");
  return page("About", `<h1>About this release</h1>
<p>This is a static reference release for eight published Sajha short routes and seven Kathmandu Valley heritage destinations. It is built from source-linked records and does not provide live data.</p>
<h2>What it does</h2>
<ul>
  <li>Shows the published stop order for each route.</li>
  <li>Compares two stops and states whether one published route lists them in order, lists the reverse, or does not connect them.</li>
  <li>Searches destination records and shows separately sourced fee reports.</li>
  <li>Preserves conflicts and uncertainty instead of choosing an unsupported amount.</li>
</ul>
<h2>What it does not do</h2>
<ul>
  <li>No schedules, frequencies, fares, travel times, live tracking or confirmed transfers.</li>
  <li>No AI inference, API keys, visitor accounts, booking or payment.</li>
  <li>No claim that a listed stop order means a bus is currently running.</li>
</ul>
<h2>Sources</h2>
<ul>
  ${sourceItems}
</ul>
<h2>Data policy</h2>
<p>A source date is recorded only when the source exposes one. Otherwise the retrieval date is stored. Fee records keep separate reports when sources disagree.</p>`, "");
}

function generatedModule() {
  const catalog = {
    meta: {
      schema_version: 1,
      generated_from: ["data/routes.json", "data/destinations.json", "data/sources.json"],
      source_retrieved_date: routesFile.retrieved_date,
      route_count: routesFile.routes.length,
      destination_count: destinationsFile.destinations.length,
    },
    routes: routesFile.routes.map((route) => ({ ...route, source_id: route.source_id || routesFile.source_id })),
    stopAliases: routesFile.stop_aliases || {},
    destinations: destinationsFile.destinations,
    sources,
  };
  return `export const catalog = Object.freeze(${JSON.stringify(catalog, null, 2)});

export const routes = catalog.routes;
export const destinations = catalog.destinations;
export const sources = catalog.sources;
export const stopAliases = catalog.stopAliases;
`;
}

validate();
if (errors.length > 0) {
  for (const message of errors) {
    console.error(`ERROR: ${message}`);
  }
  process.exit(1);
}

const outputs = new Map();
outputs.set(path.join(siteDir, "scripts", "catalog-data.js"), generatedModule());
outputs.set(path.join(siteDir, "index.html"), indexPage());
outputs.set(path.join(siteDir, "about.html"), aboutPage());
outputs.set(path.join(siteDir, "routes", "index.html"), routesIndexPage());
outputs.set(path.join(siteDir, "destinations", "index.html"), destinationsIndexPage());
for (const route of routesFile.routes) {
  outputs.set(path.join(siteDir, "routes", `${route.id}.html`), routePage(route));
}
for (const destination of destinationsFile.destinations) {
  outputs.set(path.join(siteDir, "destinations", `${destination.id}.html`), destinationPage(destination));
}

if (checkOnly) {
  const differences = [];
  for (const [filePath, content] of outputs) {
    if (!existsSync(filePath)) {
      differences.push(`missing ${path.relative(siteDir, filePath)}`);
      continue;
    }
    if (readFileSync(filePath, "utf8") !== content) {
      differences.push(`stale ${path.relative(siteDir, filePath)}`);
    }
  }
  if (differences.length > 0) {
    for (const difference of differences) {
      console.error(`ERROR: ${difference}`);
    }
    console.error("Run node scripts/generate_catalog.mjs to regenerate.");
    process.exit(1);
  }
  console.log(`Catalog check passed: ${routesFile.routes.length} routes, ${destinationsFile.destinations.length} destinations, ${sources.length} sources, ${outputs.size} generated files.`);
} else {
  for (const [filePath, content] of outputs) {
    mkdirSync(path.dirname(filePath), { recursive: true });
    writeFileSync(filePath, content);
  }
  console.log(`Generated ${outputs.size} files from ${routesFile.routes.length} routes, ${destinationsFile.destinations.length} destinations and ${sources.length} sources.`);
}
