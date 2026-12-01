# Contributing

Thank you for helping. quad formats and normalizes HTML, and changes markup only so far that a browser reads the same
document; [AGENTS.md](AGENTS.md) says what every change asks of it, from people and from agents alike. A vulnerability
is reported as [SECURITY.md](SECURITY.md) says, not in an issue.

## Before you start

An issue first, for anything larger than a fix: it saves work on a change that would not fit. What quad may change is
its contract in [README.md](README.md); a change of that contract starts there, and a change of what quad rewrites reads
`differential/` and `oracle/` first.

## Set up

Clone the repository and run these commands from its root with [mise](https://mise.jdx.dev) installed.

```sh
mise install
mise exec -- bun install --frozen-lockfile
mise exec -- ./check.sh
```

With mise activated in your shell (`mise activate`), you can omit the `mise exec --` prefix. On Windows, run
`./check.sh` in Git Bash.

[`mise.toml`](mise.toml) pins Bun, Node.js and gitleaks for local development and CI. The package requires Node.js
24.18.0 or later. The browser oracle needs Chromium: `chromium` on the `PATH`, or the program `QUAD_CHROMIUM` names.

## The gate

`./check.sh` passes before every commit. It checks the test-file names, types, the same tests under Bun and Node.js
with Bun's coverage, the browser oracle, that `dist/` is what the source builds, the package's exports, and that the
history and staged changes hold no secret. Run it on its own and read its exit status.

`dist/` is built output that the gate compares: rebuild it with `bun run build` in every commit that changes the code.

## Code and commits

- Everything in the repository is English: code, comments, documentation, commits.
- A commit says what it changes in its first line, and why in its body where that is not plain.
- Every test file lives directly in `tests/` or `differential/` and ends in `.test.ts`; the gate stops at any other.
- A change of behaviour is named in `CHANGELOG.md` under `## [Unreleased]`.

## Releasing

The maintainer versions, tags, publishes and pushes.

1. Set the version in `package.json`, and turn `## [Unreleased]` in `CHANGELOG.md` into `## [<version>] — <date>`.
2. Push `main` and wait for `check` on every system.
3. Tag the commit with an annotated tag, `git tag -a v<version> -m "quad <version>"`, and push the tag.
4. Publish from a clean tree with `npm publish`: `prepublishOnly` runs the type check, the tests under Bun and Node.js
   and the build first, and npm asks for 2FA.
5. Create the GitHub release of the tag, with the changes of `CHANGELOG.md` as its text. A fix of a vulnerability also
   gets its advisory in the Security tab.
6. Check it from outside: `npm view @mkorun/quad dist-tags` shows the version as `latest`.

## Pull requests

A pull request does one thing, with its tests and its documentation, and passes the gate. Contributions are under the
project's [ISC license](LICENSE).
