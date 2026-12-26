# Contributing

Thanks for your interest in KnotTidy.

## Workflow

We use **GitHub Flow**. See [docs/GITHUB_FLOW.md](docs/GITHUB_FLOW.md) for branch names, pull requests, CI, tagging, and releases.

Windows desktop verification for release candidates lives in [docs/DESKTOP_QA.md](docs/DESKTOP_QA.md).

Short version:

1. Branch from `main` (`feat/…`, `fix/…`, `docs/…`, `chore/…`)
2. Open a PR into `main`
3. Keep CI green: `.github/workflows/ci.yml` runs typecheck, Vitest, the Vite build, `cargo check`, and `cargo test` on pull requests and `main`
4. Open the PR **Artifacts** tab and read `ci-test-report`
5. Releases are annotated git tags (`vMAJOR.MINOR.PATCH`) that trigger `.github/workflows/release.yml`

## License reminder

The entire repository, including the KnotTidy logo and app icons, is under the [MIT License](LICENSE).
