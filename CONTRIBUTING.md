# Contributing to React Turnstile

Thank you for your interest in contributing! This guide will help you get started with our development workflow.

## Prerequisites

- **Node.js 24+** (pinned in `.node-version`; we recommend [nvm](https://github.com/nvm-sh/nvm))
- **pnpm 11** (managed via `packageManager` - run `corepack enable` if `pnpm` is not available)

## Quick Start

```bash
# Clone the repository
git clone https://github.com/marsidev/react-turnstile.git
cd react-turnstile

# Install dependencies
pnpm install

# Start development server (builds library with HMR + starts Next.js demo)
pnpm dev
```

The dev server will start:

- Library build with hot module replacement (via tsdown)
- Next.js demo app on port 3333

Visit [http://localhost:3333](http://localhost:3333) to see the demo. To work on the docs and playground site (`site/`) instead, run `pnpm site:dev`.

## Development Workflow

### TypeScript v7 (Go Implementation)

We use **TypeScript v7** (currently in preview, written in Go) for type-checking and type-aware linting. This provides significant performance improvements over traditional TypeScript.

```bash
# Build the library first (required for type-aware linting)
pnpm lib:build

# Run type checking with tsgo
pnpm typecheck
```

**Important:** Type-aware linting requires built `.d.ts` files for cross-package type resolution in our monorepo setup. Always build before running type checks in CI.

### Linting and Formatting

We use **Oxlint** and **Oxfmt** for linting and formatting.

```bash
# Fix all linting and formatting issues
pnpm fix

# Check without modifying files (for CI)
pnpm check

# Individual commands
pnpm lint          # Fix linting issues
pnpm lint:check    # Check linting only
pnpm format        # Format files
pnpm format:check  # Check formatting only
pnpm typecheck     # Type check all packages
```

### Running Tests

```bash
# Run all tests
pnpm test

# Integration tests only
pnpm test:integration

# E2E tests only
pnpm test:e2e

# One E2E suite at a time
pnpm test:e2e --project=nextjs   # the library, through the Next.js demo
pnpm test:e2e --project=site     # the site, built and served in workerd
```

Playwright starts both apps itself, so the tests always run against your checkout.
The `site` project builds the site first, which makes its first run slower.
On a fresh setup, install the Playwright browser binary once before running E2E tests: `pnpm exec playwright install chromium`.

### Pre-commit Hooks

`simple-git-hooks` is installed automatically on `pnpm install` (via the `prepare` script). On each commit it runs `nano-staged`, which lints and formats **only your staged files** — fast, while the full lint/format/typecheck stays in CI.

```bash
# Runs automatically on git commit, on staged files only:
# - oxlint --fix
# - oxfmt
```

## Project Structure

```
.
├── packages/lib/          # Library source code (@marsidev/react-turnstile)
│   ├── src/               # Source code
│   ├── test/              # Integration tests (Vitest)
│   ├── dist/              # Build output
│   └── package.json       # Library package config
├── demos/nextjs/          # Next.js demo app (drives the `nextjs` E2E suite)
├── site/                  # Docs & interactive playground site (Cloudflare Workers / workerd)
├── docs/                  # Documentation
└── test/                  # E2E tests (Playwright: `e2e/` and `site/`)
```

## Making Changes

1. **Fork** the [repository](https://github.com/marsidev/react-turnstile/fork) and clone it
2. **Create a branch** from `main` for your changes
3. **Make your changes** with clear, focused, **signed** commits (see below)
4. **Build and run checks** before pushing: `pnpm lib:build && pnpm check && pnpm test`
5. **Add a changeset** for any user-facing change: `pnpm changeset`
6. **Test your changes** with the demo app (`pnpm dev`) or docs/playground site (`pnpm site:dev`)
7. **Submit a PR** with a clear description

**Keep in mind:**

- **Signed commits:** `main` requires [verified commit signatures](https://docs.github.com/en/authentication/managing-commit-signature-verification/signing-commits) (SSH or GPG). Please sign your commits before opening a PR.
- **Zero runtime dependencies:** `packages/lib` has no runtime dependencies (only `react`/`react-dom` peers) - please keep it that way.
- **Exact versions:** `pnpm-workspace.yaml` enforces `saveExact: true`, so any dev dependency updates should use exact versions (no `^` ranges).

## Changesets

Releases are automated with [Changesets](https://github.com/changesets/changesets) and published from CI via npm OIDC.

If your PR changes the published package (`@marsidev/react-turnstile`), add a changeset:

```bash
pnpm changeset
```

Pick the bump type (patch / minor / major) and write a short, user-facing changelog line. Commit the generated file in `.changeset/`. Changes that don't affect the package (docs, demo, CI, internal tooling) don't need one.

You don't need to publish anything — **releases are cut by the maintainers**. The changeset you include is just what feeds the version bump and changelog when a release is later published.

## Resources

- **[📖 Documentation](https://turnstile.marsidev.com/docs)**
- **[🕹️ Playground](https://turnstile.marsidev.com/)**
- **[📦 NPM Package](https://npm.im/@marsidev/react-turnstile)**

## Editor Setup

### VS Code (or any editor based on VS Code)

Install the recommended extensions (you'll be prompted):

- **Oxc** (`oxc.oxc-vscode`) - Linting and formatting
- **TypeScript Native Preview** (`typescriptteam.native-preview`) - TypeScript v7 support

These extensions will provide:

- Auto-formatting on save
- Real-time linting
- Type errors
- Import sorting

## Troubleshooting

### Type-aware linting is slow

Enable debug logging to see which files are causing issues:

```bash
OXC_LOG=debug pnpm lint:check
```

Look for programs with unusually high file counts in the output.

### Build fails with type errors

Make sure you've built the library first:

```bash
pnpm lib:build
pnpm typecheck
```

## Questions?

- Open an [issue](https://github.com/marsidev/react-turnstile/issues/new)
- Check existing [discussions](https://github.com/marsidev/react-turnstile/discussions)

## License

By contributing, you agree that your contributions will be licensed under the MIT License.
