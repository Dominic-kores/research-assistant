import test from "node:test";
import assert from "node:assert/strict";

import {
  createResearchContext,
  saveNote,
  compileReport,
  executeTool,
} from "../tools/implementations.js";

// Test 1: Research memory must remain isolated
test("creates independent research sessions", () => {
  const first = createResearchContext();
  const second = createResearchContext();

  first.notes.push({ title: "Example note" });

  assert.equal(first.notes.length, 1);
  assert.equal(second.notes.length, 0);
});

// Test 2: Reject unverified sources
test("rejects notes from unread articles", () => {
  const context = createResearchContext();

  assert.throws(
    () =>
      saveNote(
        {
          title: "Example",
          content: "Example finding",
          source_url: "https://example.com",
          source_title: "Example source",
        },
        context
      ),
    /Read the source/
  );
});

// Test 3: Save a note from a known source
test("saves evidence from a verified source", () => {
  const context = createResearchContext();

  context.readSources.set(
    "https://example.com/article",
    {
      url: "https://example.com/article",
      title: "Verified article",
    }
  );

  const result = saveNote(
    {
      title: "Finding one",
      content: "Example research evidence",
      source_url: "https://example.com/article",
      source_title: "Article",
    },
    context
  );

  assert.equal(result.success, true);
  assert.equal(context.notes.length, 1);

  assert.equal(
    context.notes[0].source_title,
    "Verified article"
  );
});

// Test 4: Unknown tools must fail safely
test("rejects unknown tools", async () => {
  const context = createResearchContext();

  await assert.rejects(
    () =>
      executeTool(
        "delete_everything",
        {},
        context
      ),
    /Unknown tool/
  );
});

// Test 5: Check depth configuration
test("deep research requires more sources", () => {
  const context = createResearchContext("deep");

  assert.equal(context.limits.minSources, 8);
  assert.equal(context.limits.searches, 4);
});

// Test 6: Compile report from saved evidence
test("compiles a report with three valid sources", () => {
  const context = createResearchContext();

  context.searchQueries.add("first query");
  context.searchQueries.add("second query");

  for (let i = 1; i <= 3; i++) {
    const url = `https://example.com/article-${i}`;

    context.readSources.set(url, {
      url,
      title: `Source ${i}`,
    });

    saveNote(
      {
        title: `Finding ${i}`,
        content: `Example evidence ${i}`,
        source_url: url,
        source_title: `Source ${i}`,
      },
      context
    );
  }

  const headings = [
    "Executive Summary",
    "Key Findings",
    "Data Points",
    "Recommendations",
  ];

  const result = compileReport(
    {
      report_title: "Test research report",

      sections: headings.map((heading) => ({
        heading,
        content: "Example research content",

        note_titles: [
          "Finding 1",
          "Finding 2",
          "Finding 3",
        ],
      })),
    },
    context
  );

  assert.equal(result.success, true);

  assert.equal(
    context.report.references.length,
    3
  );

  assert.equal(
    context.report.sections.length,
    4
  );
});