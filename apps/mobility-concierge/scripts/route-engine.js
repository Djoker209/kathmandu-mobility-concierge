export const ROUTE_CLASSIFICATIONS = Object.freeze({
  LISTED: "same_route_listed_order",
  REVERSE: "same_route_reverse_listed",
  DIFFERENT: "different_routes",
  DESTINATION_ONLY: "destination_only",
  UNKNOWN: "unknown",
});

const ROUTE_KEYS = new Set(["stop", "origin", "destination"]);
const DESTINATION_KEYS = new Set(["query", "area", "theme"]);
const MAX_QUERY_LENGTH = 120;

export function normalizePlace(value) {
  return String(value ?? "")
    .normalize("NFKC")
    .trim()
    .toLowerCase()
    .replace(/[’']/g, "'")
    .replace(/[^a-z0-9']+/g, " ")
    .trim();
}

function cleanText(value) {
  return String(value ?? "").trim();
}

function validText(value) {
  return typeof value === "string" && value.trim().length > 0 && value.trim().length <= MAX_QUERY_LENGTH;
}

function error(reason) {
  return { ok: false, reason };
}

function unique(values) {
  return [...new Set(values)];
}

function sourceFor(sources, sourceId) {
  return (sources || []).find((source) => source.id === sourceId) || null;
}

function sourceList(sources, sourceIds) {
  return unique(sourceIds || [])
    .map((sourceId) => sourceFor(sources, sourceId))
    .filter(Boolean);
}

export function validateRouteInput(args) {
  if (args === null || typeof args !== "object" || Array.isArray(args)) {
    return error("Route search needs an object with stop, or origin and destination.");
  }
  for (const key of Object.keys(args)) {
    if (!ROUTE_KEYS.has(key)) {
      return error(`Unknown route search field: ${key}.`);
    }
  }
  const hasStop = Object.hasOwn(args, "stop");
  const hasOrigin = Object.hasOwn(args, "origin");
  const hasDestination = Object.hasOwn(args, "destination");
  if (hasStop && (hasOrigin || hasDestination)) {
    return error("Use either stop, or origin and destination, not both modes.");
  }
  if (hasStop) {
    if (!validText(args.stop)) {
      return error("stop must be a non-empty name of at most 120 characters.");
    }
    return { ok: true, mode: "stop" };
  }
  if (!hasOrigin || !hasDestination) {
    return error("Provide stop, or provide both origin and destination.");
  }
  if (!validText(args.origin) || !validText(args.destination)) {
    return error("origin and destination must be non-empty names of at most 120 characters.");
  }
  return { ok: true, mode: "compare" };
}

export function validateDestinationInput(args) {
  if (args === null || typeof args !== "object" || Array.isArray(args)) {
    return error("Destination search needs an object with query, area, or theme.");
  }
  for (const key of Object.keys(args)) {
    if (!DESTINATION_KEYS.has(key)) {
      return error(`Unknown destination search field: ${key}.`);
    }
  }
  const fields = ["query", "area", "theme"].filter((key) => Object.hasOwn(args, key));
  if (fields.length === 0) {
    return error("Provide query, area, or theme.");
  }
  for (const field of fields) {
    if (!validText(args[field])) {
      return error(`${field} must be a non-empty string of at most 120 characters.`);
    }
  }
  return { ok: true };
}

function stopAliasMap(routes, stopAliases) {
  const aliases = new Map();
  const add = (name, alias) => {
    const canonical = cleanText(name);
    const key = normalizePlace(alias);
    if (!canonical || !key) {
      return;
    }
    if (!aliases.has(key)) {
      aliases.set(key, new Set());
    }
    aliases.get(key).add(canonical);
  };
  for (const route of routes) {
    for (const stop of route.stops) {
      add(stop, stop);
    }
  }
  for (const [canonical, names] of Object.entries(stopAliases || {})) {
    add(canonical, canonical);
    for (const alias of names) {
      add(canonical, alias);
    }
  }
  return aliases;
}

function destinationMatch(destinations, text) {
  const key = normalizePlace(text);
  return (destinations || []).filter((destination) => {
    const names = [destination.name, ...(destination.aliases || [])];
    return names.some((name) => normalizePlace(name) === key);
  });
}

function resolveStops(stopAliases, text) {
  const key = normalizePlace(text);
  return stopAliases.get(key) || new Set();
}

function placeNames(stops, destinations) {
  const names = new Set([...stops].map(normalizePlace).filter(Boolean));
  for (const destination of destinations) {
    for (const name of [destination.name, ...(destination.aliases || [])]) {
      const key = normalizePlace(name);
      if (key) {
        names.add(key);
      }
    }
  }
  return names;
}

function resolvesToSamePlace(originStops, destinationStops, originDestinations, destinationDestinations) {
  if ([...originStops].some((stop) => destinationStops.has(stop))) {
    return true;
  }
  const originIds = new Set(originDestinations.map((destination) => destination.id));
  if (destinationDestinations.some((destination) => originIds.has(destination.id))) {
    return true;
  }
  const originNames = placeNames(originStops, originDestinations);
  const destinationNames = placeNames(destinationStops, destinationDestinations);
  return [...originNames].some((name) => destinationNames.has(name));
}

function routePositions(route, stopSet) {
  const positions = [];
  route.stops.forEach((stop, index) => {
    if (stopSet.has(stop)) {
      positions.push({ stop, position: index + 1 });
    }
  });
  return positions;
}

function hasAnyStop(route, stopSet) {
  return route.stops.some((stop) => stopSet.has(stop));
}

function firstPosition(route, stopSet) {
  const positions = routePositions(route, stopSet);
  return positions.length ? positions[0] : null;
}

function destinationSummary(destination) {
  return {
    id: destination.id,
    name: destination.name,
    area: destination.area,
    themes: destination.themes,
    summary: destination.summary,
    fee_statuses: (destination.fees || []).map((fee) => ({
      kind: fee.kind,
      label: fee.label,
      status: fee.status,
    })),
  };
}

function routeMatch(route, origin, destination, classification) {
  return {
    route_id: route.id,
    route_name: route.name,
    origin: origin.stop,
    origin_position: origin.position,
    destination: destination.stop,
    destination_position: destination.position,
    classification,
    source_id: route.source_id || "sajha-short-routes",
  };
}

function routeSubject(ids) {
  return ids.length === 1 ? `Route ${ids[0]}` : `Routes ${ids.join(", ")}`;
}

function unknownResult(query) {
  return {
    ok: true,
    mode: "compare",
    classification: ROUTE_CLASSIFICATIONS.UNKNOWN,
    query,
    routes: [],
    claim: "Not in the curated data. No route, schedule, fare, travel time or transfer is confirmed for this pair.",
  };
}

function unsupportedResult(query) {
  return {
    ok: true,
    mode: "compare",
    classification: ROUTE_CLASSIFICATIONS.UNKNOWN,
    query,
    routes: [],
    destination: null,
    unsupported: true,
    claim: "This pair mixes a curated destination origin with a route-stop destination. The static route data cannot classify it. No route, schedule, fare, travel time or transfer is confirmed.",
  };
}

export function searchRoutes(catalog, args) {
  const validation = validateRouteInput(args);
  if (!validation.ok) {
    return validation;
  }
  const routes = catalog.routes || [];
  const destinations = catalog.destinations || [];
  const stopAliases = stopAliasMap(routes, catalog.stopAliases);

  if (validation.mode === "stop") {
    const query = cleanText(args.stop);
    const stops = resolveStops(stopAliases, query);
    if (stops.size === 0) {
      const destinationMatches = destinationMatch(destinations, query);
      return {
        ok: true,
        mode: "stop",
        query,
        routes: [],
        destination_matches: destinationMatches.map(destinationSummary),
        claim: "Not in the curated stop data. No route, schedule, fare, travel time or transfer is confirmed for this stop.",
      };
    }
    const matches = [];
    for (const route of routes) {
      const position = firstPosition(route, stops);
      if (position) {
        matches.push({
          route_id: route.id,
          route_name: route.name,
          stop: position.stop,
          position: position.position,
          stop_count: route.stops.length,
          source_id: route.source_id || "sajha-short-routes",
        });
      }
    }
    return {
      ok: true,
      mode: "stop",
      query,
      matched_stops: [...stops],
      routes: matches,
      claim: `${matches.length} published route${matches.length === 1 ? "" : "s"} ${matches.length === 1 ? "lists" : "list"} this stop. This is a route listing, not a schedule or travel-time claim.`,
    };
  }

  const originText = cleanText(args.origin);
  const destinationText = cleanText(args.destination);
  const originStops = resolveStops(stopAliases, originText);
  const destinationStops = resolveStops(stopAliases, destinationText);
  const originDestinations = destinationMatch(destinations, originText);
  const destinationDestinations = destinationMatch(destinations, destinationText);
  const originKnown = originStops.size > 0 || originDestinations.length > 0;
  const destinationKnown = destinationStops.size > 0 || destinationDestinations.length > 0;

  if (!originKnown || !destinationKnown) {
    return {
      ...unknownResult({ origin: originText, destination: destinationText }),
      unknown_places: [
        ...(!originKnown ? [originText] : []),
        ...(!destinationKnown ? [destinationText] : []),
      ],
    };
  }

  if (resolvesToSamePlace(originStops, destinationStops, originDestinations, destinationDestinations)) {
    return error("Origin and destination resolve to the same stop or place. Choose two different places.");
  }

  if (originStops.size > 0 && destinationStops.size > 0) {
    const matches = [];
    for (const route of routes) {
      const origin = firstPosition(route, originStops);
      const destination = firstPosition(route, destinationStops);
      if (!origin || !destination) {
        continue;
      }
      const classification = origin.position < destination.position
        ? ROUTE_CLASSIFICATIONS.LISTED
        : ROUTE_CLASSIFICATIONS.REVERSE;
      matches.push(routeMatch(route, origin, destination, classification));
    }
    const listed = matches.filter((match) => match.classification === ROUTE_CLASSIFICATIONS.LISTED);
    const reverse = matches.filter((match) => match.classification === ROUTE_CLASSIFICATIONS.REVERSE);
    if (listed.length > 0) {
      const ids = unique(listed.map((match) => match.route_id));
      const reverseIds = unique(reverse.map((match) => match.route_id));
      const listedClaim = `${routeSubject(ids)} ${ids.length === 1 ? "publishes" : "publish"} ${originText} before ${destinationText}. This is the published stop order only; no schedule, fare or travel time is confirmed.`;
      return {
        ok: true,
        mode: "compare",
        classification: ROUTE_CLASSIFICATIONS.LISTED,
        query: { origin: originText, destination: destinationText },
        routes: listed,
        reverse_routes: reverse,
        claim: reverseIds.length > 0
          ? `${listedClaim} ${routeSubject(reverseIds)} ${reverseIds.length === 1 ? "lists" : "list"} the reverse order; reverse service is not verified.`
          : listedClaim,
        reverse_route_ids: reverseIds,
      };
    }
    if (reverse.length > 0) {
      const ids = unique(reverse.map((match) => match.route_id));
      return {
        ok: true,
        mode: "compare",
        classification: ROUTE_CLASSIFICATIONS.REVERSE,
        query: { origin: originText, destination: destinationText },
        routes: reverse,
        reverse_routes: [],
        claim: `${routeSubject(ids)} ${ids.length === 1 ? "lists" : "list"} ${destinationText} before ${originText}. Reverse service is not verified.`,
      };
    }
    const originRoutes = routes.filter((route) => hasAnyStop(route, originStops));
    const destinationRoutes = routes.filter((route) => hasAnyStop(route, destinationStops));
    const shared = [];
    for (const originRoute of originRoutes) {
      for (const destinationRoute of destinationRoutes) {
        for (const stop of originRoute.stops) {
          if (destinationRoute.stops.includes(stop)) {
            shared.push(stop);
          }
        }
      }
    }
    const sharedStops = unique(shared).map((stop) => ({ stop, transfer_verified: false }));
    return {
      ok: true,
      mode: "compare",
      classification: ROUTE_CLASSIFICATIONS.DIFFERENT,
      query: { origin: originText, destination: destinationText },
      routes: [],
      origin_route_ids: unique(originRoutes.map((route) => route.id)),
      destination_route_ids: unique(destinationRoutes.map((route) => route.id)),
      transfer_candidates: sharedStops,
      claim: `No single published route contains both ${originText} and ${destinationText}. Shared stops are not confirmed transfer points; transfers, schedules, fares and travel times are not verified.`,
    };
  }

  if (destinationDestinations.length > 0) {
    return {
      ok: true,
      mode: "compare",
      classification: ROUTE_CLASSIFICATIONS.DESTINATION_ONLY,
      query: { origin: originText, destination: destinationText },
      routes: [],
      destination: destinationSummary(destinationDestinations[0]),
      claim: `The destination exists in the curated destination data, but no curated route connects ${originText} and ${destinationText}. No transfer is verified.`,
    };
  }

  if (originDestinations.length > 0 && destinationStops.size > 0) {
    return unsupportedResult({ origin: originText, destination: destinationText });
  }

  return unknownResult({ origin: originText, destination: destinationText });
}

export function searchDestinations(catalog, args) {
  const validation = validateDestinationInput(args);
  if (!validation.ok) {
    return validation;
  }
  const query = Object.hasOwn(args, "query") ? normalizePlace(args.query) : "";
  const area = Object.hasOwn(args, "area") ? normalizePlace(args.area) : "";
  const theme = Object.hasOwn(args, "theme") ? normalizePlace(args.theme) : "";
  const matches = (catalog.destinations || []).filter((destination) => {
    if (area && normalizePlace(destination.area) !== area) {
      return false;
    }
    if (theme && !(destination.themes || []).some((item) => normalizePlace(item) === theme)) {
      return false;
    }
    if (query) {
      const text = [
        destination.name,
        ...(destination.aliases || []),
        destination.area,
        ...(destination.themes || []),
        destination.summary,
      ].map(normalizePlace).join(" ");
      if (!text.includes(query)) {
        return false;
      }
    }
    return true;
  });
  return {
    ok: true,
    query: {
      ...(query ? { query: cleanText(args.query) } : {}),
      ...(area ? { area: cleanText(args.area) } : {}),
      ...(theme ? { theme: cleanText(args.theme) } : {}),
    },
    count: matches.length,
    destinations: matches.slice(0, 5).map(destinationSummary),
    note: matches.length > 5 ? "Showing the first 5 matches. Refine the query, area or theme." : null,
  };
}

export function getRouteDetails(catalog, routeId) {
  const key = normalizePlace(routeId);
  const route = (catalog.routes || []).find((item) => normalizePlace(item.id) === key || normalizePlace(item.name) === key);
  if (!route) {
    return { ok: false, reason: `No route found for ${cleanText(routeId)}.` };
  }
  const source = sourceFor(catalog.sources, route.source_id || "sajha-short-routes");
  return {
    ok: true,
    route: {
      ...route,
      source,
    },
    limitations: [
      "Published stop order only.",
      "No schedule, frequency, fare, travel time or live tracking is confirmed.",
      "Do not infer reverse service unless the route data lists it.",
    ],
  };
}

export function getDestinationDetails(catalog, destinationId) {
  const key = normalizePlace(destinationId);
  const destination = (catalog.destinations || []).find((item) => {
    if (normalizePlace(item.id) === key || normalizePlace(item.name) === key) {
      return true;
    }
    return (item.aliases || []).some((alias) => normalizePlace(alias) === key);
  });
  if (!destination) {
    return { ok: false, reason: `No destination found for ${cleanText(destinationId)}.` };
  }
  return {
    ok: true,
    destination: {
      ...destination,
      sources: sourceList(catalog.sources, destination.source_ids),
    },
    limitations: [
      "Entry fees are reported from the cited sources and are not live prices.",
      "Conflicting or unverified amounts are labeled and should be confirmed before travel.",
      "No opening hours, accessibility guarantee or ticket availability is confirmed by this record.",
    ],
  };
}
