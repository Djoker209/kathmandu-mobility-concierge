# Tests

Project tests use Node's built-in test runner. No test framework or dependency is
installed.

Run from the repository root:

```text
npm test
npm run check
```

## `main-network/`

- `route-engine.test.mjs`: stop lookup, aliases, five comparison classifications,
  destination search, details and invalid input.
- `catalog-data.test.mjs`: exact route stop sequences, destination/source counts, source
  authority metadata, fee statuses, unknown-amount rendering, generated data,
  no-JavaScript directory content and no runtime boot.

## `security/`

- `static-release.test.mjs`: four read-only actions, non-inferencing manifest, upstream
  network build check, byte-identical runtime copies and obvious-secret scan.

## Deferred suites

- `destination-guide/`: deferred with the untouched peer scaffold.
- `integration/`: deferred peer, consent and cross-origin tests.

## Upstream tests

The official reference clone at `~/Projects/agentic-web-challenge/` retains the upstream
test suite. It is not copied because its relative imports assume the upstream layout. Use
it when reviewing a vendored runtime update.
