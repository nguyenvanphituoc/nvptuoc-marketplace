// For each github-sourced plugin: find the highest stable semver tag, and if it differs from the pin,
// rewrite ref+sha in marketplace.json and move the submodule. One plugin per run: `node sync-plugins.mjs <name>`
// or no argument for all. Prints one line per changed plugin: "<name> <tag>". Reads from GitHub every time;
// it never trusts a dispatch payload. The Codex catalog (.agents/plugins/marketplace.json) follows the same pins;
// when only its entry changed (the pin was already current), the line is "<name> <tag> codex".
import { readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { CODEX_PATH, isCodexManifest, codexEntry, upsert } from "./codex-catalog.mjs";

const path = ".claude-plugin/marketplace.json";
const mk = JSON.parse(readFileSync(path, "utf8"));
const codex = JSON.parse(readFileSync(CODEX_PATH, "utf8"));
const only = process.argv[2];
const sh = (c, a) => execFileSync(c, a, { encoding: "utf8" }).trim();
const gh = (ep) => JSON.parse(sh("gh", ["api", "--paginate", ep]));
const semver = /^v(\d+)\.(\d+)\.(\d+)$/;
const key = (t) => t.match(semver).slice(1).map(Number);
const cmp = (a, b) => { const x = key(a), y = key(b); return x[0] - y[0] || x[1] - y[1] || x[2] - y[2]; };

// The Codex entry follows the Claude pin: present only when the pinned commit carries a Codex manifest.
// Only "no such file" means no manifest: any other failure (network, rate limit) must stop the sync rather
// than drop the plugin from the Codex catalog.
const codexManifestAt = (repo, sha) => {
  let res;
  try { res = execFileSync("gh", ["api", `repos/${repo}/contents/plugin.json?ref=${sha}`], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }); }
  catch (e) {
    if (/HTTP 404|Not Found/.test(String(e.stderr ?? "") + String(e.stdout ?? ""))) return null;
    throw new Error(`${repo}@${sha}: cannot read plugin.json (${String(e.stderr ?? e.message).trim()})`);
  }
  return JSON.parse(Buffer.from(JSON.parse(res).content, "base64").toString());
};
const syncCodex = (p) => {
  const before = JSON.stringify(codex.plugins);
  const m = codexManifestAt(p.source.repo, p.source.sha);
  upsert(codex, mk, p.name, isCodexManifest(m) && `v${m.version}` === p.source.ref ? codexEntry(p) : null);
  return JSON.stringify(codex.plugins) !== before;
};

let failed = false;
for (const p of mk.plugins) {
  const s = p.source;
  if (typeof s !== "object" || s.source !== "github" || (only && p.name !== only)) continue;
  const tags = gh(`repos/${s.repo}/tags`).map((t) => t.name).filter((n) => semver.test(n)).sort(cmp);
  const tag = tags.at(-1);
  if (!tag || cmp(tag, s.ref) <= 0) { if (syncCodex(p)) console.log(`${p.name} ${s.ref} codex`); continue; }
  // Ask for the sha alone: the full commit carries every changed file's patch, and a large release commit is past
  // what execFileSync buffers.
  const sha = sh("gh", ["api", `repos/${s.repo}/commits/${tag}`, "-H", "Accept: application/vnd.github.sha"]);
  const manifest = JSON.parse(Buffer.from(gh(`repos/${s.repo}/contents/.claude-plugin/plugin.json?ref=${sha}`).content, "base64").toString());
  if (`v${manifest.version}` !== tag) { console.error(`::error::${p.name}: tag ${tag} but plugin.json says ${manifest.version}; skipped`); failed = true; continue; }
  s.ref = tag; s.sha = sha;
  sh("git", ["-C", `plugins/${p.name}`, "fetch", "--tags", "origin"]);
  sh("git", ["-C", `plugins/${p.name}`, "checkout", sha]);
  syncCodex(p);
  console.log(`${p.name} ${tag}`);
}
writeFileSync(path, JSON.stringify(mk, null, 2) + "\n");
writeFileSync(CODEX_PATH, JSON.stringify(codex, null, 2) + "\n");
process.exit(failed ? 1 : 0);
