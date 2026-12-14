import { catalog } from "./catalog-data.js";
import { searchRoutes, searchDestinations } from "./route-engine.js";

const routesBase = new URL("../routes/", import.meta.url);
const destinationsBase = new URL("../destinations/", import.meta.url);

const classificationLabels = {
  same_route_listed_order: "One published route lists the origin first",
  same_route_reverse_listed: "One published route lists the reverse order",
  different_routes: "No single published route contains both stops",
  destination_only: "Destination known, no curated route connection",
  unknown: "Not in the curated data",
};

const feeStatusLabels = {
  verified: "Source-listed",
  reported: "Reported by the source",
  combined_with_museum: "Combined ticket including the museum",
  conflicting: "Sources conflict",
  unknown: "Unknown",
};

function clear(node) {
  node.replaceChildren();
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) {
    node.className = className;
  }
  if (text !== undefined) {
    node.textContent = text;
  }
  return node;
}

function link(href, text) {
  const node = document.createElement("a");
  node.href = href;
  node.textContent = text;
  return node;
}

function addList(parent, items, ordered = false) {
  const list = document.createElement(ordered ? "ol" : "ul");
  for (const item of items) {
    const row = document.createElement("li");
    if (item instanceof Node) {
      row.append(item);
    } else {
      row.textContent = item;
    }
    list.append(row);
  }
  parent.append(list);
}

function resultBox(result) {
  const box = document.createElement("section");
  box.className = "result";
  if (result.classification) {
    box.dataset.resultClassification = result.classification;
  }
  const heading = element("h2", null, result.ok === false
    ? "Could not search"
    : result.unsupported
      ? "Unsupported comparison"
      : classificationLabels[result.classification] || "Search result");
  box.append(heading);
  if (result.ok === false) {
    box.append(element("p", "note", result.reason));
    return box;
  }
  if (result.claim) {
    box.append(element("p", null, result.claim));
  }
  if (result.mode === "stop" && Array.isArray(result.routes)) {
    if (result.matched_stops && result.matched_stops.length > 1) {
      box.append(element("p", "meta", `Matched stop names: ${result.matched_stops.join(", ")}`));
    }
    if (result.routes.length > 0) {
      addList(box, result.routes.map((route) => {
        const row = document.createElement("span");
        row.append(link(new URL(`${route.route_id}.html`, routesBase), route.route_name));
        row.append(document.createTextNode(` — ${route.stop} is stop ${route.position} of ${route.stop_count}.`));
        return row;
      }));
    }
    if (Array.isArray(result.destination_matches) && result.destination_matches.length > 0) {
      box.append(element("h3", null, "Destination records with this name"));
      addList(box, result.destination_matches.map((destination) => link(new URL(`${destination.id}.html`, destinationsBase), destination.name)));
    }
  }
  if (result.mode === "compare") {
    const routes = [
      ...(Array.isArray(result.routes) ? result.routes : []),
      ...(Array.isArray(result.reverse_routes) ? result.reverse_routes : []),
    ];
    if (routes.length > 0) {
      addList(box, routes.map((route) => {
        const row = document.createElement("span");
        row.append(link(new URL(`${route.route_id}.html`, routesBase), route.route_name));
        const label = classificationLabels[route.classification] || route.classification;
        row.append(document.createTextNode(` — ${route.origin} (position ${route.origin_position}) to ${route.destination} (position ${route.destination_position}); ${label}.`));
        return row;
      }));
    }
    if (routes.some((route) => route.classification === "same_route_reverse_listed")) {
      box.append(element("p", "note", "Reverse-listed stop order does not confirm reverse-direction bus service."));
    }
  }
  if (Array.isArray(result.transfer_candidates) && result.transfer_candidates.length > 0) {
    box.append(element("h3", null, "Shared stops"));
    box.append(element("p", "note", "These are shared stops, not confirmed transfer points. No transfer, schedule or fare is verified."));
    addList(box, result.transfer_candidates.map((candidate) => candidate.stop));
  }
  if (result.destination) {
    const row = document.createElement("p");
    row.append(document.createTextNode("Known destination: "));
    row.append(link(new URL(`${result.destination.id}.html`, destinationsBase), result.destination.name));
    box.append(row);
  }
  return box;
}

function destinationResults(result) {
  const box = document.createElement("section");
  box.className = "result";
  box.append(element("h2", null, result.ok === false ? "Could not search" : `${result.count} destination${result.count === 1 ? "" : "s"} found`));
  if (result.ok === false) {
    box.append(element("p", "note", result.reason));
    return box;
  }
  if (result.note) {
    box.append(element("p", "note", result.note));
  }
  if (result.destinations.length === 0) {
    box.append(element("p", "note", "No curated destination matched. Try a name, area or theme."));
    return box;
  }
  for (const destination of result.destinations) {
    const card = document.createElement("article");
    card.className = "mini-card";
    const heading = element("h3");
    heading.append(link(new URL(`${destination.id}.html`, destinationsBase), destination.name));
    card.append(heading);
    card.append(element("p", "meta", `${destination.area} · ${destination.themes.join(", ")}`));
    card.append(element("p", null, destination.summary));
    card.append(element("p", "meta", destination.fee_statuses.map((fee) => `${fee.label}: ${feeStatusLabels[fee.status] || fee.status}`).join(" | ")));
    box.append(card);
  }
  return box;
}

const routeStopForm = document.querySelector("[data-route-stop-form]");
const routeCompareForm = document.querySelector("[data-route-compare-form]");
const destinationForm = document.querySelector("[data-destination-form]");
const routeResults = document.querySelector("[data-route-results]");
const destinationResultsNode = document.querySelector("[data-destination-results]");

if (routeStopForm && routeResults) {
  routeStopForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const stop = new FormData(routeStopForm).get("stop");
    clear(routeResults);
    routeResults.append(resultBox(searchRoutes(catalog, { stop })));
  });
}

if (routeCompareForm && routeResults) {
  routeCompareForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const form = new FormData(routeCompareForm);
    clear(routeResults);
    routeResults.append(resultBox(searchRoutes(catalog, {
      origin: form.get("origin"),
      destination: form.get("destination"),
    })));
  });
}

if (destinationForm && destinationResultsNode) {
  destinationForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const form = new FormData(destinationForm);
    const args = {};
    for (const key of ["query", "area", "theme"]) {
      const value = form.get(key);
      if (typeof value === "string" && value.trim()) {
        args[key] = value;
      }
    }
    clear(destinationResultsNode);
    destinationResultsNode.append(destinationResults(searchDestinations(catalog, args)));
  });
}
