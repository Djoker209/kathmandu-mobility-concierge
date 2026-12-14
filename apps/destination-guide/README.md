# Destination Guide App

This directory will hold the separately hosted Destination Guide peer network.

## Status

The app implementation has not started. No page, network, manifest or site action exists
yet. The only implemented content is the vendored runtime copy in `runtime/`.

## Runtime copy

`runtime/` is a pristine copy of:

```text
shared/upstream/agentify-website/runtime/
```

Do not edit it in place. Update it only by re-copying after a deliberate upstream review.

## Planned role

This site is an independent peer, not a page inside the main app. It must be deployed on a
different origin from `apps/mobility-concierge/`.

Planned network name: `destination_guide`.

Planned front agent: `destination_guide`.

Planned shared read actions through the action bridge:

- `search_destinations`
- `get_destination_details`

The main network will call the peer only after the visitor consents. The bridge must use
exact caller origins, not `"*"`, unless a later review justifies a public-only read.

## Planned files

```text
apps/destination-guide/
├── index.html
├── styles/
├── scripts/
├── data/
├── network.hocon
├── agent-manifest.json
├── site-actions.js
├── site.js                 # boot script, based on the upstream template
├── links.json
├── runtime/                # vendored, do not edit
├── <network>.network.json  # generated
├── agent-mcp.json          # generated
├── .well-known/            # generated
└── bridge/                 # bridge page, manifest and shared actions
```

## Next implementation step

Implement the main network first. Then build this peer, add the bridge, and test the
cross-origin consent flow with the upstream partner checker.
