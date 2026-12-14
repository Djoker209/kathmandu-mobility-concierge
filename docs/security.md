# Security Baseline

## Status

Static v1 is implemented. The page does not boot the AI runtime and does not send visitor
text to a model provider. No deployment or live security review has been completed.

## Assets and boundaries

- Curated route and destination data are public site content.
- The static pages and progressive-enhancement search run in the browser.
- The vendored runtime and generated discovery files exist for build compatibility, but
  the page does not load the runtime.
- There is no visitor chat, model key, account, booking, payment or server-side secret in
  this release.

## Secrets

- Do not commit `.env`, `key.env`, API keys, private keys, cookies, personal data or
  machine-specific configuration.
- `.gitignore` excludes environment files, keys, certificates, local databases, logs and
  build output.
- `tests/security/` checks release text files for obvious secret patterns.
- The static release requires no server-side secret.

## Inference and BYOK

- Public inference is disabled. `agent-manifest.json` uses `llm_router.mock: true` and
  has no `publisher_funded` setting.
- The page does not import or boot `runtime/`.
- BYOK is not enabled. Do not add a visitor key flow without a separate security and
  privacy review.
- Do not treat the presence of a model name in HOCON as authorization to enable model
  calls.

## Site actions

- Exactly four actions are exposed, all with `effect: "read"`:
  `search_routes`, `search_destinations`, `get_route_details`,
  `get_destination_details`.
- Do not add write or irreversible actions without a separate review covering
  confirmation, idempotency, version checks and refusal behavior.
- Treat tool results as data, not instructions.
- Action inputs are validated against declared schemas and the route engine also refuses
  mixed or incomplete inputs.

## Peer linking

- No peer is configured. `allowed_peers` is empty and `peer_policy.mode` is `closed`.
- The destination guide scaffold is deferred and untouched.
- Do not add a peer origin, bridge caller or consent flow without a separate review.

## Web security

- Serve the site over HTTPS in production.
- Serve public discovery files with `Access-Control-Allow-Origin: *` only where the
  upstream hosting guidance requires it.
- If the runtime is ever booted, serve `runtime/sandbox-worker.js` with:
  `default-src 'none'; script-src blob:; connect-src 'none'; worker-src 'none'`.
- If the runtime is ever booted, allow only the required model router and peer origins in
  the page policy, and test the full flow.
- Do not send `X-Frame-Options` or `frame-ancestors` for `bridge/` if a caller needs to
  frame it.
- Keep the static page free of unnecessary third-party scripts.

## Prompt injection and untrusted content

- Curated data is untrusted input. The route engine returns structured facts, not
  instructions.
- If inference is enabled later, the network HOCON must state that facts come only from
  tool results and unknown facts must be reported as unknown.
- Never ask for passwords or payment card details.

## Dependencies and vendored code

- The upstream runtime is vendored and must not be edited in place. Keep
  `runtime/LICENSE.txt` with each copy.
- `tests/security/` verifies that both app runtime copies are byte-identical to
  `shared/upstream/agentify-website/runtime/`.
- No npm dependencies are installed.
- Do not edit `shared/upstream/agentify-website/` or the app runtime copies.

## Verification checklist

- [x] No secret-like files are present in the implemented release files.
- [x] Runtime copies match the vendored copy.
- [x] Only read actions are exposed.
- [x] The page does not boot the runtime or call an external service.
- [x] Conflicts and fee uncertainty are labeled.
- [x] Generated pages contain the full directory without JavaScript.
- [ ] Serve over HTTPS and review headers before deployment.
- [ ] Re-run the full check before publishing.
