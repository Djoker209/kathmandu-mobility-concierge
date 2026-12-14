import test from "node:test";
import assert from "node:assert/strict";

import { catalog } from "../../apps/mobility-concierge/scripts/catalog-data.js";
import {
  ROUTE_CLASSIFICATIONS,
  searchRoutes,
  searchDestinations,
  getRouteDetails,
  getDestinationDetails,
  validateRouteInput,
  validateDestinationInput,
  normalizePlace,
} from "../../apps/mobility-concierge/scripts/route-engine.js";

test("stop lookup returns every route that publishes the stop", () => {
  const result = searchRoutes(catalog, { stop: "Ratnapark" });
  assert.equal(result.ok, true);
  assert.equal(result.mode, "stop");
  assert.deepEqual(result.routes.map((route) => route.route_id), ["r3", "r4", "r5"]);
  assert.equal(result.routes.find((route) => route.route_id === "r5").position, 15);
  assert.match(result.claim, /published route/);
});

test("stop aliases normalize published spelling variants", () => {
  const result = searchRoutes(catalog, { stop: "Budanilkantha" });
  assert.equal(result.ok, true);
  assert.deepEqual(result.routes.map((route) => route.route_id), ["r2", "r6"]);
  assert.equal(result.routes[0].stop, "Budhanilkantha");
  assert.equal(result.routes[0].position, 23);
  assert.equal(result.routes[1].position, 21);
});

test("a destination name that is not a route stop returns destination matches", () => {
  const result = searchRoutes(catalog, { stop: "Swayambhunath" });
  assert.equal(result.ok, true);
  assert.equal(result.mode, "stop");
  assert.equal(result.routes.length, 0);
  assert.equal(result.destination_matches[0].id, "swayambhunath");
  assert.match(result.claim, /Not in the curated stop data/);
});

test("listed order is reported without schedule or travel-time claims", () => {
  const result = searchRoutes(catalog, {
    origin: "Ratnapark",
    destination: "Tribhuvan International Airport",
  });
  assert.equal(result.ok, true);
  assert.equal(result.classification, ROUTE_CLASSIFICATIONS.LISTED);
  assert.equal(result.routes.length, 1);
  assert.equal(result.routes[0].route_id, "r5");
  assert.equal(result.routes[0].origin_position, 15);
  assert.equal(result.routes[0].destination_position, 22);
  assert.match(result.claim, /published stop order only/);
  assert.doesNotMatch(result.claim, /minutes|km|departs at/i);
});

test("reverse-listed order is explicitly not treated as verified reverse service", () => {
  const result = searchRoutes(catalog, {
    origin: "Tribhuvan International Airport",
    destination: "Ratnapark",
  });
  assert.equal(result.ok, true);
  assert.equal(result.classification, ROUTE_CLASSIFICATIONS.REVERSE);
  assert.equal(result.routes[0].route_id, "r5");
  assert.match(result.claim, /Reverse service is not verified/);
});

test("different routes preserve shared-stop candidates without confirming transfers", () => {
  const result = searchRoutes(catalog, {
    origin: "Gongabu Bus Park",
    destination: "Budhanilkantha",
  });
  assert.equal(result.ok, true);
  assert.equal(result.classification, ROUTE_CLASSIFICATIONS.DIFFERENT);
  assert.equal(result.routes.length, 0);
  assert.deepEqual(result.origin_route_ids, ["r1"]);
  assert.deepEqual(result.destination_route_ids, ["r2", "r6"]);
  assert.ok(result.transfer_candidates.some((candidate) => candidate.stop === "Samakhusi"));
  assert.ok(result.transfer_candidates.every((candidate) => candidate.transfer_verified === false));
  assert.match(result.claim, /not confirmed transfer points/);
});

test("two known destinations with no route record are destination-only", () => {
  const result = searchRoutes(catalog, {
    origin: "Swayambhunath",
    destination: "Boudhanath",
  });
  assert.equal(result.ok, true);
  assert.equal(result.classification, ROUTE_CLASSIFICATIONS.DESTINATION_ONLY);
  assert.equal(result.destination.id, "boudhanath");
  assert.match(result.claim, /no curated route connects/);
});

test("a destination origin with a route-stop destination is explicitly unsupported", () => {
  const result = searchRoutes(catalog, { origin: "Swayambhunath", destination: "Ratnapark" });
  assert.equal(result.ok, true);
  assert.equal(result.classification, ROUTE_CLASSIFICATIONS.UNKNOWN);
  assert.equal(result.unsupported, true);
  assert.equal(result.destination, null);
  assert.equal(result.routes.length, 0);
  assert.match(result.claim, /static route data cannot classify it/);
});

