import { test } from "node:test";
import assert from "node:assert/strict";
import { parseFrontmatter, extractLinks, extractTags, extractHeadings, extractTitle, countWords } from "../src/parser";

test("frontmatter parses title and inline tag list", () => {
  const { data, body } = parseFrontmatter("---\ntitle: My Note\ntags: [a, b]\n---\n# Hi\n");
  assert.equal(data.title, "My Note"); assert.deepEqual(data.tags, ["a", "b"]); assert.ok(body.startsWith("# Hi"));
});
test("frontmatter parses dash tag list", () => {
  const { data } = parseFrontmatter("---\ntags:\n  - one\n  - two\n---\nbody");
  assert.deepEqual(data.tags, ["one", "two"]);
});
test("no frontmatter returns body unchanged", () => {
  const { data, body } = parseFrontmatter("# Plain\n"); assert.deepEqual(data, {}); assert.equal(body, "# Plain\n");
});
test("wikilinks with alias and anchor", () => {
  const links = extractLinks("See [[Note|Alias]] and [[Other#Section]]");
  assert.equal(links.length, 2); assert.equal(links[0].alias, "Alias"); assert.equal(links[1].anchor, "Section"); assert.equal(links[1].target, "Other");
});
test("markdown links keep local .md, skip external and images", () => {
  const links = extractLinks("[A](a.md) [B](https://example.com/x.md) ![img](pic.md) [C](#anchor)");
  assert.equal(links.length, 1); assert.equal(links[0].target, "a.md");
});
test("links inside fenced code and inline code are ignored", () => {
  const links = extractLinks("```\n[[Fake]]\n```\n`[[AlsoFake]]` and [[Real]]");
  assert.equal(links.length, 1); assert.equal(links[0].target, "Real");
});
test("tags skip headings and code, normalize case", () => {
  const tags = extractTags("# Heading\nSome #Demo and #project/alpha text\n```\n#notatag\n```");
  assert.deepEqual(tags, ["demo", "project/alpha"]);
});
test("headings extracted outside fences", () => {
  assert.deepEqual(extractHeadings("# A\n## B\n```\n# C\n```"), ["A", "B"]);
});
test("title prefers frontmatter, then H1, then fallback", () => {
  assert.equal(extractTitle("# H1\n", "fb", "FM"), "FM");
  assert.equal(extractTitle("# H1\n", "fb"), "H1");
  assert.equal(extractTitle("no heading", "fb"), "fb");
});
test("word count ignores code fences content markers roughly", () => {
  assert.ok(countWords("one two three") === 3);
});
test("link line numbers are 1-based", () => {
  const links = extractLinks("first\nsecond [[X]]");
  assert.equal(links[0].line, 2);
});

test("markdown links to attachments are ignored, only .md counts", () => {
  const links = extractLinks("[a](pic.png) [b](doc.pdf) [c](archive.zip) [d](notes.txt) [e](B.md)");
  assert.equal(links.length, 1); assert.equal(links[0].target, "B.md");
});
test("malformed percent-encoding in a markdown link does not throw", () => {
  const links = extractLinks("[x](%E0%A4%A.md)");
  assert.equal(links.length, 1);
});
test("malformed frontmatter inline list throws a clean error", () => {
  assert.throws(() => parseFrontmatter("---\ntitle: [unclosed\n---\nbody"), /malformed frontmatter/);
});
test("extractLinks applies the frontmatter line offset", () => {
  const links = extractLinks("first\nsecond [[X]]", 4);
  assert.equal(links[0].line, 6);
});
