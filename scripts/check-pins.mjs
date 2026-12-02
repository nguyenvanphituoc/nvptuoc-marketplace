// Fails when a marketplace pin is inconsistent: ref must point at sha, submodule must sit on sha,
// plugin.json version must equal the tag, and marketplace.json must carry no stray `version`.
import { readFileSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";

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
if (errors.length) { console.error(errors.map((e) => "✘ " + e).join("\n")); process.exit(1); }
console.log("pins ok");
