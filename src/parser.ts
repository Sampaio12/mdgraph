import { NoteLink } from "./types";

/** Parse a small YAML-frontmatter subset: `key: value` and `key: [a, b]` / dash lists under `tags:`. */
export function parseFrontmatter(content: string): { data: Record<string, string | string[]>; body: string; bodyLineOffset: number } {
  if (!content.startsWith("---")) return { data: {}, body: content, bodyLineOffset: 0 };
  const end = content.indexOf("\n---", 3);
  if (end === -1) return { data: {}, body: content, bodyLineOffset: 0 };
  const raw = content.slice(3, end).trim();
  const body = content.slice(end + 4).replace(/^\r?\n/, "");
  const data: Record<string, string | string[]> = {};
  let currentList: string[] | null = null;
  for (const line of raw.split(/\r?\n/)) {
    const listItem = line.match(/^\s*-\s+(.+)$/);
    if (listItem && currentList) { currentList.push(listItem[1].trim().replace(/^["']|["']$/g, "")); continue; }
    const kv = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (!kv) continue;
    const key = kv[1].toLowerCase();
    const value = kv[2].trim();
    currentList = null;
    if (value.startsWith("[") && value.endsWith("]")) {
      data[key] = value.slice(1, -1).split(",").map((s) => s.trim().replace(/^["']|["']$/g, "")).filter(Boolean);
    } else if (value.startsWith("[") && !value.endsWith("]")) {
      throw new Error(`malformed frontmatter: value for '${key}' starts with '[' but has no closing ']'`);
    } else if (value === "") {
      const list: string[] = []; data[key] = list; currentList = list;
    } else {
      data[key] = value.replace(/^["']|["']$/g, "");
    }
  }
  return { data, body, bodyLineOffset: content.slice(0, content.length - body.length).split("\n").length - 1 };
}

export function extractTitle(body: string, fallback: string, frontmatterTitle?: string): string {
  if (frontmatterTitle && frontmatterTitle.trim()) return frontmatterTitle.trim();
  for (const line of body.split(/\r?\n/)) {
    const m = line.match(/^#\s+(.+?)\s*#*\s*$/);
    if (m) return m[1].trim();
  }
  return fallback;
}

export function extractHeadings(body: string): string[] {
  const out: string[] = [];
  let inFence = false;
  for (const line of body.split(/\r?\n/)) {
    if (/^\s*```/.test(line)) { inFence = !inFence; continue; }
    if (inFence) continue;
    const m = line.match(/^(#{1,6})\s+(.+?)\s*#*\s*$/);
    if (m) out.push(m[2].trim());
  }
  return out;
}

export function extractLinks(body: string, lineOffset = 0): NoteLink[] {
  const links: NoteLink[] = [];
  const lines = body.split(/\r?\n/);
  let inFence = false;
  lines.forEach((line, idx) => {
    if (/^\s*```/.test(line)) { inFence = !inFence; return; }
    if (inFence) return;
    // Strip inline code spans so examples inside backticks are not treated as links.
    const clean = line.replace(/`[^`]*`/g, "");
    for (const m of clean.matchAll(/\[\[([^\]]+)\]\]/g)) {
      const inner = m[1];
      const [targetPart, alias] = inner.split("|", 2).map((s) => s.trim());
      const hash = targetPart.indexOf("#");
      const target = (hash >= 0 ? targetPart.slice(0, hash) : targetPart).trim();
      const anchor = hash >= 0 ? targetPart.slice(hash + 1).trim() : undefined;
      if (target) links.push({ raw: m[0], target, alias: alias || undefined, anchor: anchor || undefined, kind: "wiki", line: idx + 1 + lineOffset });
    }
    for (const m of clean.matchAll(/(?<!!)\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)) {
      const dest = m[2].trim();
      if (/^(https?:|mailto:|tel:|#)/i.test(dest)) continue; // external / anchor-only: out of scope
      const hash = dest.indexOf("#");
      const rawTarget = hash >= 0 ? dest.slice(0, hash) : dest;
      let target = rawTarget;
      try { target = decodeURIComponent(rawTarget); } catch { /* malformed percent-encoding: keep the raw target; it will resolve as broken, never crash the scan */ }
      if (!target) continue;
      // Only local Markdown files are graph links: attachments (.png, .pdf, .zip, .txt) are ignored.
      if (!/\.md$/i.test(target)) continue;
      links.push({ raw: m[0], target, anchor: hash >= 0 ? dest.slice(hash + 1) : undefined, kind: "markdown", line: idx + 1 + lineOffset });
    }
  });
  return links;
}

export function extractTags(body: string, frontmatterTags?: string[]): string[] {
  const tags = new Set<string>();
  for (const t of frontmatterTags ?? []) tags.add(normalizeTag(t));
  let inFence = false;
  for (const line of body.split(/\r?\n/)) {
    if (/^\s*```/.test(line)) { inFence = !inFence; continue; }
    if (inFence || /^#{1,6}\s/.test(line)) continue;
    const clean = line.replace(/`[^`]*`/g, "").replace(/\[\[[^\]]*\]\]/g, "").replace(/\[[^\]]*\]\([^)]*\)/g, "");
    for (const m of clean.matchAll(/(?:^|\s)#([A-Za-z][A-Za-z0-9_/-]*)/g)) tags.add(normalizeTag(m[1]));
  }
  return [...tags].filter(Boolean).sort();
}

export function normalizeTag(tag: string): string {
  return tag.trim().toLowerCase().replace(/^#/, "");
}

export function countWords(body: string): number {
  const text = body.replace(/```[\s\S]*?```/g, " ").replace(/[#>*`_[\]()!-]/g, " ");
  return text.split(/\s+/).filter(Boolean).length;
}
