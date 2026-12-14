# Project Scripts

Project-specific app scripts live under
`apps/mobility-concierge/scripts/`. The reusable upstream scripts remain vendored,
unmodified, at `shared/upstream/agentify-website/scripts/`.

## App scripts

| Script | Purpose |
| --- | --- |
| `generate_catalog.mjs` | Validate canonical data and generate the browser catalog and static pages. Add `--check` to fail on stale output. |
| `route-engine.js` | Pure route lookup, comparison and destination search. |
| `app.js` | Progressive-enhancement search; no runtime boot, external call or inference. |
| `catalog-data.js` | Generated data module. Do not edit by hand. |

## Commands

From the repository root:

```text
npm run data:build
npm run data:check
npm run build:network
npm run build:network:check
npm test
npm run check
```

## Upstream scripts

Use the vendored scripts directly:

```text
node shared/upstream/agentify-website/scripts/build_network.mjs \
  apps/mobility-concierge/mobility_concierge.hocon \
  --manifest apps/mobility-concierge/agent-manifest.json \
  --runtime apps/mobility-concierge/runtime

node shared/upstream/agentify-website/scripts/serve_site.mjs \
  apps/mobility-concierge --port 8080
```

Do not edit the vendored scripts, copy over the app runtime, fetch secrets, start external
services, deploy automatically or modify the official reference clone.
