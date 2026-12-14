# Shared Vendored Components

`shared/upstream/agentify-website/` is a vendored copy of the official
`skills/agentify-website/` directory from the agentic-web reference repository.

- Upstream: <https://github.com/cognizant-ai-labs/agentic-web.git>
- Source commit: `c664b0f2a7b8bb9a7d2a82468dfe474c4725001a`
- Copied without modification.
- License: Apache License 2.0. See `runtime/LICENSE.txt` and the repository
  `THIRD_PARTY_NOTICES.md`.

## Do not edit vendored files

The vendored runtime, scripts, templates and references must not be edited in place.
Doing so makes it harder to compare with upstream and can break the provenance record.

Each app has a pristine runtime copy:

- `apps/mobility-concierge/runtime/`
- `apps/destination-guide/runtime/`

These copies are byte-identical to `shared/upstream/agentify-website/runtime/` and are
covered by a project test. Update them only by re-copying after a deliberate upstream
review.

## Updating upstream code

The official reference clone is kept separately and read-only:

```text
~/Projects/agentic-web-challenge/
```

Do not pull or update the reference clone as part of a routine application change. When
an upstream update is intentionally accepted:

1. Record the new upstream commit SHA.
2. Review the upstream diff, especially runtime changes and security guidance.
3. Re-copy the affected directories.
4. Re-copy the runtime into each app.
5. Update `THIRD_PARTY_NOTICES.md`.
6. Re-run the upstream checks and project tests.
