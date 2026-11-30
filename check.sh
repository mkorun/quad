#!/usr/bin/env bash
# The gate before every commit: test file names, types, tests on Bun and Node, the browser oracle (Chromium, from
# QUAD_CHROMIUM), a build that reproduces dist/, package exports, and secret scans of history and staged changes.
set -euo pipefail
cd "$(dirname "$0")"

if ! node_version=$(node --version); then
  echo 'check.sh: could not run node --version; install the Node.js version pinned in mise.toml' >&2
  exit 1
fi
bun -e '
const { node: required } = require("./package.json").engines
const actual = process.argv[1]
let supported
try {
	supported = Bun.semver.satisfies(actual, required)
} catch {
	console.error("check.sh: could not parse Node.js version " + actual + " on PATH")
	process.exit(1)
}
if (!supported) {
	console.error("check.sh: Node.js " + required + " is required by package.json; found " + actual + " on PATH")
	process.exit(1)
}
' -- "$node_version"

# Every test file lives directly in tests/ or differential/ and ends in lowercase .test.ts.
# Bun can discover tests through directory symlinks that Node's globs do not follow.
find . \( -name node_modules -o -name .git \) -prune -o \
  \( \( -type f -o -type l \) \( -iname '*[._]test.*' -o -iname '*[._]spec.*' \) -o \
     \( -type l -exec test -d '{}' \; \) \) -print0 |
  (
    invalid=0
    while IFS= read -r -d '' path; do
      if [[ -L $path ]]; then
        printf 'check.sh: symlink interferes with test discovery: %s\n' "$path" >&2
        invalid=1
      elif [[ ! $path =~ ^\./(tests|differential)/[^/]+\.test\.ts$ ]]; then
        printf 'check.sh: invalid test file name: %s\n' "$path" >&2
        invalid=1
      fi
    done
    exit "$invalid"
  )

./node_modules/.bin/tsc -p tsconfig.typecheck.json
bun test --coverage
bun run test:node
bun oracle/check.ts

scratch=$(mktemp -d)
trap 'rm -rf "$scratch"' EXIT
bun run build --outDir "$scratch/dist"
git diff --no-index --exit-code -- dist "$scratch/dist"
git diff --exit-code -- dist

# Read the exports from an isolated copy of the tarball, as a consumer would.
bun pm pack --ignore-scripts --quiet --filename "$scratch/quad.tgz"
packed="$scratch/node_modules/@mkorun/quad"
mkdir -p "$packed"
tar -xzf "$scratch/quad.tgz" --strip-components 1 -C "$packed"
cat > "$scratch/consumer.mjs" <<'JS'
import htmlFmt from '@mkorun/quad'

/** @type {import('@mkorun/quad').HtmlFmtOptions} */
const options = { stripComments: true }
const html = htmlFmt('<DIV><!-- comment -->a  b</DIV>', options)
if (html !== '<div>a b</div>') throw new Error(`Unexpected output from packed quad: ${html}`)
JS
tsc="$PWD/node_modules/typescript/bin/tsc"
(
  cd "$scratch"
  bun ./consumer.mjs
  node ./consumer.mjs
  node "$tsc" --strict --noEmit --allowJs --checkJs --module nodenext ./consumer.mjs
  node "$tsc" --strict --noEmit --allowJs --checkJs --module esnext --moduleResolution bundler ./consumer.mjs
)

if command -v gitleaks >/dev/null; then
  gitleaks_flags=(--redact --no-banner --log-level warn)
  gitleaks git . "${gitleaks_flags[@]}"
  gitleaks git . --pre-commit --staged "${gitleaks_flags[@]}"
elif [[ -n ${CI+x} ]]; then
  echo 'check.sh: gitleaks is required in CI; install the version pinned in mise.toml' >&2
  exit 1
else
  echo 'check.sh: gitleaks is left out without it'
fi
