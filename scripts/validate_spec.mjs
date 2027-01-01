/**
 * Open Agentic Web Conformance Validator
 * Checks that every site in this repository publishes:
 *  - a valid agent-manifest.json with required MVP spec keys
 *  - a valid compiled .network.json containing the declared front_man
 *  - a present site-actions.js ES module
 *  - valid safety effect classifications (read | write | irreversible)
 */
import fs from "node:fs";
import path from "node:path";

const PUBLIC_DIR = path.resolve(process.cwd(), "public");
const VALID_EFFECTS = new Set(["read", "write", "irreversible"]);

const SITES = [
  { name: "IntakeFlow Hub", manifestRel: ".well-known/agent-manifest.json" },
  { name: "ShieldCare Insurance", manifestRel: "sites/shieldcare/agent-manifest.json" },
  { name: "ClearView Clinic", manifestRel: "sites/clearview/agent-manifest.json" },
];

let errors = 0;

function fail(msg) {
  console.error(`  [FAIL] ${msg}`);
  errors++;
}

function pass(msg) {
  console.log(`  [PASS] ${msg}`);
}

for (const site of SITES) {
  console.log(`\nChecking ${site.name} (${site.manifestRel})...`);
  const manifestPath = path.join(PUBLIC_DIR, site.manifestRel);
  if (!fs.existsSync(manifestPath)) {
    fail(`Missing manifest: ${manifestPath}`);
    continue;
  }

  let manifest;
  try {
    manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
    pass("Valid JSON manifest");
  } catch (err) {
    fail(`Invalid JSON: ${err.message}`);
    continue;
  }

  for (const key of ["manifest_version", "spec", "site", "peer_policy", "networks", "actions"]) {
    if (!manifest[key]) fail(`Missing required top-level key '${key}'`);
  }

  // Check networks + front_man
  const netEntries = Object.entries(manifest.networks || {});
  if (netEntries.length === 0) fail("No networks declared");
  for (const [netId, netCfg] of netEntries) {
    if (!netCfg.front_man) fail(`Network '${netId}' missing front_man`);
    if (!netCfg.hocon) fail(`Network '${netId}' missing hocon network path`);
    const netPath = path.join(PUBLIC_DIR, String(netCfg.hocon).replace(/^\//, ""));
    if (!fs.existsSync(netPath)) {
      fail(`Missing compiled network JSON: ${netCfg.hocon}`);
    } else {
      const netJson = JSON.parse(fs.readFileSync(netPath, "utf8"));
      const hasFrontMan = (netJson.tools || []).some(
        (t) => t.name === netCfg.front_man && t.front_man === true
      );
      if (!hasFrontMan) {
        fail(`Network '${netId}' front_man '${netCfg.front_man}' not found in ${netCfg.hocon}`);
      } else {
        pass(`Network '${netId}' verified (front_man=${netCfg.front_man})`);
      }
    }
  }

  // Check actions module and effect classifications
  const modPath = path.join(PUBLIC_DIR, String(manifest.actions?.module || "").replace(/^\//, ""));
  if (!fs.existsSync(modPath)) {
    fail(`Missing actions module: ${manifest.actions?.module}`);
  } else {
    pass(`Actions module exists (${manifest.actions.module})`);
  }

  const tools = manifest.actions?.agentTools || [];
  if (tools.length === 0) fail("No agentTools declared in actions");
  for (const tool of tools) {
    if (!tool.name || !tool.name.startsWith("website_")) {
      fail(`Tool '${tool.name}' should use website_* naming convention`);
    }
    if (!VALID_EFFECTS.has(tool.effect)) {
      fail(`Tool '${tool.name}' has invalid effect '${tool.effect}'`);
    }
    if (!tool.parameters) {
      fail(`Tool '${tool.name}' missing JSON Schema parameters`);
    }
  }
  pass(`${tools.length} agentTools verified with valid effect classifications`);
}

// Check /.well-known/agent-network.json directory
const networkDirRel = ".well-known/agent-network.json";
console.log(`\nChecking federation directory (${networkDirRel})...`);
const networkDirPath = path.join(PUBLIC_DIR, networkDirRel);
if (!fs.existsSync(networkDirPath)) {
  fail(`Missing federation directory: ${networkDirPath}`);
} else {
  try {
    const dirJson = JSON.parse(fs.readFileSync(networkDirPath, "utf8"));
    if (!dirJson.network_name) fail("agent-network.json missing 'network_name'");
    if (!dirJson.version) fail("agent-network.json missing 'version'");
    if (!Array.isArray(dirJson.peers) || dirJson.peers.length === 0) {
      fail("agent-network.json 'peers' must be a non-empty array");
    } else {
      for (const peer of dirJson.peers) {
        if (!peer.id || !peer.name || !peer.manifest_url) {
          fail(`agent-network.json peer entry missing id/name/manifest_url: ${JSON.stringify(peer)}`);
        }
      }
      pass(`Valid federation directory with ${dirJson.peers.length} peer(s)`);
    }
  } catch (err) {
    fail(`Invalid JSON in ${networkDirRel}: ${err.message}`);
  }
}

console.log(
  errors === 0
    ? "\nALL 3 OPEN AGENTIC WEB SITES PASSED CONFORMANCE CHECKS!"
    : `\nValidation failed with ${errors} error(s).`
);
process.exit(errors === 0 ? 0 : 1);
