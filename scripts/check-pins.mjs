// Fails when a marketplace pin is inconsistent: ref must point at sha, submodule must sit on sha,
// plugin.json version must equal the tag, and marketplace.json must carry no stray `version`. The Codex
// catalog must be the one derived from those pins.
import { readFileSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { CODEX_PATH, isCodexManifest, codexEntry } from "./codex-catalog.mjs";

const mk = JSON.parse(readFileSync(".claude-plugin/marketplace.json", "utf8"));
const git = (...a) => execFileSync("git", a, { encoding: "utf8" }).trim();
const errors = [];
for (const p of mk.plugins) {
  const s = p.source;
  if (typeof s !== "object" || s.source !== "github") continue;
  if ("version" in p) errors.push(`${p.name}: remove "version" from marketplace.json (plugin.json owns it)`);
  const dir = `plugins/${p.name}`;
  if (!existsSync(dir)) { errors.push(`${p.name}: submodule ${dir} missing`); continue; }
  try {
    const tagSha = git("-C", dir, "rev-parse", `${s.ref}^{commit}`);
    if (tagSha !== s.sha) errors.push(`${p.name}: tag ${s.ref} is ${tagSha}, marketplace pins ${s.sha}`);
  } catch { errors.push(`${p.name}: tag ${s.ref} not found in submodule`); }
  const head = git("-C", dir, "rev-parse", "HEAD");
  if (head !== s.sha) errors.push(`${p.name}: submodule is at ${head}, marketplace pins ${s.sha}`);
  const ver = JSON.parse(execFileSync("git", ["-C", dir, "show", `${s.sha}:.claude-plugin/plugin.json`], { encoding: "utf8" })).version;
  if (`v${ver}` !== s.ref) errors.push(`${p.name}: plugin.json version ${ver} does not match ref ${s.ref}`);
}
// The Codex catalog: every entry is exactly the one derived from the Claude pin, and the pinned commit carries
// a Codex manifest Codex will select, at the tag's version, whose hooks file exists.
const codex = JSON.parse(readFileSync(CODEX_PATH, "utf8"));
if (codex.name !== mk.name) errors.push(`${CODEX_PATH}: name ${codex.name} differs from ${mk.name}`);
for (const c of codex.plugins ?? []) {
  const p = mk.plugins.find((x) => x.name === c.name);
  if (!p || typeof p.source !== "object") { errors.push(`${CODEX_PATH}: ${c.name} is not a pinned plugin of the Claude catalog`); continue; }
  if (JSON.stringify(c) !== JSON.stringify(codexEntry(p))) errors.push(`${CODEX_PATH}: ${c.name} does not match its Claude pin (${p.source.ref} ${p.source.sha}); run scripts/sync-plugins.mjs`);
  let m = null;
  try { m = JSON.parse(execFileSync("git", ["-C", `plugins/${c.name}`, "show", `${p.source.sha}:plugin.json`], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] })); } catch { /* absent */ }
  if (!isCodexManifest(m)) { errors.push(`${c.name}: ${p.source.ref} carries no Codex manifest (root plugin.json on the agent-plugins schema)`); continue; }
  if (`v${m.version}` !== p.source.ref) errors.push(`${c.name}: Codex plugin.json version ${m.version} does not match ref ${p.source.ref}`);
  const hooks = m.extensions?.["com.openai"]?.hooks;
  if (typeof hooks === "string") {
    try { execFileSync("git", ["-C", `plugins/${c.name}`, "cat-file", "-e", `${p.source.sha}:${hooks.replace(/^\.\//, "")}`], { stdio: "ignore" }); }
    catch { errors.push(`${c.name}: Codex hooks file ${hooks} is not in ${p.source.ref}`); }
  }
}
// And the other way: a pinned commit that carries a Codex manifest must be in the Codex catalog.
for (const p of mk.plugins) {
  if (typeof p.source !== "object" || p.source.source !== "github") continue;
  let m = null;
  try { m = JSON.parse(execFileSync("git", ["-C", `plugins/${p.name}`, "show", `${p.source.sha}:plugin.json`], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] })); } catch { /* absent */ }
  if (isCodexManifest(m) && !(codex.plugins ?? []).some((c) => c.name === p.name)) errors.push(`${CODEX_PATH}: ${p.name} ${p.source.ref} carries a Codex manifest but is not listed; run scripts/sync-plugins.mjs`);
}
if (errors.length) { console.error(errors.map((e) => "✘ " + e).join("\n")); process.exit(1); }
console.log("pins ok");
