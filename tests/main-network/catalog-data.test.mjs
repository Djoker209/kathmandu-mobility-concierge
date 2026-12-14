import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { catalog } from "../../apps/mobility-concierge/scripts/catalog-data.js";

const testDir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(testDir, "../..");
const siteDir = path.join(root, "apps", "mobility-concierge");

function json(relativePath) {
  return JSON.parse(readFileSync(path.join(siteDir, relativePath), "utf8"));
}

const expectedStops = {
  r1: ["Lagankhel", "Kumari Pati", "Jawalakhel", "Pulchowk", "Harihar Bhawan", "Kupandol", "Tripureshwor", "NAC", "Jamal", "Lainchaur", "Lazimpat", "Panipokhari", "President's Residence", "Teaching Hospital", "Narayan Gopal Chowk", "Basundhara", "Samakhusi", "Gongabu", "Gongabu Bus Park"],
  r2: ["Lagankhel", "Kumaripati", "Jawalakhel", "Pulchowk", "Harihar Bhawan", "Kupandol", "Tripureshwor", "NAC", "Jamal", "Lainchaur", "Lazimpat", "Panipokhari", "President's Residence", "Teaching Hospital", "Narayan Gopal Chowk", "Gangalal Hospital", "Neuro Hospital", "Golfutar", "Telecom Chowk", "Hattigauda", "Chapali", "Deuba Chowk", "Budhanilkantha"],
  r3: ["Godawari", "Taukhel", "Handegaun", "Badegaun", "Harisiddhi", "Hattiban", "Khumaltar", "Satdobato", "Lagankhel", "Kumaripati", "Jawalakhel", "Pulchowk", "Harihar Bhawan", "Kupandol", "Tripureshwor", "NAC", "Ratnapark"],
  r4: ["Lamatar", "Dungin", "Lubhu", "School Chowk", "Sanagaun", "Kamalpokhari", "Imadol Krishna Mandir", "Ratamakai Chowk", "Kist Hospital", "Gwarko", "Satdobato", "Lagankhel", "Jawalakhel", "Pulchowk", "Harihar Bhawan", "Kupandol", "Tripureshwor", "NAC", "Jamal", "Lazimpat", "Lainchaur", "Ratnapark"],
  r5: ["Thankot", "Tribhuvan Park", "Checkpost", "Satungal", "Naikap", "Dui Adda", "Kalanki", "Kalanki Mandir", "Ravibhawan", "Saltimod", "Kalimati", "Tek", "Vipreshwar", "N.A.Bh", "Ratnapark", "Singha Durbar", "Maitighar", "Bijuli Bazar", "Naya Baneshwar", "Tinkun", "Sinamangal", "Tribhuvan International Airport"],
  r6: ["Thankot", "Tribhuvan Park", "Checkpost", "Satungal", "Naikap", "Kalanki", "Bafal", "Sitapaila", "Swayambhu", "Banashthali", "Balaju", "Gokarna Bus Park", "Samakhusi", "Basundhara", "Narayan Gopal Chowk", "Gangalal Hospital", "Neuro Hospital", "Golfutar", "Hattigauda", "Deuba Chowk", "Budhanilkantha"],
  r7: ["Lele", "Tikabhairav", "Takhal", "Pyanggaun", "Thecho", "Sunakothi", "Dholahiti", "Khumaltar", "Chapagaun Dobato", "Lagankhel", "Kumaripati", "Jawalakhel", "Pulchowk", "Harihar Bhawan", "Kupandol", "Tripureshwor", "NAC", "Jamal"],
  r8: ["Bungamati", "Bhaisepati", "Nakkhu", "Ekantakuna", "Lagankhel", "Jawalakhel", "Pulchowk", "Kupandol", "Thapathali", "Singha Durbar", "Bhadrakali", "NAC", "Jamal"],
};

test("catalog has exactly eight routes with the reviewed stop sequences", () => {
  const routes = json("data/routes.json");
  assert.equal(routes.routes.length, 8);
  assert.deepEqual(routes.routes.map((route) => route.id), Object.keys(expectedStops));
  for (const route of routes.routes) {
    assert.deepEqual(route.stops, expectedStops[route.id]);
    assert.equal(route.stop_count, expectedStops[route.id].length);
    assert.equal(new Set(route.stops).size, route.stops.length);
  }
  assert.deepEqual(catalog.routes.map((route) => route.id), Object.keys(expectedStops));
});

