# Security

## Reporting

Do not open a public issue for a security problem.

- **In a plugin** (its hooks, scripts or skills): report it privately in that plugin's repository through **Security → Report a vulnerability**.
- **In this catalog** (a pin pointing at the wrong commit, the release bot, the workflows): report it privately here through **Security → Report a vulnerability**.

You will get an answer within 7 days.

## What the catalog guarantees

- Every plugin is pinned to a full commit (`sha`), not only a tag. A moved or deleted tag cannot change what users install.
- Pins only change through a reviewed pull request with green CI.
- The release bot's token reaches only this repository and expires after one hour. Pull requests from forks never receive it.

## What it does not guarantee

Listing a plugin is not a security audit of its code. Plugins run hooks and scripts on your machine with your permissions. Read a plugin's README and code before you install it.