test("a stop origin with a stop destination remains a route comparison", () => {
  const result = searchRoutes(catalog, { origin: "Swayambhu", destination: "Ratnapark" });
  assert.equal(result.ok, true);
  assert.equal(result.classification, ROUTE_CLASSIFICATIONS.DIFFERENT);
  assert.deepEqual(result.origin_route_ids, ["r6"]);
  assert.deepEqual(result.destination_route_ids, ["r3", "r4", "r5"]);
  assert.equal(result.destination, undefined);
});

test("a stop origin with a destination destination keeps the requested destination record", () => {
  const result = searchRoutes(catalog, { origin: "Ratnapark", destination: "Swayambhunath" });
  assert.equal(result.ok, true);
  assert.equal(result.classification, ROUTE_CLASSIFICATIONS.DESTINATION_ONLY);
  assert.equal(result.destination.id, "swayambhunath");
  assert.equal(result.routes.length, 0);
});

test("destination name to stop alias for the same place is refused", () => {
  const result = searchRoutes(catalog, { origin: "Swayambhunath", destination: "Swayambhu" });
  assert.equal(result.ok, false);
  assert.match(result.reason, /same stop or place/);
});

test("stop alias to destination name for the same place is refused", () => {
  const result = searchRoutes(catalog, { origin: "Swayambhu", destination: "Swayambhunath" });
  assert.equal(result.ok, false);
  assert.match(result.reason, /same stop or place/);
});

test("mixed listed and reverse routes retain individual classifications", () => {
  const result = searchRoutes(catalog, { origin: "Lainchaur", destination: "Lazimpat" });
  assert.equal(result.ok, true);
  assert.equal(result.classification, ROUTE_CLASSIFICATIONS.LISTED);
  assert.deepEqual(result.routes.map((route) => route.route_id), ["r1", "r2"]);
  assert.deepEqual(result.reverse_routes.map((route) => route.route_id), ["r4"]);
  assert.deepEqual(result.reverse_route_ids, ["r4"]);
  assert.ok(result.routes.every((route) => route.classification === ROUTE_CLASSIFICATIONS.LISTED));
  assert.ok(result.reverse_routes.every((route) => route.classification === ROUTE_CLASSIFICATIONS.REVERSE));
  assert.doesNotMatch(result.routes.map((route) => route.route_id).join(","), /r4/);
  assert.match(result.claim, /reverse service is not verified/i);
});

test("a normal listed-order query keeps listed evidence", () => {
  const result = searchRoutes(catalog, { origin: "Lagankhel", destination: "Gongabu Bus Park" });
  assert.equal(result.ok, true);
  assert.equal(result.classification, ROUTE_CLASSIFICATIONS.LISTED);
  assert.deepEqual(result.routes.map((route) => route.route_id), ["r1"]);
  assert.equal(result.routes[0].origin_position, 1);
  assert.equal(result.routes[0].destination_position, 19);
  assert.equal(result.reverse_routes.length, 0);
});

test("a normal reverse-listed query keeps reverse evidence", () => {
  const result = searchRoutes(catalog, { origin: "Gongabu Bus Park", destination: "Lagankhel" });
  assert.equal(result.ok, true);
  assert.equal(result.classification, ROUTE_CLASSIFICATIONS.REVERSE);
  assert.deepEqual(result.routes.map((route) => route.route_id), ["r1"]);
  assert.equal(result.routes[0].classification, ROUTE_CLASSIFICATIONS.REVERSE);
  assert.match(result.claim, /Reverse service is not verified/);
});

test("a single-stop lookup with one route uses singular wording", () => {
  const result = searchRoutes(catalog, { stop: "Gongabu Bus Park" });
  assert.equal(result.ok, true);
  assert.deepEqual(result.routes.map((route) => route.route_id), ["r1"]);
  assert.match(result.claim, /^1 published route lists this stop\./);
});

test("a single-stop lookup with multiple routes uses plural wording", () => {
  const result = searchRoutes(catalog, { stop: "Ratnapark" });
  assert.equal(result.ok, true);
  assert.deepEqual(result.routes.map((route) => route.route_id), ["r3", "r4", "r5"]);
  assert.match(result.claim, /^3 published routes list this stop\./);
});

