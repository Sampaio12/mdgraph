import * as fs from "fs";
import * as path from "path";
import { DEFAULT_CONFIG, MdGraphConfig, Note, Vault } from "./types";
import { countWords, extractHeadings, extractLinks, extractTags, extractTitle, parseFrontmatter } from "./parser";

export function loadConfig(root: string): MdGraphConfig {
  const file = path.join(root, "mdgraph.json");
  if (!fs.existsSync(file)) return { ...DEFAULT_CONFIG };
  let parsed: unknown;
  try { parsed = JSON.parse(fs.readFileSync(file, "utf8")); }
  catch (e) { throw new Error(`mdgraph.json is not valid JSON: ${(e as Error).message}`); }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) throw new Error("mdgraph.json must be a JSON object");
  const obj = parsed as Record<string, unknown>;
  const cfg: MdGraphConfig = { ...DEFAULT_CONFIG };
  if (obj.ignore !== undefined) {
    if (!Array.isArray(obj.ignore) || obj.ignore.some((x) => typeof x !== "string")) throw new Error("mdgraph.json: 'ignore' must be an array of strings");
    cfg.ignore = obj.ignore as string[];
  }
  if (obj.checkExternal !== undefined) {
    if (typeof obj.checkExternal !== "boolean") throw new Error("mdgraph.json: 'checkExternal' must be a boolean");
    cfg.checkExternal = obj.checkExternal;
  }
  for (const k of Object.keys(obj)) if (!(k in DEFAULT_CONFIG)) throw new Error(`mdgraph.json: unknown key '${k}'`);
  return cfg;
}

export function noteKey(relPath: string): string {
  return relPath.replace(/\\/g, "/").replace(/\.md$/i, "").toLowerCase();
}

export function scanVault(root: string, config?: MdGraphConfig): Vault {
  const absRoot = path.resolve(root);
  if (!fs.existsSync(absRoot) || !fs.statSync(absRoot).isDirectory()) throw new Error(`Vault directory not found: ${root}`);
  const cfg = config ?? loadConfig(absRoot);
  const files: string[] = [];
  const walk = (dir: string): void => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      if (entry.name.startsWith(".") && entry.name !== ".") { if (entry.isDirectory()) continue; }
      if (cfg.ignore.includes(entry.name)) continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.isFile() && /\.md$/i.test(entry.name)) files.push(full);
    }
  };
  walk(absRoot);
  const notes: Note[] = [];
  const byKey = new Map<string, Note>();
  for (const absPath of files) {
    const relPath = path.relative(absRoot, absPath).replace(/\\/g, "/");
    const content = fs.readFileSync(absPath, "utf8");
    let parsedFm;
    try { parsedFm = parseFrontmatter(content); } catch (e) { throw new Error(`${relPath}: ${(e as Error).message}`); }
    const { data, body, bodyLineOffset } = parsedFm;
    const fmTags = Array.isArray(data.tags) ? data.tags : typeof data.tags === "string" ? [data.tags] : [];
    const fallback = path.basename(relPath).replace(/\.md$/i, "");
    const note: Note = {
      relPath, absPath,
      title: extractTitle(body, fallback, typeof data.title === "string" ? data.title : undefined),
      headings: extractHeadings(body),
      links: extractLinks(body, bodyLineOffset),
      tags: extractTags(body, fmTags),
      wordCount: countWords(body),
      content,
    };
    notes.push(note);
    byKey.set(noteKey(relPath), note);
    // Also index by bare note name for wikilink resolution (first writer wins, deterministic order).
    const base = noteKey(path.basename(relPath));
    if (!byKey.has(base)) byKey.set(base, note);
  }
  return { root: absRoot, notes, byKey };
}

/** Resolve a link target written in `from` to a Note, or null when broken. */
export function resolveLink(vault: Vault, from: Note, target: string): Note | null {
  const clean = target.trim().replace(/^\.\//, "");
  if (!clean) return null;
  // 1) Path relative to the linking note's folder.
  const fromDir = path.posix.dirname(from.relPath.replace(/\\/g, "/"));
  const relCandidate = noteKey(path.posix.normalize(path.posix.join(fromDir === "." ? "" : fromDir, clean)));
  const byRel = vault.byKey.get(relCandidate);
  if (byRel && noteKey(byRel.relPath) === relCandidate) return byRel;
  // 2) Path relative to vault root.
  const rootCandidate = noteKey(clean);
  const byRoot = vault.byKey.get(rootCandidate);
  if (byRoot && noteKey(byRoot.relPath) === rootCandidate) return byRoot;
  // 3) Bare note name anywhere in the vault.
  const byName = vault.byKey.get(noteKey(path.posix.basename(clean)));
  return byName ?? null;
}
