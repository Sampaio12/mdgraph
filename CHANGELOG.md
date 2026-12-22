# Changelog

## [1.0.0] - 2026-12-22

- Initial release: vault scanner (fence-aware parser for wikilinks, Markdown links, tags, frontmatter subset), link graph (broken links, backlinks, orphans, tag index, hub stats, DOT/JSON export), ranked full-text search, text/JSON/HTML reports, 9-command CLI with exit codes 0/1/2, strict `mdgraph.json` config validation, 41 tests, demo vault with real output.
- Fix during development (found by the test suite): a note whose only outgoing link is broken was incorrectly reported as an orphan; orphans now require zero outgoing links of any kind.
- Fixes from the independent audit (v1 FAIL → corrected): markdown links to attachments (.png/.pdf/.zip/.txt) no longer counted as broken note links; broken-link line numbers now count frontmatter lines (file line, not body line); malformed percent-encoding in a link no longer aborts the whole scan (the link is reported broken); a frontmatter inline list without a closing ']' is now a clean error naming the file instead of silent garbage title/tags; unknown CLI options and value-less --format/--output/--tag now exit 2 with a clean message. Suite grew 41 → 49 tests.
