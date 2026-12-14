import { catalog } from "./scripts/catalog-data.js";
import {
  searchRoutes,
  searchDestinations,
  getRouteDetails,
  getDestinationDetails,
} from "./scripts/route-engine.js";

const routeIds = catalog.routes.map((route) => route.id);
const destinationIds = catalog.destinations.map((destination) => destination.id);
const areas = [...new Set(catalog.destinations.map((destination) => destination.area))];
const themes = [...new Set(catalog.destinations.flatMap((destination) => destination.themes))];

class SiteActions {
  static registerActions(actions) {
    actions.register(SiteActions.searchRoutesAction());
    actions.register(SiteActions.searchDestinationsAction());
    actions.register(SiteActions.getRouteDetailsAction());
    actions.register(SiteActions.getDestinationDetailsAction());
  }

  static searchRoutesAction() {
    return {
      name: "search_routes",
      description: "Find published routes by one stop, or compare an origin and destination. Call it when the visitor asks which route lists a stop, or whether one published route connects two places. It reports published stop order only: never schedules, fares, travel times, live tracking, reverse service or confirmed transfers. Use either stop, or both origin and destination.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          stop: {
            type: "string",
            minLength: 1,
            maxLength: 120,
            description: "One stop name to look up. Do not combine with origin or destination.",
          },
          origin: {
            type: "string",
            minLength: 1,
            maxLength: 120,
            description: "Origin stop or destination name. Requires destination.",
          },
          destination: {
            type: "string",
            minLength: 1,
            maxLength: 120,
            description: "Destination stop or destination name. Requires origin.",
          },
        },
      },
      execute: SiteActions.searchRoutes,
    };
  }

  static searchRoutes(args) {
    return searchRoutes(catalog, args);
  }

  static searchDestinationsAction() {
    return {
      name: "search_destinations",
      description: "Search the seven curated heritage destinations by name or keyword, area, or theme. Call it when the visitor asks what heritage places are covered, or wants destination candidates. It returns summaries and fee status only; use website_get_destination_details for separately sourced fee reports.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          query: {
            type: "string",
            minLength: 1,
            maxLength: 120,
            description: "Name or keyword, such as museum, stupa or Durbar Square.",
          },
          area: {
            type: "string",
            enum: areas,
            description: "One curated district or city area.",
          },
          theme: {
            type: "string",
            enum: themes,
            description: "One curated destination theme.",
          },
        },
      },
      execute: SiteActions.searchDestinations,
    };
  }

  static searchDestinations(args) {
    return searchDestinations(catalog, args);
  }

  static getRouteDetailsAction() {
    return {
      name: "get_route_details",
      description: "Read one published route, its full ordered stop list and its cited source. Call it when the visitor asks for the stops on a specific route. Do not turn the stop list into a timetable or infer reverse service.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["route_id"],
        properties: {
          route_id: {
            type: "string",
            enum: routeIds,
            description: "Route id from website_search_routes or the published route directory.",
          },
        },
      },
      execute: SiteActions.getRouteDetails,
    };
  }

  static getRouteDetails(args) {
    return getRouteDetails(catalog, args.route_id);
  }

  static getDestinationDetailsAction() {
    return {
      name: "get_destination_details",
      description: "Read one curated destination, its source-linked entry-fee reports, visitor notes and limitations. Call it when the visitor asks about a specific place or entry fee. Preserve conflicting and reported amounts; do not present them as live prices.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["destination_id"],
        properties: {
          destination_id: {
            type: "string",
            enum: destinationIds,
            description: "Destination id from website_search_destinations or the destination directory.",
          },
        },
      },
      execute: SiteActions.getDestinationDetails,
    };
  }

  static getDestinationDetails(args) {
    return getDestinationDetails(catalog, args.destination_id);
  }
}

export const registerActions = SiteActions.registerActions;
