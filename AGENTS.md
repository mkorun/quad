# AGENTS.md

quad is an HTML formatter and normalizer: it changes markup only so far that a browser reads the same document
(README, "The contract").

## Read first

1. `README.md`: the contract (what quad may change), its options and its design scope.
2. `SECURITY.md` and `CHANGELOG.md`.
3. `differential/` and `oracle/` when a change touches what quad may rewrite.

## Principles

- **Look at how established tools solve it.** Before building a mechanism of your own, name the class of problem and
  how two or three leading tools of the same domain solve it; follow the proven pattern unless the difference is the
  point, and say which.
- **Every difference from the baseline earns its place.** The project names its baseline and keeps a table of where it
  differs, each row with what authors or users gain. A difference without a gain takes the baseline's behaviour.
- **A guarantee names its price.** Before a guarantee goes into the specification or the contract (a canonical form,
  an error instead of a fallback, linear work), say what it costs in speed, code and text, and measure it once it is
  built.
- **Order, precedence and state are written as procedures, and each has an independent reference from the first
  build on.** A rule is a procedure when it carries state across lines or tokens (containers, lazy continuation, block
  scalars, insertion modes), chooses between competing readings (precedence, flanking, the first rule that matches),
  or has steps whose order changes the output; a rule that one line or token decides alone is held by examples. For a
  format someone else defines, the reference is its executable authority (the yaml-test-suite, a browser), never a
  library or a rewrite by the same author. Otherwise it is a small implementation written from the specification
  alone, by another provider than the implementation's, sharing no code with it. A reference proves itself first:
  faults written by hand fail it, and its generator gives every distinction of the procedure a case that makes a
  wrong decision observable. It promises to read right what its generator produces, not every input: an input the
  generator cannot produce is no finding against it, and the reference needs no filter that refuses one.
- **When fixes keep growing in one place, the design is wrong.** A second round of findings in the same place, or a fix
  that only works around a cause (a compatibility promise kept by a workaround is one), means stop, step back, and
  prefer the redesign that deletes code.
- **Readable code before line count.** A budget cuts scope, never clarity.
- **The gate guards against mistakes, not against circumvention.** `./check.sh` runs every check, the same in CI, for
  developers and for isolated runners; it changes no tracked file, and generated files are compared in a check mode
  that does not write.
- **A comparison with the previous release accepts a change;** it is not kept as a permanent gate.
- **This repository is public and holds nothing private:** no names, paths or texts from outside it, from the material
  a task brings along, or from the sites that use it.
- **Every platform counts:** Linux, macOS and Windows. Tests do not rely on timing (no tight time limits, no waiting
  for file-system events) or on how a system spells a path.
- **Reviews are by a different provider than the author.**

## How we work

- Human-owned files: `package.json`, `bun.lock`, `bunfig.toml`, `tsconfig*.json`, `.github/`, `AGENTS.md`, `CLAUDE.md`,
  `LICENSE`. Agents never change them; they propose a diff.
- `dist/` is built output that the gate compares: rebuild it with `bun run build` in every commit that changes the code.
- `./check.sh` passes before every commit. Use the Bun and Node.js versions in `mise.toml`. The gate runs the same
  source tests under both runtimes, measures Bun coverage, and takes Chromium for the browser oracle from
  `QUAD_CHROMIUM`. Run the gate on its own and check its exit status; never pipe or chain it.
- Every test file lives directly in `tests/` or `differential/` and ends in lowercase `.test.ts`; the gate stops at
  any other file named like a test (`.test.`, `_spec.` and the like, in any case, ignored directories included).
- The human versions, tags, publishes and pushes.
