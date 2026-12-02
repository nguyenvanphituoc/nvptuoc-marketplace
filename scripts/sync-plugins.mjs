// For each github-sourced plugin: find the highest stable semver tag, and if it differs from the pin,
// rewrite ref+sha in marketplace.json and move the submodule. One plugin per run: `node sync-plugins.mjs <name>`
// or no argument for all. Prints one line per changed plugin: "<name> <tag>". Reads from GitHub every time;
// it never trusts a dispatch payload.
import { readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";

const path = ".claude-plugin/marketplace.json";
const mk = JSON.parse(readFileSync(path, "utf8"));
const only = process.argv[2];
const sh = (c, a) => execFileSync(c, a, { encoding: "utf8" }).trim();
const gh = (ep) => JSON.parse(sh("gh", ["api", "--paginate", ep]));
const semver = /^v(\d+)\.(\d+)\.(\d+)$/;
const key = (t) => t.match(semver).slice(1).map(Number);
const cmp = (a, b) => { const x = key(a), y = key(b); return x[0] - y[0] || x[1] - y[1] || x[2] - y[2]; };

let failed = false;
for (const p of mk.plugins) {
  const s = p.source;
  if (typeof s !== "object" || s.source !== "github" || (only && p.name !== only)) continue;
  const tags = gh(`repos/${s.repo}/tags`).map((t) => t.name).filter((n) => semver.test(n)).sort(cmp);
  const tag = tags.at(-1);
  if (!tag || cmp(tag, s.ref) <= 0) continue;
  const sha = gh(`repos/${s.repo}/commits/${tag}`).sha;
  const manifest = JSON.parse(Buffer.from(gh(`repos/${s.repo}/contents/.claude-plugin/plugin.json?ref=${sha}`).content, "base64").toString());
  if (`v${manifest.version}` !== tag) { console.error(`::error::${p.name}: tag ${tag} but plugin.json says ${manifest.version}; skipped`); failed = true; continue; }
  s.ref = tag; s.sha = sha;
  sh("git", ["-C", `plugins/${p.name}`, "fetch", "--tags", "origin"]);
  sh("git", ["-C", `plugins/${p.name}`, "checkout", sha]);
  console.log(`${p.name} ${tag}`);
}
writeFileSync(path, JSON.stringify(mk, null, 2) + "\n");
process.exit(failed ? 1 : 0);
