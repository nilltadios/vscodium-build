# Version update driver

Ports the local VSCodium build to a new VS Code release in one command, replacing the per-version
`port-<v>.sh`, `replay-port-<prev>.sh`, `merge-from-<prev>.sh` and `export-port-<v>.sh` scripts, and the hand-typed
`evidence/merge-files.txt`. Background and measurements: [analysis/SPEEDUP.md](../../analysis/SPEEDUP.md).

```bash
bash scripts/update/check-upstreams.sh   # first, on every build request: VS Code release AND VSCodium master
bash scripts/update/update.sh 1.142.0 1.143.0
```

`check-upstreams.sh` compares the newest workspace with both upstreams (exit 0 current, 10 new VS Code release,
11 VSCodium master moved, 12 both) and lists the VSCodium commits missing from the pin. `update.sh` refuses to
create a workspace while VSCodium master differs from the pin unless you choose: `--vscodium-commit <sha>` (port
onto it) or `--keep-vscodium-pin`. A VSCodium update without a new VS Code release is still a rebuild.

### New VSCodium commit

Our `patches/rebased/` are our own re-exports of VSCodium's patches. Carried forward, they would override every
VSCodium revision of an existing patch; only new files (new patches, `product.json`, the removal JSONs) would get
through. So when `--vscodium-commit` differs from the previous pin, `update.sh` reads the commit's
`upstream/stable.json` and starts from VSCodium's patches instead:

- targets `<prev>`: first builds `versions/<prev>-vscodium-<sha7>` in `vscodium-rebase` mode (VSCodium's patches
  as they are, plus our local `user/` patches, no replay of our old port, no merge; local fixes in
  `finalize-rebase-<prev>-<sha7>.mjs`), then ports from that workspace to `<new>` as usual;
- targets `<new>`: the `<new>` workspace itself is created in `vscodium-rebase` mode;
- anything else: stops.

Per-version conflict picks depend on the patch lineage, so `finalize-port-<new>-<sha7>.mjs` wins over
`finalize-port-<new>.mjs` when both exist. The rebase workspace is only typechecked, never built; the port's
typecheck takes Electron typings from the nearest built workspace along the `from_dir` chain. When the new release
needs a different Node, `update.sh` reuses a Containerfile from another workspace that pins that Node (tag and
digest), keeping a `Containerfile.bak-<date>`.

```bash
bash scripts/update/update.sh 1.143.1 1.144.0 --vscodium-commit ca7f7b44b5e5c3faa663f6cdc043998f71936653 \
  --workspace versions/1.144.0-vscodium-ca7f7b4 --release-version 1.144.00002
```

First run (2026-10-29): VSCodium ca7f7b4 on 1.143.1 applied with 0 rejected hunks and needed one local fix (an
unused private field); the port to 1.144.0 had 11 conflicts in 6 files (`finalize-port-1.144.0-ca7f7b4.mjs`).
Checks that VSCodium's revisions are now in effect: `workbench.modernUI` defaults to `false`, and
`extensions/theme-defaults/package.nls.json` names VSCodium instead of Visual Studio (the be70704 port has 4
"Visual Studio" mentions there, this one 0).

This creates `versions/1.143.0`. It copies the previous workspace's generic scripts (skipping version-named
one-offs and backups), overlays `scripts/update/workspace/`, reflinks caches and sources, fetches the new pins,
checks upstream VSCodium for a newer commit, and runs `scripts/port.sh`. The port ends with one report
(`evidence/port/report.md`): reject and merge counts, conflict markers left per file, the finalize error, and
TS errors from a typecheck against the new release's own dependencies.

Loop until the report says `clean`:

1. Resolve the listed conflicts in `versions/<new>/scripts/finalize-port-<new>.mjs` with `resolve()`/`edit()` from
   `port-lib.mjs` (example: `finalize/finalize-port-1.142.0.mjs`). Put a fix that will recur in
   `workspace/port-rules.mjs` instead; rules are idempotent and run on every port.
2. `bash versions/<new>/scripts/port.sh` (about 1 minute; reruns everything from scratch).

When the port is clean, `port.sh` exports `user/zzzz-port-<new>.patch`. It then reapplies the whole patch set
(`check-patches.sh`, all must apply) and checks that the result equals the porting tree (`tree-check.sh`).
Then `bash versions/<new>/scripts/release.sh DP-1` runs build → GUI smoke → STATUS.md. Review the screenshot,
record the review with `record-visual-review.mjs`, and finish with `release.sh --finish`, which runs
`verify-final.mjs` and the test-cleanup check. Copy the finished finalize to `scripts/update/finalize/` so a
replay can find it.

