// The Codex catalog (.agents/plugins/marketplace.json) is derived from the Claude one: a plugin appears in it
// only at a release whose tree carries a Codex manifest (a root plugin.json on the agent-plugins schema), and
// always at the same tag and commit the Claude catalog pins. Codex reads this file before
// .claude-plugin/marketplace.json, and skips a Claude-style `github` source, so the entry is a git `url` source.
export const CODEX_PATH = ".agents/plugins/marketplace.json";
export const SCHEMA_PREFIX = "https://agent-plugins.org/schemas/";

/** Is this parsed root plugin.json a Codex manifest Codex will select? */
export const isCodexManifest = (m) => typeof m?.$schema === "string" && m.$schema.startsWith(SCHEMA_PREFIX);

/** The Codex entry for a Claude catalog entry pinned at ref/sha. */
export function codexEntry(p) {
  return {
    name: p.name,
    source: { source: "url", url: `https://github.com/${p.source.repo}.git`, ref: p.source.ref, sha: p.source.sha },
    policy: { installation: "AVAILABLE", authentication: "ON_INSTALL", products: ["codex", "chatgpt"] },
    category: "Coding",
  };
}

/** Put or remove a plugin's entry, keeping the Claude catalog's order. */
export function upsert(codex, claude, name, entry) {
  const others = codex.plugins.filter((x) => x.name !== name);
  const next = entry ? [...others, entry] : others;
  const order = claude.plugins.map((x) => x.name);
  codex.plugins = next.sort((a, b) => order.indexOf(a.name) - order.indexOf(b.name));
  return codex;
}
