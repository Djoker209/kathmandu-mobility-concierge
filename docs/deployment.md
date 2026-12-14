# Deployment

## Status

No deployment has been created. No hosting account has been created and no service has
been started. The static v1 folder is ready for a static-host review.

The operating-cost target remains US$0 while staying on a Free plan with no paid add-ons,
custom domain, Functions, Workers or inference. Exceeding the Netlify Free allowance pauses
the project rather than creating a paid overage.

Provider facts in this runbook were reviewed on 2026-12-14. Post-deployment checks remain
unverified until a future, separately authorized deployment.

## Hosting decision

### Primary: Cloudflare Pages Free, Direct Upload

Use a Cloudflare Pages Free project with Direct Upload and a Cloudflare-provided
`pages.dev` address. Do not configure a custom domain.

| Setting | Value |
| --- | --- |
| Publish directory | `apps/mobility-concierge/` |
| Build command | None |
| Functions | None |
| Workers | None |
| Runtime inference | None |
| Uploaded content | Static HTML, CSS, JavaScript and JSON |
| Address | Cloudflare-provided `pages.dev` address |
| Custom domain | None |

Upload the contents of `apps/mobility-concierge/` as the project root. Do not upload the
repository root, and do not add a `functions/` directory, `_worker.js`, Functions
configuration, Workers configuration or inference runtime.

This project currently has no Git remote. Use Direct Upload rather than creating a GitHub
repository or configuring Git integration.

Cloudflare documents that a Direct Upload project cannot later be switched to Git
integration. A future Git-integrated deployment would require a separate Pages project.

Cloudflare Pages Free currently lists:

- 500 builds per month;
- one concurrent build;
- 20,000 files per site;
- 25 MiB maximum size per asset;
- static asset requests are free and unlimited when they are served as static assets and
  do not invoke Functions.

Static asset pricing does not make Functions, Workers or other dynamic execution free or
unlimited. This runbook does not use them.

Cloudflare's account-creation documentation describes email/password registration, but
the no-card status for every Pages onboarding path has not been conclusively verified.
Check that unresolved signup requirement before creating an account.

Cloudflare's current documentation also points new static deployments toward Workers
Static Assets. This runbook intentionally remains on Pages Direct Upload because the
approved configuration contains no Workers, Functions or inference.

### Fallback: Netlify Free

Use Netlify only as a fallback. Netlify supports manual publishing of an existing static
output directory without a build command.

Current Netlify Free plan:

- 300 monthly credits;
- hard usage limit;
- projects pause when the allowance is exhausted;
- no automatic credit recharge on Free;
- credits cover production deploys, web requests and bandwidth.

On Free, the site becomes unavailable after the credit allowance is exhausted until the
next billing cycle or a plan change. This is a hard limit, not an unlimited free tier.

Netlify Drop supports publishing without an account, but an unclaimed temporary project
must be claimed within one hour. Do not describe Netlify Drop as a permanent account-free
hosting arrangement; a durable project requires an account or a claimed project.

Use a Netlify-provided site address. Do not configure a custom domain.

### Why Cloudflare Pages is preferred

Cloudflare Pages is the better fit for this static-only project:

- static requests do not invoke Functions or consume Workers request quotas;
- Free includes 500 builds per month;
- static asset requests are free and unlimited when no Function is invoked;
- it supports custom headers through `_headers`;
- Direct Upload fits a project with no Git remote.

Netlify remains the fallback because manual publishing is simple, but its 300-credit
monthly hard limit can pause the site under normal traffic and it has no automatic credit
recharge on Free.

## Static site

The publish root is exactly `apps/mobility-concierge/`. The app folder contains:

- generated HTML pages;
- `styles/site.css`;
- `scripts/app.js`, `scripts/route-engine.js` and generated `scripts/catalog-data.js`;
- generated discovery files, network JSON and bridge;
- `runtime/`, which is not booted by the page.

The site does not require a server-side runtime, model key, database or external API.
It remains static-first and JavaScript-optional.

There is no host build command. Deploy the existing folder as-is. The existing maintenance
commands that regenerate data or network files are not deployment steps and must not be
run as part of a hosting build.

Optional local verification from the repository root is non-mutating:

```text
npm run check
```

## CORS and endpoint requirements

The five endpoints requiring cross-origin verification are:

1. `/agent-manifest.json`
2. `/mobility_concierge.network.json`
3. `/agent-mcp.json`
4. `/.well-known/ktm-mobility.json`
5. `/.well-known/ktm-mobility-agent.json`

Cloudflare Pages documentation states that it automatically adds
`Access-Control-Allow-Origin: *` to static asset responses. Do not automatically add
redundant CORS rules.

After deployment, inspect each endpoint's actual response headers. If the required header
is present, make no change. If the header is absent, add a narrowly scoped `_headers` rule
for only the affected endpoint.

