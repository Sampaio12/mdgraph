# Architecture

## Design decisions

1. **Zero runtime dependencies.** The compiled CLI uses only the Node.js standard library. TypeScript and `@types/node` are dev-only, so `npm install` stays small and the supply-chain surface is the Node runtime itself.
2. **Fence-aware parsing.** Fenced code blocks and inline code spans are stripped before link/tag extraction, so documentation *about* wikilinks never creates phantom graph edges.
3. **Deterministic resolution.** A link target is resolved (1) relative to the linking note's folder, (2) relative to the vault root, (3) by bare note name in sorted-path order. The same vault always produces the same graph, byte-for-byte identical reports, and stable CI results (covered by a determinism test).
4. **Fail clean.** Every user-facing error (missing vault, invalid config, unwritable report path, unknown command/format) exits `2` with a one-line `error:` message. Broken links are data, not errors: `check` reports them and exits `1`.
5. **Escape at the boundary.** HTML reports escape every note-derived string with `escapeHtml`; JSON reports are produced only via `JSON.stringify` (no string-built JSON from note content).

## Data flow

`scanner.scanVault` walks the tree once and parses each note a single time (title, headings, links, tags, word count). `graph`, `search` and `report` are pure functions over the resulting `Vault` object; the CLI is a thin adapter that maps results to stdout and exit codes. This keeps every behaviour testable without spawning a process — the CLI suite then verifies only wiring, exit codes and output shape.
