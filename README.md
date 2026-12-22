# MDGraph

![MDGraph demo](assets/banner.svg)

**Map, audit and search a local Markdown knowledge base — wikilinks, backlinks, broken links, orphan notes and tags — from one zero-dependency CLI.**

Personal knowledge bases (Obsidian-style vaults, docs folders, team wikis, research notes) quietly rot: notes link to pages that were renamed or deleted, whole notes become unreachable orphans, and nobody knows which notes are the real hubs. MDGraph scans a folder of `.md` files, builds the full link graph and answers those questions in milliseconds — offline, with no account and no runtime dependencies. The `check` command is a CI gate: it exits `1` when any internal link is broken.

## Who it is for

- Anyone keeping notes in Markdown (Obsidian, Logseq exports, plain folders) who wants a health check without uploading anything.
- Documentation teams who want broken internal links to fail CI instead of reaching readers.
- Researchers and students who need backlinks, hub notes and full-text search across a local vault.

## Install

Requires Node.js ≥ 18 and npm (TypeScript is a build-time dev dependency only; the shipped CLI has **zero runtime dependencies**).

```bash
git clone https://github.com/Sampaio12/mdgraph.git
cd mdgraph
npm install
npm run build
npm link   # optional: makes `mdgraph` available globally
```

Without `npm link`, run it as `node dist/cli.js <command> ...`.

## Usage

```bash
mdgraph scan   <vault>                      # list every note with title, links, tags, words
mdgraph check  <vault>                      # exit 1 when an internal link is broken (CI)
mdgraph search <vault> <query> [--tag <t>]  # ranked full-text search
mdgraph backlinks <vault> <note>            # who links to this note?
mdgraph orphans <vault>                     # notes nobody links to and that link nowhere
mdgraph tags   <vault>                      # tag index with note counts
mdgraph stats  <vault>                      # notes, links, broken, orphans, hubs
mdgraph graph  <vault> [--format dot|json]  # link graph for Graphviz or tooling
mdgraph report <vault> [--format text|json|html] [--output file]
```

`<vault>` defaults to the current directory. Exit codes: `0` ok · `1` broken links found (`check`) · `2` usage or I/O error (always a clean one-line message, never a stack trace).

### Real output (from `examples/vault`, also in `docs/demo-output.txt`)

```text
Broken.md — "Broken" · 1 links · 26 words
Guides/Setup.md — "Setup" · 2 links · 18 words · #guide
Home.md — "Home" · 2 links · 19 words · #demo #index
Orphan.md — "Orphan" · 0 links · 17 words
projects/Alpha.md — "Alpha" · 2 links · 21 words · #project

5 note(s) in /home/hatch/workspace/github-projetos/mdgraph/examples/vault

Notes: 5
Links: 7
Broken: 1
Orphans: 1
Tags: 4
Words: 101
Most linked:
  Guides/Setup.md (2)
  Home.md (2)
  projects/Alpha.md (2)
Most linking:
  Guides/Setup.md (2)
  Home.md (2)
  projects/Alpha.md (2)

projects/Alpha.md:5 (3 match(es)) Status notes mention the word checklist twice: checklist, checklist. #project

Home.md has 2 backlink(s):
  Guides/Setup.md
  projects/Alpha.md

BROKEN Broken.md:3 -> Missing Note [wiki]
1 broken link(s) in 5 notes.
check exit code: 1
```

The example vault intentionally contains one broken link (`Broken.md` → `[[Missing Note]]`) and one orphan (`Orphan.md`) so every command has something real to show.

## What counts as a link

- **Wikilinks:** `[[Note]]`, `[[Note|alias]]`, `[[Note#heading]]`, `[[folder/Note]]` — resolved relative to the linking note, then the vault root, then by note name anywhere in the vault (case-insensitive).
- **Markdown links:** `[text](path/to/note.md)` — local `.md` targets only. External URLs (`http:`, `mailto:`), images and pure `#anchors` are ignored.
- Links and tags inside fenced code blocks or inline code are **not** counted — examples in your notes never create phantom links.
- **Tags:** `#tag` in text plus `tags:` in YAML frontmatter (inline `[a, b]` or dash list). Frontmatter `title:` wins over the first `# H1`.

## Configuration

Drop an optional `mdgraph.json` in the vault root:

```json
{ "ignore": ["node_modules", ".git", ".obsidian", "dist"], "checkExternal": false }
```

Unknown keys, wrong types and invalid JSON are rejected with a clean error — a typo can never silently change what gets scanned. External links are never fetched (no network, ever), so `checkExternal` is reserved and currently must stay `false`-compatible: it is validated but MDGraph makes no requests either way.

## Architecture

```text
src/
  types.ts    shared types + default config
  parser.ts   frontmatter subset, title/headings/links/tags extraction (fence-aware)
  scanner.ts  recursive vault walk, config loading/validation, link resolution
  graph.ts    broken links, backlinks, orphans, tag index, stats, DOT export
  search.ts   ranked full-text search with optional tag filter
  report.ts   text / JSON / HTML reports (all note content HTML-escaped)
  cli.ts      9 commands, clean exit codes 0/1/2
tests/        node:test suites: parser, graph/search, config/report, CLI end-to-end
examples/     a 5-note demo vault (1 intentional broken link, 1 orphan) + demo.sh
```

See `docs/architecture.md` for design decisions and `TESTES.md` for the full test matrix.

## Tests

```bash
npm test   # compiles src+tests and runs node:test — 49 tests
```

## Limitations (declared, not hidden)

- Frontmatter support is a deliberate subset (`key: value`, inline lists, dash lists under a key) — not a full YAML parser. An inline list missing its closing `]` is a clean error naming the file, never silent garbage.
- Markdown links to extension-less targets are only followed when they end in `.md` after resolution by name; ambiguous duplicate note names resolve to the first note in sorted path order.
- No external-link checking by design: MDGraph never touches the network.

## Contributing

Issues and PRs are welcome. Please run `npm test` before opening a PR and add a test for any parser or graph change.

## License

MIT © Marcelo Sampaio Rego — see `LICENSE`.
