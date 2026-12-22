import { Vault } from "./types";
import { backlinks, brokenLinks, graphStats, orphans, tagIndex } from "./graph";

export function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

export function textReport(vault: Vault): string {
  const s = graphStats(vault);
  const broken = brokenLinks(vault);
  const lines = [
    `Vault: ${vault.root}`,
    `Notes: ${s.notes}  Links: ${s.links}  Broken: ${s.broken}  Orphans: ${s.orphans}  Tags: ${s.tags}  Words: ${s.words}`,
    "",
    "Most linked:",
    ...(s.mostLinked.length ? s.mostLinked.map((x) => `  ${x.note} (${x.incoming} incoming)`) : ["  (none)"]),
    "",
    "Broken links:",
    ...(broken.length ? broken.map((b) => `  ${b.from}:${b.line} -> ${b.target} [${b.kind}]`) : ["  (none)"]),
    "",
    "Orphan notes:",
    ...(orphans(vault).length ? orphans(vault).map((n) => `  ${n.relPath}`) : ["  (none)"]),
  ];
  return lines.join("\n") + "\n";
}

export function jsonReport(vault: Vault): string {
  const s = graphStats(vault);
  const data = {
    root: vault.root, stats: s,
    brokenLinks: brokenLinks(vault),
    orphans: orphans(vault).map((n) => n.relPath),
    tags: Object.fromEntries([...tagIndex(vault).entries()].map(([t, ns]) => [t, ns.map((n) => n.relPath)])),
    notes: vault.notes.map((n) => ({ path: n.relPath, title: n.title, tags: n.tags, words: n.wordCount, headings: n.headings, backlinks: backlinks(vault, n).map((b) => b.relPath) })),
  };
  return JSON.stringify(data, null, 2) + "\n";
}

export function htmlReport(vault: Vault): string {
  const s = graphStats(vault);
  const broken = brokenLinks(vault);
  const rows = vault.notes.map((n) => `<tr><td>${escapeHtml(n.relPath)}</td><td>${escapeHtml(n.title)}</td><td>${n.wordCount}</td><td>${escapeHtml(n.tags.join(", "))}</td><td>${backlinks(vault, n).length}</td></tr>`).join("\n");
  const brokenRows = broken.length ? broken.map((b) => `<tr><td>${escapeHtml(b.from)}:${b.line}</td><td>${escapeHtml(b.target)}</td><td>${b.kind}</td></tr>`).join("\n") : '<tr><td colspan="3">None</td></tr>';
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>MDGraph report</title>
<style>body{font-family:system-ui,sans-serif;margin:2rem}table{border-collapse:collapse}td,th{border:1px solid #ccc;padding:.35rem .6rem}</style>
</head><body>
<h1>MDGraph report</h1>
<p>Notes: ${s.notes} &middot; Links: ${s.links} &middot; Broken: ${s.broken} &middot; Orphans: ${s.orphans} &middot; Tags: ${s.tags} &middot; Words: ${s.words}</p>
<h2>Notes</h2>
<table><tr><th>Path</th><th>Title</th><th>Words</th><th>Tags</th><th>Backlinks</th></tr>
${rows}
</table>
<h2>Broken links</h2>
<table><tr><th>From</th><th>Target</th><th>Kind</th></tr>
${brokenRows}
</table>
</body></html>
`;
}
