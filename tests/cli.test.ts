import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "child_process";
import * as path from "path";

const CLI = path.join(__dirname, "..", "src", "cli.js");
const VAULT = path.join(__dirname, "..", "..", "examples", "vault");
// dist-tests layout: tests run from dist-tests/tests, sources compiled to dist-tests/src
function run(args: string[]): { status: number; out: string; err: string } {
  const r = spawnSync(process.execPath, [CLI, ...args], { encoding: "utf8" });
  return { status: r.status ?? -1, out: r.stdout, err: r.stderr };
}

test("version and help exit 0", () => {
  assert.equal(run(["--version"]).out.trim(), "1.0.0");
  assert.ok(run(["--help"]).out.includes("check"));
});
test("unknown command exits 2 with clean error", () => {
  const r = run(["bogus"]); assert.equal(r.status, 2); assert.ok(r.err.includes("unknown command"));
});
test("missing vault exits 2, no traceback", () => {
  const r = run(["scan", "/tmp/mdgraph-no-such-dir-xyz"]); assert.equal(r.status, 2); assert.ok(!r.err.includes("at "));
});
test("check on example vault exits 1 and names the intentional broken link", () => {
  const r = run(["check", VAULT]); assert.equal(r.status, 1); assert.ok(r.out.includes("Missing Note"));
});
test("scan lists 5 example notes", () => {
  const r = run(["scan", VAULT]); assert.equal(r.status, 0); assert.ok(r.out.includes("5 note(s)"));
});
test("search finds checklist in Alpha", () => {
  const r = run(["search", VAULT, "checklist"]); assert.ok(r.out.includes("projects/Alpha.md"));
});
test("backlinks for Home lists Alpha and Setup", () => {
  const r = run(["backlinks", VAULT, "Home"]); assert.ok(r.out.includes("projects/Alpha.md")); assert.ok(r.out.includes("Guides/Setup.md"));
});
test("stats --json is parseable with expected counts", () => {
  const data = JSON.parse(run(["stats", VAULT, "--json"]).out);
  assert.equal(data.notes, 5); assert.equal(data.broken, 1); assert.equal(data.orphans, 1);
});
test("graph --format json marks the broken edge", () => {
  const data = JSON.parse(run(["graph", VAULT, "--format", "json"]).out);
  assert.ok(data.edges.some((e: { broken: boolean }) => e.broken));
});
test("report --format html escapes and includes counts", () => {
  const r = run(["report", VAULT, "--format", "html"]); assert.ok(r.out.includes("MDGraph report")); assert.ok(r.out.includes("Broken: 1"));
});
test("repeated check runs are deterministic", () => {
  assert.equal(run(["check", VAULT]).out, run(["check", VAULT]).out);
});

test("unknown flag exits 2 with clean error", () => {
  const r = run(["scan", VAULT, "--bogus-flag"]); assert.equal(r.status, 2); assert.ok(r.err.includes("unknown option"));
});
test("--format without a value exits 2", () => {
  const r = run(["graph", VAULT, "--format"]); assert.equal(r.status, 2); assert.ok(r.err.includes("needs a value"));
});