test("catalog has exactly seven destinations and seven cited sources", () => {
  const destinations = json("data/destinations.json");
  const sources = json("data/sources.json");
  assert.equal(destinations.destinations.length, 7);
  assert.deepEqual(destinations.destinations.map((destination) => destination.id), [
    "kathmandu-durbar-square",
    "patan-durbar-square",
    "bhaktapur-durbar-square",
    "swayambhunath",
    "boudhanath",
    "pashupatinath",
    "changu-narayan",
  ]);
  assert.equal(sources.sources.length, 7);
  assert.deepEqual(sources.sources.map((source) => source.id), [
    "sajha-short-routes",
    "ntb-heritage-fees",
    "patan-museum-fees",
    "bhaktapur-entry-fee",
    "pashupati-official",
    "changu-entry-fee-report",
    "unesco-kathmandu-valley",
  ]);
  for (const source of sources.sources) {
    assert.match(source.url, /^https?:\/\//);
    assert.equal(typeof source.retrieved_date, "string");
    assert.ok([
      "official_operator",
      "government_aggregator",
      "official_site",
      "municipal_government",
      "secondary_reporting",
      "international_heritage_body",
    ].includes(source.authority_level), `${source.id} has an invalid authority level`);
    assert.ok(Array.isArray(source.supports) && source.supports.length > 0, `${source.id} lacks supported claims`);
    assert.ok(source.supports.every((claim) => typeof claim === "string" && claim.trim()), `${source.id} has an empty supported claim`);
  }
});

test("fee records keep sources, statuses and effective dates", () => {
  const destinations = json("data/destinations.json").destinations;
  const byId = new Map(destinations.map((destination) => [destination.id, destination]));
  assert.equal(byId.get("bhaktapur-durbar-square").fees[0].reports.length, 2);
  assert.equal(byId.get("bhaktapur-durbar-square").fees[0].reports[0].effective_date, "2025-07-17");
  assert.equal(byId.get("patan-durbar-square").fees.length, 2);
  assert.equal(byId.get("patan-durbar-square").fees[1].reports[0].effective_date, "2025-09-17");
  assert.equal(byId.get("changu-narayan").fees[0].status, "conflicting");
  assert.equal(byId.get("pashupatinath").fees[0].status, "reported");
  assert.equal(byId.get("swayambhunath").fees[0].reports[0].source_id, "ntb-heritage-fees");
  for (const destination of destinations) {
    for (const fee of destination.fees) {
      assert.ok(["verified", "reported", "combined_with_museum", "conflicting", "unknown"].includes(fee.status));
      for (const report of fee.reports) {
        assert.ok(report.amounts.length > 0);
        for (const amount of report.amounts) {
          if (amount.amount !== null) {
            assert.ok(Number.isInteger(amount.amount));
            assert.ok(amount.amount >= 0);
          }
          assert.equal(amount.currency, "NPR");
        }
      }
    }
  }
});

test("Patan combined Nepali fee is unknown while museum fees remain separate", () => {
  const destinations = json("data/destinations.json").destinations;
  const patan = destinations.find((destination) => destination.id === "patan-durbar-square");
  const combined = patan.fees.find((fee) => fee.kind === "heritage_site_entry");
  const museum = patan.fees.find((fee) => fee.kind === "museum_entry");
  const combinedNepali = combined.reports[0].amounts.find((amount) => amount.category === "nepali");
  const museumNepali = museum.reports[0].amounts.find((amount) => amount.category === "nepali");
  assert.equal(combinedNepali.amount, null);
  assert.equal(museumNepali.amount, 30);
  assert.equal(combined.status, "combined_with_museum");
  assert.equal(museum.status, "verified");
});

test("Changu preserves NTB and secondary 2025 fee reports", () => {
  const destinations = json("data/destinations.json").destinations;
  const changu = destinations.find((destination) => destination.id === "changu-narayan");
  const [ntb, secondary] = changu.fees[0].reports;
  assert.equal(changu.fees[0].status, "conflicting");
  assert.equal(ntb.source_id, "ntb-heritage-fees");
  assert.equal(secondary.source_id, "changu-entry-fee-report");
  assert.equal(secondary.amounts.find((amount) => amount.category === "foreign_national").amount, 400);
  assert.equal(secondary.amounts.find((amount) => amount.category === "saarc_national").amount, 300);
  assert.ok(changu.source_ids.includes("changu-entry-fee-report"));
});

test("Pashupati records official visitor rules and reported entry amounts", () => {
  const destinations = json("data/destinations.json").destinations;
  const sources = json("data/sources.json").sources;
  const pashupati = destinations.find((destination) => destination.id === "pashupatinath");
  const official = sources.find((source) => source.id === "pashupati-official");
  assert.equal(pashupati.fees[0].status, "reported");
  assert.equal(official.url, "https://pashupati.gov.np/");
  assert.equal(official.authority_level, "official_site");
  assert.ok(official.supports.some((claim) => claim.includes("main-sanctum")));
  assert.ok(pashupati.visitor_notes.some((note) => note.includes("main sanctum")));
  assert.ok(pashupati.visitor_notes.some((note) => note.includes("puja rates")));
});

test("destination source references resolve to recorded sources", () => {
  const destinations = json("data/destinations.json").destinations;
  const sourceIds = new Set(json("data/sources.json").sources.map((source) => source.id));
  for (const destination of destinations) {
    for (const sourceId of destination.source_ids) {
      assert.ok(sourceIds.has(sourceId), `${destination.id} references missing source ${sourceId}`);
    }
    for (const fee of destination.fees) {
      for (const report of fee.reports) {
        assert.ok(sourceIds.has(report.source_id), `${destination.id} fee references missing source ${report.source_id}`);
      }
    }
  }
});

test("unknown amounts render as Unknown, never Free or NPR 0", () => {
  const page = readFileSync(path.join(siteDir, "destinations", "patan-durbar-square.html"), "utf8");
  assert.match(page, /Nepali nationals: Unknown/);
  assert.doesNotMatch(page, /Nepali nationals: Free/);
  assert.doesNotMatch(page, /Nepali nationals: NPR 0/);
});

test("generated catalog module is current with the JSON sources", () => {
  const routes = json("data/routes.json");
  const destinations = json("data/destinations.json");
  const sources = json("data/sources.json");
  assert.deepEqual(catalog.routes, routes.routes.map((route) => ({
    ...route,
    source_id: route.source_id || routes.source_id,
  })));
  assert.deepEqual(catalog.destinations, destinations.destinations);
  assert.deepEqual(catalog.sources, sources.sources);
  assert.deepEqual(catalog.stopAliases, routes.stop_aliases);
});

test("static directory pages contain every route stop and destination without JavaScript", () => {
  const index = readFileSync(path.join(siteDir, "index.html"), "utf8");
  const withoutScripts = index.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "");
  const routesIndex = readFileSync(path.join(siteDir, "routes", "index.html"), "utf8");
  const destinationsIndex = readFileSync(path.join(siteDir, "destinations", "index.html"), "utf8");
  const escape = (value) => String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");
  for (const route of json("data/routes.json").routes) {
    for (const stop of route.stops) {
      assert.ok(withoutScripts.includes(escape(stop)), `${route.id} index is missing ${stop}`);
      assert.ok(routesIndex.includes(escape(stop)), `${route.id} route index is missing ${stop}`);
    }
    const routePage = readFileSync(path.join(siteDir, "routes", `${route.id}.html`), "utf8");
    for (const stop of route.stops) {
      assert.ok(routePage.includes(escape(stop)), `${route.id} page is missing ${stop}`);
    }
  }
  for (const destination of json("data/destinations.json").destinations) {
    assert.ok(withoutScripts.includes(escape(destination.name)));
    assert.ok(destinationsIndex.includes(escape(destination.name)));
    const page = readFileSync(path.join(siteDir, "destinations", `${destination.id}.html`), "utf8");
    assert.ok(page.includes(escape(destination.name)));
    assert.ok(page.includes(escape(destination.summary)));
  }
});

