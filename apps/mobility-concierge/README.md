# Mobility Concierge App

Static, source-linked reference for eight published Sajha short routes and seven
Kathmandu Valley heritage destinations.

## Status

The static v1 app is implemented. It includes:

- generated route, destination, search and about pages;
- eight reviewed route records and seven curated destination records;
- separately sourced heritage and museum fee reports, including labeled conflicts;
- a pure route engine with five comparison classifications;
- four read-only site actions;
- a single `mobility_coordinator` network and build-compatible manifest;
- data validation, static-content, action and security tests.

The page does not boot the AI runtime. Public inference, BYOK, Workers, peers,
specialists, CRUSE, writes, booking and payments are not enabled.

## Files

```text
apps/mobility-concierge/
├── data/
│   ├── routes.json
│   ├── destinations.json
│   └── sources.json
├── destinations/           # generated
├── routes/                 # generated
├── scripts/
│   ├── app.js
│   ├── catalog-data.js     # generated
│   ├── generate_catalog.mjs
│   └── route-engine.js
├── styles/site.css
├── index.html              # generated
├── about.html              # generated
├── agent-manifest.json
├── mobility_concierge.hocon
├── site-actions.js
├── runtime/                # pristine vendored copy, do not edit
├── mobility_concierge.network.json  # generated
├── agent-mcp.json          # generated
├── .well-known/            # generated
└── bridge/                 # generated
```

## Commands

Run from the repository root:

```text
npm run data:build
npm run data:check
npm run build:network
npm run build:network:check
npm test
npm run check
```

The upstream build checker emits a warning because this release deliberately has no
`cruse` block.

## Data rules

- Route records preserve the published stop order from the cited Sajha Yatayat page.
- A listed stop order is not a timetable, fare, travel time, reverse-service claim or
  confirmed transfer.
- Destination fees keep separate reports when sources conflict.
- Bhaktapur and Changu Narayan amounts remain labeled as conflicting or uncertain.
- Patan Museum fees remain separate from the Patan Durbar Square combined ticket.
- No live data, booking or payment is provided.