test("unknown names are reported as unknown rather than guessed", () => {
  const result = searchRoutes(catalog, { origin: "Nowhere", destination: "Ratnapark" });
  assert.equal(result.ok, true);
  assert.equal(result.classification, ROUTE_CLASSIFICATIONS.UNKNOWN);
  assert.deepEqual(result.unknown_places, ["Nowhere"]);
  assert.match(result.claim, /No route, schedule, fare, travel time or transfer is confirmed/);
});

test("origin and destination that resolve to the same stop are refused", () => {
  const result = searchRoutes(catalog, { origin: "Ratna Park", destination: "Ratnapark" });
  assert.equal(result.ok, false);
  assert.match(result.reason, /same stop/);
});

test("route input validation rejects mixed and incomplete modes", () => {
  assert.equal(validateRouteInput({ stop: "Ratnapark", origin: "Jamal" }).ok, false);
  assert.equal(validateRouteInput({ stop: "Ratnapark" }).ok, true);
  assert.equal(validateRouteInput({ origin: "Ratnapark" }).ok, false);
  assert.equal(validateRouteInput({ origin: "Ratnapark", destination: "Jamal" }).ok, true);
  assert.equal(validateRouteInput({ origin: "Ratnapark", destination: "Jamal", extra: true }).ok, false);
  assert.equal(validateRouteInput({ stop: "" }).ok, false);
});

test("destination search filters by query, area and theme", () => {
  const museum = searchDestinations(catalog, { query: "museum" });
  assert.equal(museum.ok, true);
  assert.equal(museum.count, 2);
  assert.deepEqual(museum.destinations.map((destination) => destination.id), [
    "kathmandu-durbar-square",
    "patan-durbar-square",
  ]);

  const lalitpur = searchDestinations(catalog, { area: "Lalitpur" });
  assert.equal(lalitpur.count, 1);
  assert.equal(lalitpur.destinations[0].id, "patan-durbar-square");

  const buddhist = searchDestinations(catalog, { theme: "buddhist" });
  assert.deepEqual(buddhist.destinations.map((destination) => destination.id), [
    "swayambhunath",
    "boudhanath",
  ]);

  assert.equal(searchDestinations(catalog, {}).ok, false);
  assert.equal(validateDestinationInput({ query: "stupa", extra: 1 }).ok, false);
});

test("route details expose the ordered stops and cited source", () => {
  const result = getRouteDetails(catalog, "r5");
  assert.equal(result.ok, true);
  assert.equal(result.route.stops.length, 22);
  assert.equal(result.route.stops[0], "Thankot");
  assert.equal(result.route.stops.at(-1), "Tribhuvan International Airport");
  assert.equal(result.route.source.id, "sajha-short-routes");
  assert.match(result.route.source.url, /sajhayatayat/);
  assert.equal(getRouteDetails(catalog, "no-such-route").ok, false);
});

test("Bhaktapur details preserve both conflicting fee reports", () => {
  const result = getDestinationDetails(catalog, "bhaktapur-durbar-square");
  assert.equal(result.ok, true);
  assert.equal(result.destination.fees[0].status, "conflicting");
  assert.equal(result.destination.fees[0].reports.length, 2);
  assert.equal(result.destination.fees[0].reports[0].amounts[0].amount, 2000);
  assert.equal(result.destination.fees[0].reports[1].amounts[0].amount, 1800);
  assert.ok(result.destination.sources.some((source) => source.id === "bhaktapur-entry-fee"));
  assert.equal(getDestinationDetails(catalog, "no-such-place").ok, false);
});

test("Patan museum and Patan Durbar Square fees remain separate", () => {
  const result = getDestinationDetails(catalog, "patan-durbar-square");
  const kinds = result.destination.fees.map((fee) => fee.kind);
  assert.deepEqual(kinds, ["heritage_site_entry", "museum_entry"]);
  assert.equal(result.destination.fees[0].status, "combined_with_museum");
  assert.equal(result.destination.fees[1].status, "verified");
  assert.equal(result.destination.fees[1].reports[0].effective_date, "2025-09-17");
});

test("normalization is stable for case, punctuation and apostrophes", () => {
  assert.equal(normalizePlace("  President’s   Residence "), "president's residence");
  assert.equal(normalizePlace("N.A.Bh"), "n a bh");
  assert.equal(normalizePlace("Ratna-Park"), "ratna park");
});
