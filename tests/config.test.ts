import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "fs"; import * as os from "os"; import * as path from "path";
import { loadConfig, scanVault } from "../src/scanner";
import { escapeHtml, htmlReport, jsonReport, textReport } from "../src/report";

function tmp(files: Record<string, string>): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "mdgraph-cfg-"));
  for (const [name, content] of Object.entries(files)) { const full = path.join(dir, name); fs.mkdirSync(path.dirname(full), { recursive: true }); fs.writeFileSync(full, content); }
  return dir;
}

test("invalid JSON config throws a clean error", () => {
  assert.throws(() => loadConfig(tmp({ "mdgraph.json": "{nope" })), /not valid JSON/);
});
test("unknown config key is rejected", () => {
  assert.throws(() => loadConfig(tmp({ "mdgraph.json": JSON.stringify({ bogus: 1 }) })), /unknown key/);
});
test("wrong-typed config values are rejected", () => {
  assert.throws(() => loadConfig(tmp({ "mdgraph.json": JSON.stringify({ ignore: "x" }) })), /array of strings/);
  assert.throws(() => loadConfig(tmp({ "mdgraph.json": JSON.stringify({ checkExternal: "yes" }) })), /boolean/);
});
test("ignore list excludes folders from scan", () => {
  const dir = tmp({ "A.md": "# A\n", "skip/B.md": "# B\n", "mdgraph.json": JSON.stringify({ ignore: ["skip"] }) });
  assert.deepEqual(scanVault(dir).notes.map((n) => n.relPath), ["A.md"]);
});
test("HTML report escapes note content (no injection from titles)", () => {
  const dir = tmp({ "Evil.md": "---\ntitle: <script>alert(1)</script>\n---\n# Evil\n" });
  const html = htmlReport(scanVault(dir));
  assert.ok(!html.includes("<script>alert(1)</script>")); assert.ok(html.includes("&lt;script&gt;"));
  assert.equal(escapeHtml(`a<b>&"'`), "a&lt;b&gt;&amp;&quot;&#39;");
});
test("JSON report is valid JSON with stats and notes", () => {
  const dir = tmp({ "A.md": "# A\n[[B]]\n", "B.md": "# B\n" });
  const data = JSON.parse(jsonReport(scanVault(dir)));
  assert.equal(data.stats.notes, 2); assert.equal(data.notes.length, 2); assert.deepEqual(data.orphans, []);
});
test("text report lists broken links", () => {
  const dir = tmp({ "A.md": "# A\n[[Ghost]]\n" });
  assert.ok(textReport(scanVault(dir)).includes("A.md:2 -> Ghost"));
});
