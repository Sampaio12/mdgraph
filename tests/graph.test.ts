import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "fs"; import * as os from "os"; import * as path from "path";
import { scanVault } from "../src/scanner";
import { brokenLinks, backlinks, orphans, graphStats, tagIndex, toDot } from "../src/graph";
import { searchVault } from "../src/search";

function makeVault(files: Record<string, string>): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "mdgraph-"));
  for (const [name, content] of Object.entries(files)) {
    const full = path.join(dir, name); fs.mkdirSync(path.dirname(full), { recursive: true }); fs.writeFileSync(full, content);
  }
  return dir;
}

const FIXTURE = {
  "Home.md": "# Home\nGo to [[Alpha]] and [[sub/Beta]]\n",
  "Alpha.md": "# Alpha\nBack to [[Home]] #core\n",
  "sub/Beta.md": "# Beta\nSee [Alpha](../Alpha.md)\n",
  "Lonely.md": "# Lonely\nNo links here.\n",
  "Bad.md": "# Bad\nOops [[Nowhere]]\n",
};

test("scan finds all notes sorted and indexes by name", () => {
  const v = scanVault(makeVault(FIXTURE));
  assert.equal(v.notes.length, 5); assert.equal(v.notes[0].relPath, "Alpha.md");
});
test("broken links detected with source and line", () => {
  const v = scanVault(makeVault(FIXTURE));
  const b = brokenLinks(v); assert.equal(b.length, 1); assert.equal(b[0].from, "Bad.md"); assert.equal(b[0].target, "Nowhere");
});
test("backlinks resolve wikilinks and markdown links across folders", () => {
  const v = scanVault(makeVault(FIXTURE));
  const alpha = v.notes.find((n) => n.relPath === "Alpha.md")!;
  assert.deepEqual(backlinks(v, alpha).map((n) => n.relPath).sort(), ["Home.md", "sub/Beta.md"]);
});
test("orphans are notes with no incoming and no outgoing", () => {
  const v = scanVault(makeVault(FIXTURE));
  assert.deepEqual(orphans(v).map((n) => n.relPath), ["Lonely.md"]);
});
test("stats aggregate counts and hubs", () => {
  const v = scanVault(makeVault(FIXTURE));
  const s = graphStats(v); assert.equal(s.notes, 5); assert.equal(s.broken, 1); assert.equal(s.orphans, 1);
  assert.equal(s.mostLinked[0].note, "Alpha.md");
});
test("tag index groups notes", () => {
  const v = scanVault(makeVault(FIXTURE));
  assert.deepEqual(tagIndex(v).get("core")!.map((n) => n.relPath), ["Alpha.md"]);
});
test("DOT graph contains every node and resolved edge", () => {
  const v = scanVault(makeVault(FIXTURE));
  const dot = toDot(v); assert.ok(dot.includes('"Home.md" -> "Alpha.md";')); assert.ok(dot.includes('"Lonely.md";'));
});
test("search ranks by match count and reports first line", () => {
  const dir = makeVault({ "A.md": "# A\nfoo foo foo\n", "B.md": "# B\nfoo\n" });
  const hits = searchVault(scanVault(dir), "foo");
  assert.equal(hits[0].note.relPath, "A.md"); assert.equal(hits[0].matches, 3);
});
test("search rejects empty query and filters by tag", () => {
  const v = scanVault(makeVault(FIXTURE));
  assert.throws(() => searchVault(v, "  "));
  assert.equal(searchVault(v, "back", "core").length, 1);
  assert.equal(searchVault(v, "back", "missing-tag").length, 0);
});
test("scan rejects missing directory", () => {
  assert.throws(() => scanVault(path.join(os.tmpdir(), "mdgraph-does-not-exist-xyz")));
});
test("self-links do not make a note non-orphan via backlinks", () => {
  const dir = makeVault({ "Self.md": "# Self\n[[Self]]\n" });
  const v = scanVault(dir);
  assert.equal(backlinks(v, v.notes[0]).length, 0);
});
test("case-insensitive wikilink resolution", () => {
  const dir = makeVault({ "Home.md": "# Home\n[[alpha]]\n", "Alpha.md": "# Alpha\n" });
  assert.equal(brokenLinks(scanVault(dir)).length, 0);
});

test("broken link line number counts frontmatter lines (file line, not body line)", () => {
  const dir = makeVault({ "L.md": "---\ntitle: L\ntags: [x]\n---\n# L\n\n\nOops [[Ghost]]\n" });
  const b = brokenLinks(scanVault(dir));
  assert.equal(b.length, 1); assert.equal(b[0].line, 8);
});
test("malformed percent-encoded link is reported broken, vault still scans", () => {
  const dir = makeVault({ "A.md": "# A\n[x](%E0%A4%A.md)\n", "B.md": "# B\n" });
  const v = scanVault(dir); assert.equal(v.notes.length, 2); assert.equal(brokenLinks(v).length, 1);
});
