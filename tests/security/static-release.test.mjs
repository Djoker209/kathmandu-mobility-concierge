import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { registerActions } from "../../apps/mobility-concierge/site-actions.js";

const testDir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(testDir, "../..");
const siteDir = path.join(root, "apps", "mobility-concierge");
const sharedRuntime = path.join(root, "shared", "upstream", "agentify-website", "runtime");

function read(relativePath) {
  return readFileSync(path.join(siteDir, relativePath), "utf8");
}

function snapshot(directory) {
  const files = new Map();
  const walk = (current, prefix) => {
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const full = path.join(current, entry.name);
      const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
      if (entry.isDirectory()) {
        walk(full, relative);
      } else {
        files.set(relative, createHash("sha256").update(readFileSync(full)).digest("hex"));
      }
    }
  };
  walk(directory, "");
  return files;
}

test("the single agent exposes exactly four read-only site actions", () => {
  const definitions = [];
  registerActions({
    register(definition) {
      definitions.push(definition);
    },
  });
  assert.deepEqual(definitions.map((definition) => definition.name), [
    "search_routes",
    "search_destinations",
    "get_route_details",
    "get_destination_details",
  ]);
  for (const definition of definitions) {
    assert.equal(definition.effect, "read");
    assert.equal(definition.inputSchema.type, "object");
    assert.equal(definition.inputSchema.additionalProperties, false);
  }

  const byName = new Map(definitions.map((definition) => [definition.name, definition]));
  const listed = byName.get("search_routes").execute({
    origin: "Ratnapark",
    destination: "Tribhuvan International Airport",
  });
  assert.equal(listed.classification, "same_route_listed_order");
  assert.equal(byName.get("search_routes").execute({ stop: "" }).ok, false);

  const route = byName.get("get_route_details").execute({ route_id: "r5" });
  assert.equal(route.ok, true);
  assert.equal(route.route.stops.at(-1), "Tribhuvan International Airport");

  const destinations = byName.get("search_destinations").execute({ theme: "buddhist" });
  assert.equal(destinations.count, 2);

  const details = byName.get("get_destination_details").execute({ destination_id: "bhaktapur-durbar-square" });
  assert.equal(details.ok, true);
  assert.equal(details.destination.fees[0].status, "conflicting");

  const actionSource = read("site-actions.js");
  assert.doesNotMatch(actionSource, /effect:\s*"(write|irreversible)"/);
  assert.doesNotMatch(actionSource, /booking|payment|submit_order|add_item/i);
});

test("manifest is build-compatible, single-agent and non-inferencing by default", () => {
  const manifest = JSON.parse(read("agent-manifest.json"));
  const hocon = read("mobility_concierge.hocon");
  const network = JSON.parse(read("mobility_concierge.network.json"));
  assert.deepEqual(manifest.actions.agentTools, [
    "search_routes",
    "search_destinations",
    "get_route_details",
    "get_destination_details",
  ]);
  assert.equal(manifest.llm_router.mock, true);
  assert.equal(manifest.llm_router.publisher_funded, undefined);
  assert.deepEqual(manifest.allowed_peers, []);
  assert.equal(manifest.peer_policy.mode, "closed");
  assert.equal(manifest.agent_mcp.available, false);
  assert.equal(manifest.linking.protocol, "ktm-mobility-link/v1");
  assert.equal(manifest.agent_mcp.protocol, "ktm-mobility-agent-mcp/v1");
  assert.doesNotMatch(hocon, /\bcruse\b|partner_rules|link_labels/i);
  assert.doesNotMatch(hocon, /destination_guide|route_researcher|specialist/i);
  assert.equal(network.tools.length, 5);
  assert.ok(network.tools.some((tool) => tool.name === "mobility_coordinator"));
  assert.ok(!network.tools.some((tool) => tool.name === "route_researcher"));
  assert.ok(existsSync(path.join(siteDir, "agent-mcp.json")));
  assert.ok(existsSync(path.join(siteDir, ".well-known", "ktm-mobility.json")));
  assert.ok(existsSync(path.join(siteDir, "bridge", "action-bridge.html")));
});

test("upstream network build check passes", () => {
  const output = execFileSync(process.execPath, [
    path.join(root, "shared", "upstream", "agentify-website", "scripts", "build_network.mjs"),
    path.join(siteDir, "mobility_concierge.hocon"),
    "--manifest",
    path.join(siteDir, "agent-manifest.json"),
    "--runtime",
    path.join(siteDir, "runtime"),
    "--check",
  ], {
    cwd: root,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
  assert.match(output, /OK: these files are up to date/);
});

test("vendored runtimes remain byte-identical to the shared upstream copy", () => {
  const upstream = snapshot(sharedRuntime);
  for (const app of ["mobility-concierge", "destination-guide"]) {
    const local = snapshot(path.join(root, "apps", app, "runtime"));
    assert.deepEqual([...local.keys()].sort(), [...upstream.keys()].sort(), `${app} runtime file list differs`);
    for (const [file, digest] of upstream) {
      assert.equal(local.get(file), digest, `${app} runtime file differs: ${file}`);
    }
  }
});

test("release text files contain no obvious secret material", () => {
  const files = [
    "agent-manifest.json",
    "mobility_concierge.hocon",
    "site-actions.js",
    "scripts/app.js",
    "scripts/route-engine.js",
    "scripts/generate_catalog.mjs",
    "index.html",
    "about.html",
  ];
  for (const file of files) {
    const text = read(file);
    assert.doesNotMatch(text, /sk-[A-Za-z0-9]{16,}|gsk_[A-Za-z0-9]{16,}|BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY|api[_-]?key\s*[:=]\s*["'][^"']+/i, file);
  }
});
