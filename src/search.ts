import { Note, Vault } from "./types";

export interface SearchHit { note: Note; matches: number; firstLine: number; snippet: string; }

export function searchVault(vault: Vault, query: string, tag?: string): SearchHit[] {
  const q = query.trim().toLowerCase();
  if (!q) throw new Error("Search query must not be empty");
  const hits: SearchHit[] = [];
  for (const note of vault.notes) {
    if (tag && !note.tags.includes(tag.toLowerCase().replace(/^#/, ""))) continue;
    const lines = note.content.split(/\r?\n/);
    let matches = 0; let firstLine = 0; let snippet = "";
    lines.forEach((line, i) => {
      const count = line.toLowerCase().split(q).length - 1;
      if (count > 0) { matches += count; if (!firstLine) { firstLine = i + 1; snippet = line.trim().slice(0, 160); } }
    });
    if (matches > 0) hits.push({ note, matches, firstLine, snippet });
  }
  return hits.sort((a, b) => b.matches - a.matches || a.note.relPath.localeCompare(b.note.relPath));
}
