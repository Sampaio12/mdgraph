export interface NoteLink {
  raw: string;
  target: string;       // as written, without alias/anchor
  alias?: string;
  anchor?: string;
  kind: "wiki" | "markdown";
  line: number;
}

export interface Note {
  /** path relative to vault root, POSIX separators */
  relPath: string;
  absPath: string;
  title: string;
  headings: string[];
  links: NoteLink[];
  tags: string[];
  wordCount: number;
  content: string;
}

export interface BrokenLink {
  from: string;
  target: string;
  line: number;
  kind: "wiki" | "markdown";
}

export interface Vault {
  root: string;
  notes: Note[];
  byKey: Map<string, Note>;
}

export interface GraphStats {
  notes: number;
  links: number;
  broken: number;
  orphans: number;
  tags: number;
  words: number;
  mostLinked: { note: string; incoming: number }[];
  mostLinking: { note: string; outgoing: number }[];
}

export interface MdGraphConfig {
  ignore: string[];
  checkExternal: boolean;
}

export const DEFAULT_CONFIG: MdGraphConfig = {
  ignore: ["node_modules", ".git", ".obsidian", "dist", "dist-tests"],
  checkExternal: false,
};