test("generated internal links point to files that exist", () => {
  const pages = [
    "index.html",
    "about.html",
    "routes/index.html",
    "destinations/index.html",
    ...json("data/routes.json").routes.map((route) => `routes/${route.id}.html`),
    ...json("data/destinations.json").destinations.map((destination) => `destinations/${destination.id}.html`),
  ];
  for (const page of pages) {
    const pagePath = path.join(siteDir, page);
    const text = readFileSync(pagePath, "utf8");
    for (const match of text.matchAll(/(?:href|src)="([^"]+)"/g)) {
      const target = match[1].split("#")[0];
      if (!target || /^(https?:|mailto:|data:)/.test(target)) {
        continue;
      }
      const resolved = target.startsWith("/")
        ? path.join(siteDir, target)
        : path.resolve(path.dirname(pagePath), target);
      assert.ok(existsSync(resolved), `${page} links to missing ${target}`);
    }
  }
});

test("static pages and page script do not boot the AI runtime", () => {
  const files = [
    "index.html",
    "about.html",
    "routes/index.html",
    "destinations/index.html",
    "scripts/app.js",
  ];
  for (const file of files) {
    const text = readFileSync(path.join(siteDir, file), "utf8");
    assert.doesNotMatch(text, /agent-runner|api\.otari|byok|groq|render_cruse|runtime\/generated/i, file);
    assert.doesNotMatch(text, /\bfetch\s*\(/i, file);
  }
});
