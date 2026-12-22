#!/usr/bin/env node
import * as fs from "fs";
import * as path from "path";
import { scanVault, resolveLink, noteKey } from "./scanner";
import { backlinks, brokenLinks, graphStats, orphans, tagIndex, toDot } from "./graph";
import { searchVault } from "./search";
import { htmlReport, jsonReport, textReport } from "./report";
import { Note, Vault } from "./types";

const VERSION = "1.0.0";

const USAGE = `mdgraph ${VERSION} — Markdown knowledge-base graph & link checker

Usage:
  mdgraph <command> [vault] [options]

Commands:
  scan       List every note with title, links, tags and word count
  check      Fail (exit 1) when any internal link is broken — for CI
  search     Full-text search: mdgraph search <vault> <query> [--tag <tag>]
  backlinks  Who links to a note: mdgraph backlinks <vault> <note>
  orphans    Notes with no incoming and no outgoing links
  tags       Tag index with note counts
  stats      Vault statistics (notes, links, broken, hubs)
  graph      Link graph in DOT or JSON: --format dot|json
  report     Full report: --format text|json|html [--output <file>]

Options:
  --json          Machine-readable output where supported (scan/stats/tags/orphans)
  --format <f>    Output format for graph/report
  --output <file> Write report to a file instead of stdout
  --tag <tag>     Restrict search to a tag
  -h, --help      Show this help
  -v, --version   Show version

Exit codes: 0 ok · 1 broken links found (check) · 2 usage or I/O error
Vault defaults to the current directory. No network access is ever made.
`;

function fail(msg: string): never { console.error(`error: ${msg}`); process.exit(2); }

function findNote(vault: Vault, query: string): Note {
  const q = query.trim().toLowerCase().replace(/\.md$/i, "");
  const hit = vault.notes.find((n) => noteKey(n.relPath) === q || noteKey(path.posix.basename(n.relPath)) === q || n.title.toLowerCase() === q);
  if (!hit) fail(`note not found: ${query}`);
  return hit;
}