| File | Role |
| --- | --- |
| `update.sh` | create/resume a workspace, fetch, run `port.sh` |
| `workspace/port.sh` | the rerunnable port pipeline and report |
| `workspace/port-lib.mjs`, `port-rules.mjs` | finalize helpers; recurring resolutions (agent SDKs, policy-watcher fork + test factory, os-proxy-resolver globs, agent-host OTel removal) |
| `workspace/merge-files.mjs`, `merge-from.sh`, `replay-port.sh`, `port-rejects.mjs`, `prune-providers.mjs` | rebase leftovers → three-way merge against the previous patched tree; prune also removes provider modules and tests that import an already-removed module |
| `workspace/port-deps.sh` | `pnpm install --frozen-lockfile --ignore-scripts` of the root project (VS Code 1.146+; `npm ci` before), cached by input hash |
| `workspace/refresh-locks.sh` | re-resolves `pnpm-lock.yaml` of the root, `build`, `remote`, `extensions` (or the npm locks before 1.146) |
| `workspace/image-tag.sh` | builder tag `node-<v>[-pnpm-<v>]`; stops when `package.json` pins a pnpm the `Containerfile` does not |
| `workspace/vscodium-pnpm.mjs` | rewrites the work copies of VSCodium's `build.sh`/`prepare_vscode.sh` from npm to pnpm; fails if a line it expects is gone |
| `workspace/prepare-work.sh` | work tree from sources; drops VSCodium removal paths upstream already deleted (`evidence/absent-removals.txt`) |
| `workspace/export-port.sh`, `tree-check.sh`, `port-report.mjs` | export, reproduce check, report |
| `workspace/test-gui.sh`, `release.sh`, `write-status.mjs` | GUI smoke that polls up to 30 s; one-shot release; version-agnostic STATUS.md |
| `finalize/finalize-port-<v>.mjs` | per-version conflict picks, kept for replays |
| `verify-replay.sh` | regression test: replay 1.141.2 → 1.142.0 and compare with the original |
| `clean-workspaces.sh [--apply \| --purge LOG]` | after `release.sh --finish`: dry run by default; `--apply` moves every `work/`, `cache/` (except `cache/tools`, the pinned appimagetool/runtime) and all but the newest `dist/` to Trash, logs each entry in `logs/cleanup-<stamp>.tsv`, and removes superseded builder and Node base images; `--purge LOG` permanently deletes only the Trash entries that log lists. Next update starts with `restore-tree.sh` |
| `restore-tree.sh versions/<v>` | recreate a finished workspace's patched tree (and its Electron typings) from its `sources/` and `patches/rebased/` when `work/` was cleaned up, so `update.sh` can port from it; checks the patch hashes and that every patch applies |

### New pnpm version

When a release's `package.json` pins another pnpm (`packageManager`), `image-tag.sh` stops until the workspace
`Containerfile` has the same `PNPM_VERSION` and its tarball's `PNPM_SHA256`. Get the hash, checking the tarball
against the registry's `dist.integrity` first (the two `sha512-` lines must be equal), then rerun `update.sh`:

```bash
v=12.26.0; d=$(mktemp -d); curl -fsSL --retry 3 -o "$d/pnpm.tgz" "https://registry.npmjs.org/pnpm/-/pnpm-$v.tgz"
curl -fsSL "https://registry.npmjs.org/pnpm/$v" | jq -r .dist.integrity
echo "sha512-$(openssl dgst -sha512 -binary "$d/pnpm.tgz" | base64 -w0)"
sha256sum "$d/pnpm.tgz"
```

1.151.0 (2026-12-18): pnpm 12.26.0, SHA-256 `4eff4ee4b144497f0df99d822e7aa0d3a546fd5880bad155a87365bc7617ed64`.
Since 1.151 the pnpmfile also hashes `build/npm/headers`, which `port-deps.sh` copies into the porting install.

## Verification

```bash
bash scripts/update/verify-replay.sh
```

Expected: four `PASS` lines and exit 0. It checks that the replay's port report is clean, that
`zzzz-port-1.142.0.patch` is byte-identical to the original, that all 59 rebased patch hashes are identical, and that
the porting tree is identical (`diff -rq`, excluding `.git` and dependencies). A fresh run on 2026-10-17 took 74 s
from an empty workspace (port 67 s). The original 1.142.0 session took 26 minutes from request to build start.
It also reached 0 TS errors in the quick typecheck: with the new dependencies installed, the
`@hpke/core`/`libsodium-wrappers` false positives the 1.142.0 session had to reason around are gone. A
replay workspace is about 9 GB apparent size, mostly reflinks; remove it with `gio trash`.

Not exercised here: `release.sh` builds and the polling `test-gui.sh` were syntax-checked but not run, since
running them needs a full build and opens a window. The not-clean guard of `release.sh` and `write-status.mjs`
(on 1.142.0's real evidence) were run in a scratch copy.

## Shell-hang guard

`~/.claude/hooks/guard-shell-hangs.sh` (PreToolUse, registered in `~/.claude/settings.json`) denies the two
commands that cost the 1.142.0 session 15 minutes: an interpreter reading its program from an unfed stdin
(`python3 -` without heredoc, pipe or `<`), and `pgrep -f`/`pkill -f` whose pattern matches the command itself.
Test: `~/.claude/hooks/test-guard-shell-hangs.sh` (37 cases including both verbatim incident commands, exit 0).
Undo: restore `~/.claude/settings.json.bak-20261016T211238`.

`verify-replay.sh 1.142.0 1.143.1` (2026-10-22, after OTel removal moved into `port-rules.mjs`): port clean, 0 TS
errors, and the tree differs from the released 1.143.1 port in one file only. The released hand-written finalize
deleted the saved-chat test loop (`advertises and routes saved chat reads with exact URI identity`) along with the two
OTel tests in `protocolServerHandler.test.ts`; the rule removes just the two OTel tests. Test files are not shipped,
so the 1.143.10001 AppImage is unaffected. The default replay (1.141.2 → 1.142.0) still passes all four checks.
