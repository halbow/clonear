// Run with: node --test tests/*.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseFrontmatter, renderMarkdown, sourceOffsetAt, updateTicketText } from "../app/lib/frontmatter.js";

const TICKET = `---
title: Fix login redirect loop
assignee: alexis
priority: high
labels: [bug, auth]
created: 2026-07-14
estimate: 3 # custom key
---

Body line one.

## Notes
`;

test("parses scalars, inline lists and block lists", () => {
  const { data, body } = parseFrontmatter("---\ntitle: 'A: b'\nlabels:\n  - x\n  - y\nempty: []\n---\n\nHello\n");
  assert.deepEqual(data, { title: "A: b", labels: ["x", "y"], empty: [] });
  assert.equal(body, "Hello");
});

test("updates changed keys in place and keeps unknown keys", () => {
  const out = updateTicketText(TICKET, { priority: "low", labels: ["bug"] }, "New body");
  assert.equal(
    out,
    "---\ntitle: Fix login redirect loop\nassignee: alexis\npriority: low\nlabels: [bug]\ncreated: 2026-07-14\nestimate: 3 # custom key\n---\n\nNew body\n"
  );
});

test("removes emptied keys, appends new ones, replaces block lists", () => {
  const raw = "---\ntitle: T\nlabels:\n  - a\n  - b\nassignee: sam\n---\n";
  const out = updateTicketText(raw, { assignee: "", labels: ["c"], priority: "urgent" }, "");
  assert.equal(out, "---\ntitle: T\nlabels: [c]\npriority: urgent\n---\n");
});

test("quotes values the parser would misread, and round-trips them", () => {
  const out = updateTicketText("", { title: "[WIP] thing", assignee: "# nobody" }, "");
  const { data } = parseFrontmatter(out);
  assert.equal(data.title, "[WIP] thing");
  assert.equal(data.assignee, "# nobody");
});

test("creates frontmatter for a file without one", () => {
  assert.equal(updateTicketText("", { title: "New" }, "Hi"), "---\ntitle: New\n---\n\nHi\n");
});

test("renderMarkdown tags each block with its first source line", () => {
  const html = renderMarkdown("# Title\n\nsome\ntext\n\n- a\n- b\n\n```\ncode\n```");
  assert.match(html, /<h1 data-line="0">Title<\/h1>/);
  assert.match(html, /<p data-line="2">some text<\/p>/);
  assert.match(html, /<li data-line="5">a<\/li>/);
  assert.match(html, /<li data-line="6">b<\/li>/);
  assert.match(html, /<pre data-line="8"><code>code<\/code><\/pre>/);
});

test("sourceOffsetAt maps a rendered position back to the markdown", () => {
  const md = "# Title\n\nsome **bold** and `code`\nnext line\n\n- [link](http://x.y) item\n\n```\nab\ncd\n```";
  const at = (line, visible) => sourceOffsetAt(md, line, visible);
  // heading: skips "# "
  assert.equal(at(0, 2), md.indexOf("tle"));
  // paragraph: markup is skipped, the joining space is the newline
  assert.equal(at(2, 5), md.indexOf("bold"));
  assert.equal(at(2, 7), md.indexOf("ld**"));
  assert.equal(at(2, 14), md.indexOf("code`"));
  assert.equal(at(2, "some bold and code ".length), md.indexOf("next"));
  // past the end of the block: end of its text
  assert.equal(at(2, 999), md.indexOf("\n\n- "));
  // list item with a link: the url isn't shown
  assert.equal(at(5, 0), md.indexOf("link"));
  assert.equal(at(5, "link i".length), md.indexOf("tem"));
  // fenced code: verbatim, clamped before the closing fence
  assert.equal(at(7, 4), md.indexOf("d\n```"));
  assert.equal(at(7, 99), md.indexOf("\n```", md.indexOf("ab")));
  // unknown line: end of text
  assert.equal(at(99, 0), md.length);
});