Both Cloudflare Pages and Netlify support a `_headers` file in the published directory.
The same path-specific syntax works for both:

```text
/agent-manifest.json
  Access-Control-Allow-Origin: *
/mobility_concierge.network.json
  Access-Control-Allow-Origin: *
/agent-mcp.json
  Access-Control-Allow-Origin: *
/.well-known/ktm-mobility.json
  Access-Control-Allow-Origin: *
/.well-known/ktm-mobility-agent.json
  Access-Control-Allow-Origin: *
```

Add only the block for each endpoint whose deployed response is confirmed to be missing
the header. Do not use a blanket `/*` CORS rule, and do not add CORS to unrelated
endpoints.

Each endpoint must return `200`, valid JSON and an `application/json` content type. A
`200` response containing the home page or another HTML fallback is a failure, not a
successful `.well-known` endpoint.

`.well-known` support is **NOT VERIFIED** until the actual deployed endpoints are tested.
Do not assume that a `.well-known` path is served correctly merely because a local file
exists.

## Conditional runtime CSP

If the runtime is ever booted, serve `runtime/sandbox-worker.js` with this existing
proposed runtime-only policy:

```text
Content-Security-Policy: default-src 'none'; script-src blob:; connect-src 'none'; worker-src 'none'
```

Do not apply this policy globally to the static catalog pages. Do not modify runtime files
or the CSP implementation as part of this runbook.

Do not send `X-Frame-Options` or a `frame-ancestors` policy for `bridge/` if a caller needs
to frame it.

The deployed runtime must be tested to confirm that this policy does not break intended
functionality. A passing static-page check does not prove that the runtime CSP is safe.

## Local review

Before any future deployment, the existing local review may be repeated:

```text
node shared/upstream/agentify-website/scripts/serve_site.mjs \
  apps/mobility-concierge --port 8080
```

Open `http://localhost:8080/` and verify:

- the route and destination directory is present before JavaScript runs;
- stop search and origin/destination comparison work with JavaScript;
- unknown names are reported as unknown;
- Bhaktapur and Changu fee conflicts are visible;
- the unknown Patan combined Nepali amount is shown as `Unknown`, not `Free`;
- Patan Museum and Patan Durbar Square fees remain separate;
- Pashupatinath entry amounts remain reported while official PADT rules are cited.

## Required post-deployment validation checklist

These checks apply only to a future, separately authorized deployment. None is verified
yet.

1. Home page returns HTTP `200`.
2. All eight route pages return HTTP `200`.
3. All seven destination pages return HTTP `200`.
4. About page returns HTTP `200`; bridge page returns HTTP `200` and remains embeddable.
5. All five JSON endpoints return HTTP `200`.
6. Each JSON endpoint returns valid JSON and the expected `application/json` content type.
7. Cross-origin fetch succeeds from an independent origin for all five endpoints.
8. `.well-known` paths are served correctly, not rewritten to an HTML fallback or blocked.
9. CORS headers are present and correct.
10. Runtime CSP appears only on intended runtime paths.
11. Runtime functionality is not broken by CSP.
12. `.html` and extensionless links behave as expected.
13. JavaScript-disabled directory browsing still works.
14. No paid services, custom domains, AI providers, APIs, Functions, Workers, runtime inference or inference dependencies exist.

Treat any `.well-known` response that returns HTML, a redirect to the home page or a
blocked response as a failure. Treat any unexpected runtime CSP on static catalog pages as
a failure.

## Pre-deployment gate

- [x] Static app is built.
- [x] Data and generated-output checks pass.
- [x] Network build check passes.
- [x] Tests pass without dependencies.
- [ ] Resolve the Cloudflare no-card signup check.
- [ ] Choose the provider and obtain separate deployment authorization.
- [ ] Deploy without a build command, Functions, Workers, inference or custom domain.
- [ ] Complete the post-deployment validation checklist.
- [ ] Review the deployed page against `docs/security.md`.
- [ ] Record the deployment URL.

## References

- Cloudflare Direct Upload:
  https://developers.cloudflare.com/pages/get-started/direct-upload/
- Cloudflare Pages limits:
  https://developers.cloudflare.com/pages/platform/limits/
- Cloudflare Pages static asset pricing:
  https://developers.cloudflare.com/pages/functions/pricing/
- Cloudflare Pages headers:
  https://developers.cloudflare.com/pages/configuration/headers/
- Cloudflare Pages serving behavior:
  https://developers.cloudflare.com/pages/configuration/serving-pages/
- Netlify pricing:
  https://www.netlify.com/pricing/
- Netlify credit-based plans:
  https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/credit-based-pricing-plans/
- Netlify credits and hard limits:
  https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/how-credits-work/
- Netlify manual deployments:
  https://docs.netlify.com/deploy/create-deploys/
- Netlify custom headers:
  https://docs.netlify.com/manage/routing/headers/
