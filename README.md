# nvptuoc-marketplace

A [Claude Code plugin marketplace](https://code.claude.com/docs/en/plugin-marketplaces) that lists two plugins: **Shape Up SDLC** and **Architecture Principles**.

This repository is only a catalog. Each plugin lives in its own repository, with its own issues, pull requests and releases. The catalog points at one tested release of each plugin.

- [Plugins](#plugins)
- [Install](#install)
- [Get updates](#get-updates)
- [How it fits together](#how-it-fits-together)
- [How a release reaches you](#how-a-release-reaches-you)
- [Repository layout](#repository-layout)
- [Contributing](#contributing)

## Plugins

| Plugin | What it does | Source repository | Needs |
|---|---|---|---|
| `shapeup-sdlc-plugin` | Shape Up delivery loop for Claude Code: shaping, intake, orient, scope mapping, build, evaluation and QA | [shapeup-sdlc-plugin](https://github.com/nguyenvanphituoc/shapeup-sdlc-plugin) | Node |
| `architecture-principles` | Coded architecture rules with per-stack profiles, and a change workflow checked by a script | [architecture-principles-plugin](https://github.com/nguyenvanphituoc/architecture-principles-plugin) | Node, git |

The pinned version of each plugin is in [`.claude-plugin/marketplace.json`](.claude-plugin/marketplace.json).

## Install

In Claude Code:

```text
/plugin marketplace add nguyenvanphituoc/nvptuoc-marketplace
/plugin install shapeup-sdlc-plugin@nvptuoc-marketplace
/plugin install architecture-principles@nvptuoc-marketplace
```

From a terminal:

```bash
claude plugin marketplace add nguyenvanphituoc/nvptuoc-marketplace
claude plugin install architecture-principles@nvptuoc-marketplace
```

The repositories are public, so no GitHub sign-in is needed.

### Codex CLI and the ChatGPT desktop app

`shapeup-sdlc-plugin` installs on Codex from release 6.1.0 on (Architecture Principles is Claude Code only for now):

```bash
codex plugin marketplace add nguyenvanphituoc/nvptuoc-marketplace
```

Then open `/plugins` in Codex (the Plugins directory in the ChatGPT desktop app), install `shapeup-sdlc-plugin`,
start a new session, and review and trust the plugin's hooks (`/hooks`, or Settings › Hooks in the app). Codex
reads [`.agents/plugins/marketplace.json`](.agents/plugins/marketplace.json); it lists a plugin only at a release
that carries a Codex manifest, pinned to the same tag and commit as the Claude catalog. ChatGPT on the web and the
Codex IDE extension are not supported.

> **Moving from the old marketplace?** If you added `nguyenvanphituoc/shapeup-sdlc-plugin` as a marketplace before, remove it first, then add this one:
> `/plugin marketplace remove nvptuoc-marketplace`, then the commands above.

## Get updates

Claude Code does not update marketplaces in the background unless you turn that on. To pick up new releases:

```text
/plugin marketplace update nvptuoc-marketplace
```

To turn on automatic updates, open `/plugin`, choose **Marketplaces**, select `nvptuoc-marketplace` and enable auto-update.

You get a new copy of a plugin only when its version number changes.

## How it fits together

```mermaid
flowchart LR
    user["You, in Claude Code"]

    subgraph mkt["nvptuoc-marketplace (this repository)"]
        json[".claude-plugin/marketplace.json<br/>plugin name, repository, tag, commit"]
        sub["plugins/ (git submodules)<br/>for maintainers working locally"]
    end

    subgraph p1["shapeup-sdlc-plugin repository"]
        t1["tag v6.0.1"]
    end

    subgraph p2["architecture-principles-plugin repository"]
        t2["tag v0.1.0"]
    end

    user -- "1. marketplace add / update" --> json
    json -- "2. install from pinned commit" --> t1
    json -- "2. install from pinned commit" --> t2
    sub -. "same commits, local editing only" .-> t1
    sub -. "same commits, local editing only" .-> t2
```

- `marketplace.json` names each plugin's GitHub repository, its release tag (`ref`) and that tag's exact commit (`sha`). Claude Code installs the commit, so a moved tag cannot change what you get.
- The `plugins/` folder holds the same commits as git submodules. Claude Code does not read it; it is there so maintainers can clone everything at once.

## How a release reaches you

```mermaid
sequenceDiagram
    autonumber
    actor M as Plugin maintainer
    participant P as Plugin repository
    participant K as This repository
    actor U as You

    M->>P: Merge pull requests, bump version in plugin.json
    M->>P: Push tag vX.Y.Z
    P->>P: release.yml checks tag = version, runs tests, creates a GitHub release
    P-->>K: Signal "plugin-released"
    Note over K: A daily scheduled run also checks, in case the signal is missed
    K->>K: sync-plugins.yml finds the new tag, updates ref, sha and submodule
    K->>K: Opens a pull request, CI checks every pin
    M->>K: Reviews and merges
    U->>K: /plugin marketplace update
    K-->>U: New plugin version installed
```

## Repository layout

```text
.claude-plugin/marketplace.json   the catalog: one entry per plugin, pinned by tag and commit
.agents/plugins/marketplace.json  the Codex catalog: the same pins, for plugins whose release carries a Codex manifest
plugins/<name>/                   git submodule of each plugin, at the pinned commit
scripts/sync-plugins.mjs          finds new plugin releases and updates the pins
scripts/check-pins.mjs            checks tag, commit, submodule and version agree, in both catalogs
scripts/codex-catalog.mjs         how a Codex entry is derived from a Claude pin
.github/workflows/sync-plugins.yml   runs the sync on a release signal, daily, or by hand
.github/workflows/ci.yml          validates the catalog on every pull request
```

Working on several plugins at once:

```bash
git clone --recurse-submodules https://github.com/nguyenvanphituoc/nvptuoc-marketplace
cd nvptuoc-marketplace
claude plugin validate . --strict
claude --plugin-dir plugins/architecture-principles   # load one plugin from your working copy
```

Make your changes inside the plugin's own repository (each submodule is a full clone of it), not in this one.

## Contributing

- **A bug or an idea for one plugin:** open it in that plugin's repository (links in [Plugins](#plugins)).
- **Adding a new plugin to the catalog, or a problem with installing:** see [CONTRIBUTING.md](CONTRIBUTING.md).
- **Security issue:** see [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE). Each plugin carries its own license in its repository.
