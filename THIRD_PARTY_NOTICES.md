# Third-Party Notices and Upstream Provenance

This file distinguishes original Kathmandu Mobility Concierge work from reusable
components copied from the official agentic-web reference repository. It does not claim
ownership of upstream code.

## Original project work

Copyright 2026 The Kathmandu Mobility Concierge Authors.

Original project documentation, configuration and, when added, original application
code are offered under the Apache License 2.0. See `LICENSE`.

## Upstream agentic-web components

- Upstream repository: <https://github.com/cognizant-ai-labs/agentic-web.git>
- Local read-only reference clone used during scaffolding:
  `~/Projects/agentic-web-challenge/`
- Exact upstream commit copied from:
  `c664b0f2a7b8bb9a7d2a82468dfe474c4725001a`
- Upstream license: Apache License 2.0
- The upstream repository was not modified, reset, pulled, cleaned or pushed while this
  project was created.

### Copied source and destination

The following upstream directory was copied without modification:

| Upstream source | Destination in this project |
| --- | --- |
| `skills/agentify-website/` | `shared/upstream/agentify-website/` |

The copied skill directory contains:

- `SKILL.md`
- `runtime/` (including `LICENSE.txt`, `README.md` and `generated/`)
- `scripts/` (`build_network.mjs`, `check_partner.mjs`, `serve_site.mjs`)
- `templates/`
- `references/`

A pristine copy of the vendored runtime was also placed in each app so that each site
can be served from its own origin, as the upstream runtime requires:

| Source | Destination |
| --- | --- |
| `shared/upstream/agentify-website/runtime/` | `apps/mobility-concierge/runtime/` |
| `shared/upstream/agentify-website/runtime/` | `apps/destination-guide/runtime/` |

The app runtime copies are byte-identical to the vendored runtime at the time of
scaffolding. They must not be edited in place. Update them only by re-copying from
`shared/upstream/agentify-website/runtime/` after a deliberate upstream review.

### Runtime provenance

The agentic-web runtime is itself a copy of the nsdeploy browser runtime:

- Runtime license: Apache License 2.0, preserved at
  `shared/upstream/agentify-website/runtime/LICENSE.txt`
  and in each app's `runtime/LICENSE.txt`.
- nsdeploy source commit recorded by upstream: `53a787c` (2026-11-11).
- agentic-web edits are documented in
  `shared/upstream/agentify-website/runtime/README.md`.
- The generated file `runtime/generated/agent-runner.bundle.js` contains bundled
  third-party JavaScript inherited from the upstream runtime. This project does not
  modify that bundle. Any third-party notices for libraries bundled into it are inherited
  from upstream; consult the upstream runtime and its generated bundle when updating.

### Not copied

The project deliberately does not include:

- the upstream Git history or `.git` directory;
- upstream root documentation, examples, community list or root test suite;
- upstream remotes, branches, tags or AI-related commit trailers;
- any credentials, environment files, keys or personal data.

## Licensing arrangement

- The root `LICENSE` contains the Apache License 2.0 text with a preface identifying
  original project work. It does not transfer ownership of upstream code.
- Vendored files under `shared/upstream/` and the runtime copies under `apps/*/runtime/`
  retain their original copyright and license notices.
- Original project files may be identified by their location outside the vendored
  directories. When original application code is added, it should not overwrite or
  relicense vendored files.
- The combined repository can be distributed under Apache License 2.0 terms, provided
  the upstream copyright, license and modification notices remain intact.

## Attribution and history

- This project starts a new Git history. It does not copy upstream commit messages,
  authors or AI-assistance trailers.
- Legitimate technical references to agents, models, inference, LLMs and the competition
  may remain in documentation and source code.
- Required copyright, license and competition disclosures must not be removed merely
  because they contain the word "AI".
