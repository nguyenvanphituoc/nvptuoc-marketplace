# Contributing

Thanks for helping. This repository is a catalog: it does not hold plugin code. Most contributions belong in a plugin's own repository, so start by finding the right place.

- [Where does my change go?](#where-does-my-change-go)
- [Change an existing plugin](#change-an-existing-plugin)
- [Add a new plugin to the catalog](#add-a-new-plugin-to-the-catalog)
- [Change the marketplace itself](#change-the-marketplace-itself)
- [How releases work](#how-releases-work)
- [For maintainers](#for-maintainers)
- [Pull request rules](#pull-request-rules)
- [Code of conduct](#code-of-conduct)

## Where does my change go?

```mermaid
flowchart TD
    start(["I want to ..."])
    start --> q1{"Fix or improve<br/>a plugin that is listed?"}
    q1 -- yes --> a1["Open an issue or pull request<br/>in that plugin's repository"]
    q1 -- no --> q2{"Add a new plugin<br/>to the catalog?"}
    q2 -- yes --> a2["Open a 'New plugin' issue here,<br/>then a pull request here"]
    q2 -- no --> q3{"Install or update fails,<br/>or the catalog lists a wrong version?"}
    q3 -- yes --> a3["Open an issue here"]
    q3 -- no --> a4["Start a Discussion here"]
```

| Plugin | Issues and pull requests go to |
|---|---|
| `shapeup-sdlc-plugin` | [nguyenvanphituoc/shapeup-sdlc-plugin](https://github.com/nguyenvanphituoc/shapeup-sdlc-plugin) |
| `architecture-principles` | [nguyenvanphituoc/architecture-principles-plugin](https://github.com/nguyenvanphituoc/architecture-principles-plugin) |

Each plugin repository has its own `CONTRIBUTING.md` with its tests and rules. Read it before you start.

## Change an existing plugin

You never need write access to this repository to change a plugin. Your change reaches users through the plugin's next release.

```mermaid
sequenceDiagram
    autonumber
    actor C as You
    participant F as Your fork
    participant P as Plugin repository
    participant K as This repository

    C->>F: Fork and clone the plugin repository
    C->>C: Change, then run its tests and claude plugin validate . --strict
    C->>C: Try it: claude --plugin-dir .
    C->>P: Open a pull request
    P->>P: CI runs, then a maintainer reviews and merges
    Note over P: Your change waits in main until the next release tag
    P-->>K: Release tag triggers the catalog update (automatic)
```

Try your change locally without installing anything:

```bash
git clone https://github.com/<you>/<plugin-repository>
cd <plugin-repository>
claude plugin validate . --strict
claude --plugin-dir .
```

## Add a new plugin to the catalog

### Requirements

A plugin can be listed when all of these hold:

- [ ] It lives in its own **public** git repository (GitHub or any git host reachable over `https://`).
- [ ] `.claude-plugin/plugin.json` has `name`, `description`, `license` and a semver `version`.
- [ ] Releases are git tags `vX.Y.Z`, and each tag's `plugin.json` version equals the tag.
- [ ] `claude plugin validate . --strict` passes on the tag.
- [ ] It has a README that says what it does and what it needs (Node, Python, network access, other tools).
- [ ] It has an open source license compatible with MIT.
- [ ] Hooks and scripts make no network requests that are not described in the README.
- [ ] It does not depend on another plugin's files.

### Steps

```mermaid
flowchart LR
    a["1. Open a 'New plugin' issue<br/>(what it does, repository, first tag)"] --> b["2. A maintainer agrees<br/>in the issue"]
    b --> c["3. Pull request here:<br/>add the entry and the submodule"]
    c --> d["4. CI checks the pins"]
    d --> e["5. Merge: listed"]
    e --> f["6. Optional: add the release<br/>signal to your repository"]
```

1. Open an issue with the **New plugin** template.
2. Wait for a maintainer to agree in the issue, so your pull request is not wasted.
3. Open a pull request that adds one entry to `.claude-plugin/marketplace.json`:

   ```json
   {
     "name": "your-plugin",
     "source": {
       "source": "github",
       "repo": "owner/your-plugin",
       "ref": "v1.0.0",
       "sha": "<full 40-character commit of tag v1.0.0>"
     },
     "license": "MIT",
     "description": "One sentence: what it does and what it needs."
   }
   ```

   For a repository outside GitHub, use `{"source": "url", "url": "https://host/owner/your-plugin.git", "ref": "...", "sha": "..."}`.
   Do **not** add `version` to the entry: the version comes from your `plugin.json`.

   Then add the submodule at the same commit:

   ```bash
   git submodule add https://github.com/owner/your-plugin.git plugins/your-plugin
   git -C plugins/your-plugin checkout <sha>
   git add .gitmodules plugins/your-plugin .claude-plugin/marketplace.json
   ```

   Get the full commit of a tag with `git rev-parse "v1.0.0^{commit}"`.
4. CI runs `claude plugin validate . --strict` and `node scripts/check-pins.mjs`.
5. A maintainer merges.
6. Optional: to have new releases picked up within minutes instead of the next daily check, ask a maintainer to install the marketplace bot on your repository, then add the "Notify the marketplace" step from [How releases work](#how-releases-work) to your release workflow. Without it, the daily check still finds your new tags.

## Change the marketplace itself

The scripts, workflows and documentation of this repository take ordinary pull requests:

```bash
git clone --recurse-submodules https://github.com/nguyenvanphituoc/nvptuoc-marketplace
cd nvptuoc-marketplace
claude plugin validate . --strict
node scripts/check-pins.mjs
```

The scripts are plain Node with no dependencies.

Do not change a plugin's `ref`, `sha` or submodule by hand to ship a plugin change. That happens through the release flow below.

## How releases work

```mermaid
stateDiagram-v2
    direction LR
    [*] --> Merged: pull request merged in plugin repository
    Merged --> Tagged: maintainer bumps version, pushes tag vX.Y.Z
    Tagged --> Rejected: tag does not match plugin.json, or tests fail
    Rejected --> Merged: fix and tag again
    Tagged --> Proposed: catalog bot opens a pull request here
    Proposed --> Listed: CI green, maintainer merges
    Listed --> Installed: user runs /plugin marketplace update
    Installed --> [*]
```

1. **Plugin repository, on a tag push** (`.github/workflows/release.yml`): check the tag equals `plugin.json` `version`, run tests, run `claude plugin validate . --strict`, create the GitHub release, then notify this repository:

   ```yaml
   - id: app
     uses: actions/create-github-app-token@v2
     with:
       app-id: ${{ secrets.MARKETPLACE_APP_ID }}
       private-key: ${{ secrets.MARKETPLACE_APP_PRIVATE_KEY }}
       owner: nguyenvanphituoc
       repositories: nvptuoc-marketplace
   - name: Notify the marketplace
     run: >
       gh api repos/nguyenvanphituoc/nvptuoc-marketplace/dispatches
       -f event_type=plugin-released
       -f "client_payload[plugin]=${{ github.event.repository.name }}"
     env:
       GH_TOKEN: ${{ steps.app.outputs.token }}
   ```

2. **This repository** (`.github/workflows/sync-plugins.yml`) runs on that signal, every day, or by hand. For each plugin it finds the highest release tag, checks that tag's `plugin.json` version, and opens one pull request per plugin that changed: `release(<plugin>): vX.Y.Z`.
3. **CI** checks that every tag points at its `sha`, every submodule sits at its `sha`, and every version matches its tag.
4. **A maintainer merges.** Users get the release the next time they update the marketplace.

Rules that keep this safe:

- Users only receive a release when `version` changes. Every release bumps it.
- The catalog pins the commit, not only the tag, so moving a tag changes nothing for users.
- Pull requests from forks never see the bot's secrets.
- Pre-release tags (`v1.2.0-rc.1`) are ignored by the sync.

## For maintainers

- **Bot:** a GitHub App installed on this repository and on each plugin repository, with Contents and Pull requests read and write. Its ID and private key are stored as `MARKETPLACE_APP_ID` and `MARKETPLACE_APP_PRIVATE_KEY`. Its tokens only reach this repository and expire after one hour.
- **Merging release pull requests:** read the plugin's release notes linked in the pull request; check CI is green; merge.
- **Removing a plugin:** delete its entry and its submodule in one pull request (`git rm plugins/<name>`), and say why in the changelog.
- **Rolling back:** open a pull request that sets the plugin's `ref`, `sha` and submodule back to the previous release. Users get the older version only if its `version` differs from what they have, so prefer a new fixed release.

## Pull request rules

- Branch from `main` and keep one change per pull request.
- Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/): `feat:`, `fix:`, `docs:`, `ci:`, `release(<plugin>):`.
- Run `claude plugin validate . --strict` and `node scripts/check-pins.mjs` before you push.
- Fill in the pull request template.
- Update `CHANGELOG.md` when a plugin is added, removed or rolled back.

By contributing you agree your work is licensed under the [MIT License](LICENSE).

## Code of conduct

This project follows the [Contributor Covenant](https://www.contributor-covenant.org/version/2/1/code_of_conduct/). See [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).
