# Contributing

Where to look first:

| Path | What lives there |
| --- | --- |
| `plugins/concord/core/` | The charter and session-state logic, and `read-only.js`, the decision behind the read-only modes: `explain-pr`'s reading session and the confined agents and headless sessions of `review-until-approve` and `pr-to-merge`. `plugins/concord-codex/engine/` holds the same files, except the ones listed in `plugins/concord-codex/bin/bundle-exclusions.mjs` (`grep-sweep-reminder.js`, whose hook the Codex plugin does not register), plus the Codex adapters. |
| `plugins/concord/runtime/` | Modules the skills and hooks share, kept out of `core/` because they start vendor CLIs: `data-dir.js` (each skill's per-user data directory, created owner-only), `confined-agent.js` (starts a confined `claude -p` or `codex exec` agent and reads only its output file), `post-text.js` (escapes and scans agent text before a script posts it), `codex-servers.js` (the MCP server ids of the user's Codex `config.toml`), `watcher.js` (what the background watchers share: locks, the watch list, the notice list, the detached watcher loop, and what the `SessionStart` hooks print), and `spawn-cross-platform.js`. `node plugins/concord-codex/bin/bundle.mjs` copies the directory, without its tests, to `plugins/concord-codex/runtime/`, so it is required by the same relative path in both packages. `claude-read-only-guard.js`, the Claude read-only hook, starts no CLI; it is here because every skill that starts a confined Claude agent shares it, and a session or watcher may run the Codex package's copy of that skill for a Claude agent. |
| `plugins/concord/skills/` | The shared workflow skills (`SKILL.md` per skill, with a skill's own scripts and tests next to it). `node plugins/concord-codex/bin/bundle.mjs` copies them, without their tests, into the Codex package. |
| `plugins/concord/agents/` | Agent definitions for Claude Code. The reviewer and the implementer have the same text as a reference file in their skill, which Codex uses. |
| `plugins/*/hooks/`, `plugins/concord/adapters/`, `plugins/concord/commands/`, `plugins/concord-codex/commands/` | Per-harness glue and slash commands. Each plugin's `read-only-guard.js` is the `PreToolUse` hook of `explain-pr`'s reading session; the Codex one is also the hook of the confined agents and headless sessions the runtime launches with `codex exec` (Codex runs it only after the user trusts it in `/hooks`). The Claude one only loads `runtime/claude-read-only-guard.js`, which `confined-agent.js` registers directly for every `claude -p` agent. Both read-only guards and both plugins' session-state hooks require their plugin's `runtime/data-dir.js` (the state hooks to recognize a confined agent or headless session, where they do nothing), and both plugins' `session-state-injector.js` require their plugin's `runtime/watcher.js`, the background watchers' shared runtime, to show pending watcher lines at session start; moving or removing either file breaks those hooks, and moving `runtime/claude-read-only-guard.js` out of `runtime/` breaks every confined Claude agent from either package and the Claude plugin's `hooks/read-only-guard.js`, which loads it. A guard that fails to load exits 1, which Claude Code treats as a non-blocking error: a confined agent then reports `hook did not run`, but `explain-pr`'s reading session is left unconfined, and only the check `explain-pr` runs after `start` notices. |
| `plugins/concord/hooks/test/`, `plugins/concord/skills/*/test/`, `plugins/concord/runtime/test/` | The plugin test suite. |
| `docs/design/` | Design documents and decision records. |
| `scripts/dod.mjs` | The plugin-install end-to-end check, this repository's local definition of done. |
| `VERSION`, `scripts/release-version.mjs` | Release version and the script that applies it to every manifest. |
| `.github/workflows/` | CI. |

Run the tests with Node 22:

```sh
find plugins -path '*/test/*.test.js' -type f -print0 | xargs -0 -r node --test
(cd services/code-index && uv sync --extra dev && uv run pytest -v)
```

A plugin test creates a temporary directory with `tempDir(prefix)` from `plugins/concord/hooks/test/temp-dir.js`, which removes it when the test file's process exits; `temp-dir.test.js` fails on a test file that calls `mkdtemp` directly.

Open a pull request against `main`; CI runs the same checks for changes under `plugins/`, `services/` (each service has its own workflow), `VERSION`, and the marketplace manifests; CI does not run the plugin-install end-to-end tests or cover `scripts/dod.mjs`, so run `node scripts/dod.mjs` locally for changes to it, to `plugins/`, or to the marketplace manifests. Keep each PR to one coherent change.

## Versioning

Pull requests never edit `VERSION` or the version fields derived from it. After each merge, the `release-bump` workflow on `main` raises the beta version in one commit, and the `version-guard` check fails a pull request that edits them. The one exception is a maintainer's release pull request that sets a higher stable version; see [docs/design/plugin-versioning.md](docs/design/plugin-versioning.md).

## Review

Fix review comments that are rollout blockers (serious bugs, security issues, unmet acceptance criteria) before merging. Leave minor comments open while the pull request is in progress; just before merging, read them together once and file a ticket for each one worth keeping. A minor comment does not block a merge.

When you file a new issue, add the `good first issue` label if a first-time contributor could take it: it is small and self-contained, names the files to change and the change, has acceptance criteria a reader can understand without the project's history, and leaves no design question open. A triage issue that collects minor review comments, protocol work, and an issue with a design choice still open do not qualify.

Group small issues that change the same file or area into one pull request, including the tickets filed for minor review comments, and take the groups with the most issues first. Run groups in different areas in parallel when the files they change do not overlap. Within a group, mark each item that needs rule wording or a design, and give it to an agent of Opus-class or higher capability. The pull request body gives each issue it closes its own `Closes #n` line, or `Closes OWNER/REPOSITORY#n` for an issue in another repository, because GitHub closes only the first issue of a list such as `Closes #231, #235, #239`, and writes each related issue it leaves open as `Refs #n` or `Related: #n`, qualified the same way. After the merge, check that every issue meant to close is closed, using the `Closes` lines in the PR body; for one still open, record which acceptance criterion is unmet or why the keyword did not apply, and leave the decision to close it to the user.
