# Test matrix — MDGraph 1.0.0

Runner: `npm test` (TypeScript compile + `node --test`), Node v24.22.1. Result: **49 PASSOU / 0 FALHOU / 0 PENDENTE / 0 BLOQUEADO**.

| ID | Area | Description | Expected | Obtained | Status |
|----|------|-------------|----------|----------|--------|
| T-01 | parser | Frontmatter title + inline tag list | parsed, body intact | as expected | PASSOU |
| T-02 | parser | Frontmatter dash tag list | `[one, two]` | as expected | PASSOU |
| T-03 | parser | No frontmatter | empty data, body unchanged | as expected | PASSOU |
| T-04 | parser | Wikilink alias + anchor | alias/anchor split | as expected | PASSOU |
| T-05 | parser | Markdown links: local only, skip external/images/anchors | 1 link | as expected | PASSOU |
| T-06 | parser | Links in fenced/inline code ignored | only real link counted | as expected | PASSOU |
| T-07 | parser | Tags skip headings/code, normalized | `[demo, project/alpha]` | as expected | PASSOU |
| T-08 | parser | Headings outside fences only | `[A, B]` | as expected | PASSOU |
| T-09 | parser | Title precedence frontmatter > H1 > fallback | FM / H1 / fb | as expected | PASSOU |
| T-10 | parser | Word count | 3 for "one two three" | as expected | PASSOU |
| T-11 | parser | Link line numbers 1-based | line 2 | as expected | PASSOU |
| T-12 | graph | Scan finds 5 notes, sorted, name index | 5, first Alpha.md | as expected | PASSOU |
| T-13 | graph | Broken link with source/line | Bad.md → Nowhere | as expected | PASSOU |
| T-14 | graph | Backlinks across folders (wiki + markdown) | Home + sub/Beta | as expected | PASSOU |
| T-15 | graph | Orphan detection | only Lonely.md | as expected | PASSOU |
| T-16 | graph | Stats aggregates + hub ranking | notes 5, broken 1, orphan 1 | as expected | PASSOU |
| T-17 | graph | Tag index grouping | core → Alpha.md | as expected | PASSOU |
| T-18 | graph | DOT export nodes + resolved edge | edge present | as expected | PASSOU |
| T-19 | search | Ranking by match count, first line | A.md first, 3 matches | as expected | PASSOU |
| T-20 | search | Empty query rejected; tag filter works | throws / 1 / 0 hits | as expected | PASSOU |
| T-21 | scanner | Missing directory rejected | throws | as expected | PASSOU |
| T-22 | graph | Self-link is not a backlink | 0 backlinks | as expected | PASSOU |
| T-23 | graph | Case-insensitive wikilink resolution | 0 broken | as expected | PASSOU |
| T-24 | config | Invalid JSON → clean error | "not valid JSON" | as expected | PASSOU |
| T-25 | config | Unknown key rejected | "unknown key" | as expected | PASSOU |
| T-26 | config | Wrong-typed values rejected | both throw | as expected | PASSOU |
| T-27 | config | Ignore list excludes folder | only A.md scanned | as expected | PASSOU |
| T-28 | report | HTML escapes malicious title | no raw script tag | as expected | PASSOU |
| T-29 | report | JSON report parses, stats/notes correct | notes 2 | as expected | PASSOU |
| T-30 | report | Text report lists broken link | "A.md:2 -> Ghost" | as expected | PASSOU |
| T-31 | cli | --version / --help exit 0 | 1.0.0 / usage | as expected | PASSOU |
| T-32 | cli | Unknown command exit 2, clean error | exit 2 | as expected | PASSOU |
| T-33 | cli | Missing vault exit 2, no stack trace | exit 2 | as expected | PASSOU |
| T-34 | cli | check on demo vault exit 1, names broken target | "Missing Note" | as expected | PASSOU |
| T-35 | cli | scan lists 5 example notes | "5 note(s)" | as expected | PASSOU |
| T-36 | cli | search finds checklist in Alpha | projects/Alpha.md | as expected | PASSOU |
| T-37 | cli | backlinks of Home | Alpha + Setup | as expected | PASSOU |
| T-38 | cli | stats --json parseable, counts exact | 5/1/1 | as expected | PASSOU |
| T-39 | cli | graph --format json marks broken edge | broken edge present | as expected | PASSOU |
| T-40 | cli | report --format html includes counts | "Broken: 1" | as expected | PASSOU |
| T-41 | cli | Repeated check runs deterministic | identical output | as expected | PASSOU |

## Defect found by the suite and fixed before delivery
- **Orphan definition:** a note whose only outgoing link was broken counted as an orphan (T-15/T-16 failed on first run: 2 orphans instead of 1). Fixed in `graph.ts`: orphans now require zero outgoing links of any kind. Retest: 41/41.

## Regressões da auditoria independente (22/12/2026) — todas corrigidas e cobertas
| ID | Area | Description | Expected | Obtained | Status |
|----|------|-------------|----------|----------|--------|
| T-42 | parser | Markdown links p/ anexos (.png/.pdf/.zip/.txt) ignorados | só B.md conta | as expected | PASSOU |
| T-43 | parser | Percent-encoding malformado não lança exceção | 1 link, sem crash | as expected | PASSOU |
| T-44 | parser | Lista inline de frontmatter sem `]` → erro limpo | throws "malformed frontmatter" | as expected | PASSOU |
| T-45 | parser | Offset de linha do frontmatter aplicado | linha 6 (2+4) | as expected | PASSOU |
| T-46 | graph | Link quebrado reporta a linha do ARQUIVO (com frontmatter) | linha 8 | as expected | PASSOU |
| T-47 | graph | Link %-malformado vira quebrado, vault inteiro escaneia | 2 notas, 1 quebrado | as expected | PASSOU |
| T-48 | cli | Flag desconhecida → exit 2 limpo | "unknown option" | as expected | PASSOU |
| T-49 | cli | `--format` sem valor → exit 2 limpo | "needs a value" | as expected | PASSOU |

Auditoria independente v1 reprovou com 3 Médias + 2 Baixas (filtro de extensões, offset de linha, decodeURIComponent sem guarda, frontmatter malformado silencioso, flags ignoradas). As 5 foram corrigidas com testes de regressão; reproduções originais do auditor re-executadas e confirmadas resolvidas.
