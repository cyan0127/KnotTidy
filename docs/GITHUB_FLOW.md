# GitHub Flow

This repo uses **GitHub Flow**: one long-lived branch (`main`), short-lived topic branches, pull requests, and version tags for releases.

## Branches

| Branch | Role |
|--------|------|
| `main` | Always typechecks, tests, and builds. Default branch. |
| `feat/…` | New feature or UX work |
| `fix/…` | Bug fix |
| `docs/…` | Docs-only changes |
| `chore/…` | Build, tooling, repo hygiene |

Do **not** keep a permanent `develop` or Git-Flow-style `release/*` line unless we later need parallel store version lines.

## Day-to-day

1. Start from an up-to-date `main`:
   ```bash
   git checkout main
   git pull origin main
   ```
2. Create a short-lived branch:
   ```bash
   git checkout -b feat/short-description
   ```
3. Commit in small, focused chunks.
4. Open a PR into `main` (self-review is fine for solo work — the PR is the record).
5. Keep CI green: GitHub Actions runs [`.github/workflows/ci.yml`](../.github/workflows/ci.yml) on pull requests and `main`. The job covers `npm run typecheck`, `npm test`, `npm run build`, `cargo check`, and `cargo test`. Docs-only paths (`docs/**`, `README*.md`, `PRD.md`, `CONTRIBUTING.md`) are ignored so documentation edits do not wait on the full gate. Workflow files under `.github/` still run CI.
6. Open the PR **Artifacts** tab and confirm `ci-test-report` is present for the latest head commit. The report lists pass/fail status and parsed test counts for all five checks.
7. Merge when green / reviewed, then delete the topic branch.

Keep branches short-lived. Prefer several small PRs over one long-running branch.

### Pull Request Artifacts

CI publishes `ci-test-report` to the PR **Artifacts** tab after every same-repo pull request run. The publish step always binds the report to the PR head commit:

```bash
gh pr-artifact publish "<PR URL>" \
  --name ci-test-report \
  --commit "<PR head SHA>" \
  --body-file test-report.md
```

For UI work, attach before/after screenshots to a Markdown artifact on the same PR:

```bash
gh extension install github/gh-pr-artifact
gh pr-artifact publish "<PR URL>" \
  --name ui-before-after \
  --commit "<PR head SHA>" \
  --body-file ui-report.md \
  --attach ./screenshots/before.png \
  --attach ./screenshots/after.png
```

Reference the images from `ui-report.md` with normal Markdown image syntax so the Artifacts tab can render them.

## Releases

1. Keep these three version fields in sync before tagging:
   - `package.json` → `"version"`
   - `src-tauri/tauri.conf.json` → `"version"`
   - `src-tauri/Cargo.toml` → `version`
2. Merge the release-ready work to `main`.
3. Complete the Windows checklist in [DESKTOP_QA.md](DESKTOP_QA.md) against the candidate build.
4. Tag from `main`:
   ```bash
   git tag -a vX.Y.Z -m "vX.Y.Z"
   git push origin vX.Y.Z
   ```
5. The `v*` tag triggers [`.github/workflows/release.yml`](../.github/workflows/release.yml), which builds the Windows `.msi` / `.exe` installers and `KnotTidy-portable-win-x64.zip`, writes `SHA256SUMS.txt`, and creates or updates the GitHub Release for that tag.

Tag format: `vMAJOR.MINOR.PATCH` (example: `v0.1.0`).

`workflow_dispatch` on `release.yml` builds the same Windows artifacts without creating a GitHub Release.

## Hotfixes

Use a `fix/…` branch off `main`, PR back to `main`, then tag a patch release if the build is distributed.

## What we are not doing (for now)

- Git Flow (`develop` / `release` / long-lived `hotfix`)
- Strict trunk-based development with mandatory feature flags and continuous deploy

Revisit if multiple maintainers or parallel production version lines appear.
