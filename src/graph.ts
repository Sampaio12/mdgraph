import { BrokenLink, GraphStats, Note, Vault } from "./types";
import { resolveLink } from "./scanner";

export function brokenLinks(vault: Vault): BrokenLink[] {
  const out: BrokenLink[] = [];
  for (const note of vault.notes) {
    for (const link of note.links) {
      if (!resolveLink(vault, note, link.target)) out.push({ from: note.relPath, target: link.target, line: link.line, kind: link.kind });
    }
  }
  return out;
}

export function backlinks(vault: Vault, target: Note): Note[] {
  const out: Note[] = [];
  for (const note of vault.notes) {
    if (note === target) continue;
    if (note.links.some((l) => resolveLink(vault, note, l.target) === target)) out.push(note);
  }
  return out;
}

export function outgoing(vault: Vault, note: Note): Note[] {
  const seen = new Set<Note>();
  for (const l of note.links) { const t = resolveLink(vault, note, l.target); if (t && t !== note) seen.add(t); }
  return [...seen];
}

export function orphans(vault: Vault): Note[] {
  // A note that links out — even to a broken target — is participating in the
  // graph, so it is not an orphan. Orphans have no backlinks and no links at all.
  return vault.notes.filter((n) => backlinks(vault, n).length === 0 && n.links.length === 0);
}

export function tagIndex(vault: Vault): Map<string, Note[]> {
  const map = new Map<string, Note[]>();
  for (const n of vault.notes) for (const t of n.tags) { const arr = map.get(t) ?? []; arr.push(n); map.set(t, arr); }
  return map;
}

export function graphStats(vault: Vault): GraphStats {
  const broken = brokenLinks(vault).length;
  const incoming = vault.notes.map((n) => ({ note: n.relPath, incoming: backlinks(vault, n).length }))
    .sort((a, b) => b.incoming - a.incoming || a.note.localeCompare(b.note));
  const out = vault.notes.map((n) => ({ note: n.relPath, outgoing: outgoing(vault, n).length }))
    .sort((a, b) => b.outgoing - a.outgoing || a.note.localeCompare(b.note));
  return {
    notes: vault.notes.length,
    links: vault.notes.reduce((s, n) => s + n.links.length, 0),
    broken,
    orphans: orphans(vault).length,
    tags: tagIndex(vault).size,
    words: vault.notes.reduce((s, n) => s + n.wordCount, 0),
    mostLinked: incoming.filter((x) => x.incoming > 0).slice(0, 5),
    mostLinking: out.filter((x) => x.outgoing > 0).slice(0, 5),
  };
}

export function toDot(vault: Vault): string {
  const lines = ["digraph mdgraph {", '  rankdir=LR;', '  node [shape=box];'];
  const id = (p: string) => `"${p.replace(/"/g, '\\"')}"`;
  for (const n of vault.notes) lines.push(`  ${id(n.relPath)};`);
  for (const n of vault.notes) for (const t of outgoing(vault, n)) lines.push(`  ${id(n.relPath)} -> ${id(t.relPath)};`);
  lines.push("}");
  return lines.join("\n") + "\n";
}
