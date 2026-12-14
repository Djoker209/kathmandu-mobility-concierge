# Kathmandu Mobility Concierge

An independent static, source-linked reference for Kathmandu Valley route stop order and
heritage-destination entry fees.

**Status: static v1 implemented, not deployed.** Eight published Sajha short routes and
seven curated heritage destinations are available as generated HTML. The site has four
read-only actions and a build-compatible single-agent network, but it does not boot the
AI runtime. No commits, remotes, dependencies, services or deployments have been created.

## Scope

The static release helps a visitor:

- look up which published routes list a stop;
- compare an origin and destination against published stop order;
- inspect a route's ordered stop list and source;
- discover destinations by name, area or theme; and
- inspect separately sourced heritage and museum fee reports.

Route claims are limited to the published stop order. The site does **not** claim live
tracking, real-time schedules, live fares, travel times, reverse service, confirmed
transfers, ticket availability, booking or payment. It is not integrated with the
existing Desktop bus route finder.

Public AI inference, BYOK, Workers, peers, specialists, CRUSE and write actions are not
enabled. The `mobility_coordinator` configuration exists for build compatibility and
future review only; `index.html` does not load or boot the runtime.

## Implemented components

- `apps/mobility-concierge/data/`: canonical route, destination and source JSON.
- `apps/mobility-concierge/scripts/route-engine.js`: deterministic stop lookup,
  origin/destination comparison and destination search.
- `apps/mobility-concierge/scripts/generate_catalog.mjs`: validation and static catalog
  generation.
- `apps/mobility-concierge/site-actions.js`: four read-only actions.
- `apps/mobility-concierge/mobility_concierge.hocon`: one front agent, no specialists.
- `apps/mobility-concierge/agent-manifest.json`: build-compatible manifest with mock
  inference and no public BYOK.
- Generated route, destination and directory pages that remain readable without
  JavaScript.

The destination guide scaffold is deferred and remains untouched.

## Repository layout

```text
kathmandu-mobility-concierge/
├── README.md
├── LICENSE
├── THIRD_PARTY_NOTICES.md
├── package.json
├── docs/
├── apps/
│   ├── mobility-concierge/
│   │   ├── data/
│   │   ├── scripts/
│   │   ├── styles/
│   │   ├── routes/
│   │   ├── destinations/
│   │   ├── runtime/        # pristine vendored runtime copy, do not edit
│   │   └── {generated pages, HOCON, manifest, actions}
│   └── destination-guide/  # deferred scaffold
├── shared/
│   └── upstream/
│       └── agentify-website/
├── tests/
│   ├── main-network/
│   └── security/
└── scripts/
```

The vendored upstream skill preserves its required `scripts/`, `runtime/`, `templates/`
and `references/` layout under `shared/upstream/agentify-website/`. Each app also carries
its own runtime copy for self-contained deployment.

## Local commands

Node.js 22 is expected. No dependencies are installed.

```text
npm run data:build
npm run data:check
npm run build:network
npm run build:network:check
npm test
npm run check
```

The upstream build checker emits a warning because this static release deliberately does
not enable CRUSE.

To serve the static folder for a local review:

```text
node shared/upstream/agentify-website/scripts/serve_site.mjs \
  apps/mobility-concierge --port 8080
```

## Data and uncertainty

- Route order is reproduced from the cited Sajha Yatayat page.
- A source date is stored only when the source exposes one; otherwise the retrieval date
  is stored.
- Each source records an authority level and the destination claims it supports.
- Bhaktapur foreign-visitor amounts conflict between the official Bhaktapur page and
  Nepal Tourism Board.
- Changu Narayan preserves a conflict between Nepal Tourism Board's reported amounts and
  a 2025 RSS secondary report; no official municipal fee page was located.
- The Patan Durbar Square combined ticket has an unknown Nepali amount because Nepal
  Tourism Board states that Nepalese fees apply only to Patan Museum. Patan Museum fees
  remain separate.
- Pashupatinath entry amounts are reported by Nepal Tourism Board. The official PADT site
  confirms visitor rules and separate puja rates but does not publish a matching
  entry-fee table.
- Unknown amounts are stored as `null` and displayed as `Unknown`, not `Free`.

## Upstream provenance

- Repository: <https://github.com/cognizant-ai-labs/agentic-web.git>
- Local reference clone: `~/Projects/agentic-web-challenge/`
- Source commit: `c664b0f2a7b8bb9a7d2a82468dfe474c4725001a`
- Source path: `skills/agentify-website/`
- Vendored path: `shared/upstream/agentify-website/`

The official repository was not modified, reset, pulled or otherwise changed while
creating this project. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for
provenance, licenses and attribution.

## Licensing

Original project code and documentation are offered under the Apache License 2.0.
Vendored components retain their original copyright and license notices. The root
`LICENSE` includes the Apache License text plus a notice distinguishing original work
from vendored components.

## Documentation

- [Architecture](docs/architecture.md)
- [Data sources](docs/data-sources.md)
- [Security](docs/security.md)
- [Deployment](docs/deployment.md)
- [Development roadmap](docs/development-roadmap.md)
