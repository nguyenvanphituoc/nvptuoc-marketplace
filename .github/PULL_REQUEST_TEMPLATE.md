## What this changes

<!-- One or two sentences. Link the issue: "Closes #12". -->

## Type

- [ ] New plugin in the catalog
- [ ] Plugin release (`release(<plugin>): vX.Y.Z`)
- [ ] Plugin removed or rolled back
- [ ] Marketplace scripts, workflows or docs

## Checks

- [ ] `claude plugin validate . --strict` passes
- [ ] `node scripts/check-pins.mjs` passes
- [ ] No `version` field added to `marketplace.json` entries
- [ ] Submodule and `sha` point at the same commit
- [ ] `CHANGELOG.md` updated (new, removed or rolled-back plugin)

## For a new plugin

- Repository:
- First tag and commit:
- What it needs on the user's machine (Node, Python, network, other tools):
- Agreed in issue: #
