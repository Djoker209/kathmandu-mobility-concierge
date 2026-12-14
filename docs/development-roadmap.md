# Development Roadmap

## Status

Static v1 is implemented and tested. The repository has no commits, remote,
dependencies, services or deployment.

## Milestone 0: Scaffold

- [x] Create an independent repository.
- [x] Use `main` as the default branch.
- [x] Add no remote.
- [x] Vendor the upstream skill and runtime with provenance.
- [x] Add the security, licensing and deployment baseline.
- [ ] Review the scaffold and decide whether to commit it.

## Milestone 1: Curated data model

- [x] Define route, destination and source schemas.
- [x] Add source, source-date, retrieval-date and fee-status fields.
- [x] Add eight reviewed routes and seven curated destinations.
- [x] Preserve conflicting and unverified fee reports.
- [x] Add data validation and generated catalog checks.
- [x] Decide to use JSON as canonical data plus a generated browser module.

Acceptance criteria:

- Every record has a stable ID, source and provenance date policy.
- No live-tracking, schedule, live-fare or booking claim is made.
- No personal data or secret is present.

## Milestone 2: Main site and read actions

- [x] Generate the static page shell and full directory.
- [x] Implement `search_routes`, `get_route_details`, `search_destinations` and
  `get_destination_details` as read actions.
- [x] Add `site-actions.js` and progressive-enhancement page script.
- [x] Add the manifest's `actions.agentTools` list.
- [x] Add a single `mobility_coordinator` network without a specialist.
- [x] Add action tests for normal, empty and invalid inputs.
- [x] Add network build and check steps.

Acceptance criteria:

- The future agent can answer only from action results.
- Unknown facts are reported as unknown.
- The page works as a normal website without the assistant.
- No write or irreversible action is exposed.

## Milestone 3: Static hardening

- [x] Test action refusal behavior.
- [x] Test missing and unknown data behavior.
- [x] Keep runtime boot and BYOK disabled.
- [x] Review HOCON instructions for grounding and scope.
- [x] Run the upstream build checker.
- [x] Document action schemas and data limitations.
- [x] Verify generated pages contain the full directory without JavaScript.
- [x] Verify vendored runtimes are byte-identical to the shared copy.

## Milestone 4: Public inference decision

Deferred. This requires a separate architecture and privacy review before any model,
Worker, router funding or visitor key flow is enabled. Do not treat the build-compatible
network config as authorization to enable inference.

## Milestone 5: Destination Guide peer

Deferred. The destination guide scaffold remains untouched. Peer linking requires its own
origin, bridge, consent design, exact caller origins and integration tests.

## Milestone 6: Deployment

- [ ] Choose a static host.
- [ ] Confirm CORS headers for discovery files.
- [ ] Confirm the sandbox-worker CSP if the runtime is ever booted.
- [ ] Enable HTTPS.
- [ ] Review deployment headers.
- [ ] Record the deployment URL.

## Out of scope

- Live bus tracking.
- Real-time schedules.
- Confirmed ticket availability.
- Live fares.
- Travel-time or distance claims.
- Confirmed transfers.
- Ticket purchasing.
- Payments.
- Reservations or bookings.
- Integration with the existing Desktop bus route finder.
- Public AI inference, BYOK, Workers, peers, specialists and CRUSE.

## Decisions still open

- Whether to commit the static release.
- Whether and where to deploy it.
- Whether public inference will ever be enabled, and under which funding and privacy
  model.
- Whether the destination guide peer will be built.
