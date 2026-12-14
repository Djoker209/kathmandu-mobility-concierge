# Architecture

## Status

The static v1 app is implemented. The page is a generated static directory with
progressive-enhancement search. The AI runtime is vendored and build-checked but is not
booted by the page.

## System overview

Kathmandu Mobility Concierge is a static site under
`apps/mobility-concierge/`. Canonical data lives in JSON and is compiled into:

- a generated browser module, `scripts/catalog-data.js`;
- static route, destination, directory and about pages;
- the four read-only site actions.

The generated HTML contains the full route and destination directory, so the reference
works without JavaScript. The page script enhances the directory with search forms and
does not call an external model or service.

## Components

| Component | Role |
| --- | --- |
| `data/routes.json` | Eight reviewed route names, ordered stops and stop aliases. |
| `data/destinations.json` | Seven curated destinations and source-linked fee reports. |
| `data/sources.json` | Source title, publisher, URL, retrieval date, authority level, scope and supported claims. |
| `scripts/route-engine.js` | Pure stop lookup, comparison and destination search. |
| `scripts/generate_catalog.mjs` | Schema/content validation, catalog generation and `--check`. |
| `scripts/catalog-data.js` | Generated data module used by the page and actions. |
| `scripts/app.js` | Progressive-enhancement search UI; no runtime boot. |
| `site-actions.js` | Four read-only actions wrapping the route engine. |
| `mobility_concierge.hocon` | Single `mobility_coordinator` network. |
| `agent-manifest.json` | Build-compatible manifest, mock inference, read-only tools. |

## Route model

A route is a stable id, published name, ordered stop list, stop count and source. The
catalog preserves the published order exactly. It does not store schedules, distances,
travel times or fares.

`search_routes` accepts either:

- `{ "stop": "..." }` for a stop lookup; or
- `{ "origin": "...", "destination": "..." }` for a comparison.

Comparisons return one of five classifications:

| Classification | Meaning |
| --- | --- |
| `same_route_listed_order` | One published route lists the origin before the destination. |
| `same_route_reverse_listed` | A route lists the reverse; reverse service is not verified. |
| `different_routes` | No single route contains both stops. Shared stops are not confirmed transfers. |
| `destination_only` | The destination is known, but no curated route connects the pair. |
| `unknown` | The name is not in the curated data. |

No classification implies a schedule, fare, travel time, live vehicle or confirmed
transfer.

## Destination model

Each destination has a stable id, name, aliases, area, themes, summary, visitor notes and
one or more fee records. Fee records keep:

- kind, such as `heritage_site_entry` or `museum_entry`;
- status, such as `verified`, `reported`, `combined_with_museum` or `conflicting`;
- one or more source reports;
- category amounts in NPR, or `null` when the source does not support a value;
- an effective date when the source provides one;
- notes preserving conflicts and limitations.

An unknown amount is rendered as `Unknown`, never as `Free` or `NPR 0`. Heritage and
museum fees remain separate. The Patan Museum record is not merged into the Patan Durbar
Square combined-ticket record.

## Data flow

1. An author edits canonical JSON under `data/`.
2. `generate_catalog.mjs` validates counts, ids, sources, stop sequences, fee statuses and
   amounts.
3. The script writes the browser catalog and all static pages.
4. `--check` fails if any generated file is missing or stale.
5. The page loads `scripts/app.js`, which imports the generated catalog and route engine.
6. The actions import the same generated catalog and engine, so the static UI and future
   agent tools share one rule set.

## Network configuration

The HOCON defines one front agent, `mobility_coordinator`, and four website tools. There
is no specialist, peer, CRUSE block or partner rule.

The manifest is build-compatible but non-inferencing by default:

- `llm_router.mock` is `true`;
- `publisher_funded` is absent;
- `agent_mcp.available` is `false`;
- peers are closed;
- only the four read actions are allowlisted.

The build adds four toolbox agents and writes the bridge, discovery files and network
JSON. The page intentionally does not load them.

## Build outputs

The upstream build writes:

- `mobility_concierge.network.json`
- `agent-mcp.json`
- `.well-known/ktm-mobility.json`
- `.well-known/ktm-mobility-agent.json`
- `bridge/action-bridge.html`
- `bridge/agent-manifest.json`

Generated files are checked into the working tree but not committed. Rebuild them when
the HOCON or manifest changes.

## Deferred work

Destination Guide peer linking, public inference, BYOK, Workers, specialists, CRUSE and
write actions are separate future decisions. They are not part of static v1.