function main(argv: string[]): number {
  if (argv.length === 0 || argv.includes("-h") || argv.includes("--help")) { console.log(USAGE); return 0; }
  if (argv.includes("-v") || argv.includes("--version")) { console.log(VERSION); return 0; }
  const KNOWN_FLAGS = ["--json", "--format", "--output", "--tag", "-h", "--help", "-v", "--version"];
  const VALUE_FLAGS = ["--format", "--output", "--tag"];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("-") && a.length > 1 && !KNOWN_FLAGS.includes(a)) fail(`unknown option '${a}' (see --help)`);
    if (VALUE_FLAGS.includes(a) && (argv[i + 1] === undefined || argv[i + 1].startsWith("--"))) fail(`option '${a}' needs a value`);
  }
  const [command, ...rest] = argv;
  const known = ["scan", "check", "search", "backlinks", "orphans", "tags", "stats", "graph", "report"];
  if (!known.includes(command)) fail(`unknown command '${command}' (see --help)`);

  const flag = (name: string): string | undefined => { const i = rest.indexOf(name); return i >= 0 ? rest[i + 1] : undefined; };
  const has = (name: string) => rest.includes(name);
  const positional = rest.filter((a, i) => !a.startsWith("-") && rest[i - 1] !== "--format" && rest[i - 1] !== "--output" && rest[i - 1] !== "--tag");

  // Argument shapes differ per command: search/backlinks take an extra positional.
  let vaultPath = "."; let extra: string | undefined;
  if (command === "search" || command === "backlinks") {
    if (positional.length < 2) fail(`${command} needs <vault> and <${command === "search" ? "query" : "note"}>`);
    vaultPath = positional[0]; extra = positional.slice(1).join(" ");
  } else if (positional.length > 0) vaultPath = positional[0];

  let vault: Vault;
  try { vault = scanVault(vaultPath); } catch (e) { fail((e as Error).message); }

  switch (command) {
    case "scan": {
      if (has("--json")) { console.log(JSON.stringify(vault.notes.map((n) => ({ path: n.relPath, title: n.title, links: n.links.length, tags: n.tags, words: n.wordCount })), null, 2)); break; }
      for (const n of vault.notes) console.log(`${n.relPath} — "${n.title}" · ${n.links.length} links · ${n.wordCount} words${n.tags.length ? ` · #${n.tags.join(" #")}` : ""}`);
      console.log(`\n${vault.notes.length} note(s) in ${vault.root}`);
      break;
    }
    case "check": {
      const broken = brokenLinks(vault);
      if (broken.length === 0) { console.log(`OK: ${vault.notes.length} notes, no broken links.`); return 0; }
      for (const b of broken) console.log(`BROKEN ${b.from}:${b.line} -> ${b.target} [${b.kind}]`);
      console.log(`${broken.length} broken link(s) in ${vault.notes.length} notes.`);
      return 1;
    }
    case "search": {
      let hits;
      try { hits = searchVault(vault, extra!, flag("--tag")); } catch (e) { fail((e as Error).message); }
      if (has("--json")) { console.log(JSON.stringify(hits.map((h) => ({ path: h.note.relPath, matches: h.matches, line: h.firstLine, snippet: h.snippet })), null, 2)); break; }
      if (hits.length === 0) { console.log("No matches."); break; }
      for (const h of hits) console.log(`${h.note.relPath}:${h.firstLine} (${h.matches} match(es)) ${h.snippet}`);
      break;
    }
    case "backlinks": {
      const note = findNote(vault, extra!);
      const bl = backlinks(vault, note);
      console.log(`${note.relPath} has ${bl.length} backlink(s):`);
      for (const b of bl) console.log(`  ${b.relPath}`);
      break;
    }
    case "orphans": {
      const list = orphans(vault);
      if (has("--json")) { console.log(JSON.stringify(list.map((n) => n.relPath), null, 2)); break; }
      if (list.length === 0) console.log("No orphan notes.");
      for (const n of list) console.log(n.relPath);
      break;
    }
    case "tags": {
      const idx = tagIndex(vault);
      if (has("--json")) { console.log(JSON.stringify(Object.fromEntries([...idx.entries()].map(([t, ns]) => [t, ns.map((n) => n.relPath)])), null, 2)); break; }
      for (const [t, ns] of [...idx.entries()].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]))) console.log(`#${t} (${ns.length}): ${ns.map((n) => n.relPath).join(", ")}`);
      if (idx.size === 0) console.log("No tags.");
      break;
    }
    case "stats": {
      const s = graphStats(vault);
      if (has("--json")) { console.log(JSON.stringify(s, null, 2)); break; }
      console.log(`Notes: ${s.notes}\nLinks: ${s.links}\nBroken: ${s.broken}\nOrphans: ${s.orphans}\nTags: ${s.tags}\nWords: ${s.words}`);
      if (s.mostLinked.length) { console.log("Most linked:"); for (const x of s.mostLinked) console.log(`  ${x.note} (${x.incoming})`); }
      if (s.mostLinking.length) { console.log("Most linking:"); for (const x of s.mostLinking) console.log(`  ${x.note} (${x.outgoing})`); }
      break;
    }
    case "graph": {
      const fmt = flag("--format") ?? "dot";
      if (fmt === "dot") process.stdout.write(toDot(vault));
      else if (fmt === "json") {
        const edges = vault.notes.flatMap((n) => n.links.map((l) => { const t = resolveLink(vault, n, l.target); return { from: n.relPath, to: t ? t.relPath : null, target: l.target, broken: !t }; }));
        console.log(JSON.stringify({ nodes: vault.notes.map((n) => n.relPath), edges }, null, 2));
      } else fail(`unknown graph format '${fmt}' (use dot|json)`);
      break;
    }
    case "report": {
      const fmt = flag("--format") ?? "text";
      let out: string;
      if (fmt === "text") out = textReport(vault);
      else if (fmt === "json") out = jsonReport(vault);
      else if (fmt === "html") out = htmlReport(vault);
      else fail(`unknown report format '${fmt}' (use text|json|html)`);
      const output = flag("--output");
      if (output) { try { fs.writeFileSync(output, out); } catch (e) { fail(`cannot write ${output}: ${(e as Error).message}`); } console.log(`Report written to ${output}`); }
      else process.stdout.write(out);
      break;
    }
  }
  return 0;
}

if (require.main === module) process.exit(main(process.argv.slice(2)));
export { main };
