import {searchWithFallback,} from "../services/search.js";
import "dotenv/config";
import * as cheerio from "cheerio";
import { z } from "zod";

// Validate tool arguments before executing them
const text = z.string().trim().min(1);

const schemas = {
  web_search: z.object({
    query: text.max(500),
  }),

  read_url: z.object({
    url: z.string().url(),
  }),

  save_note: z.object({
    title: text.max(200),
    content: text.max(4000),
    source_url: z.string().url(),
    source_title: text.max(500),
  }),

  compile_report: z.object({
    report_title: text.max(250),

    sections: z.array(
      z.object({
        heading: text,
        note_titles: z.array(text).min(1),
        content: text.max(12000),
      })
    ).min(1).max(10),
  }),
};

// Shared function for Tavily API requests
async function tavilyRequest(endpoint, body, signal) {
  const requestSignal = signal
    ? AbortSignal.any([
        signal,
        AbortSignal.timeout(15000),
      ])
    : AbortSignal.timeout(15000);

  const response = await fetch(
    `https://api.tavily.com/${endpoint}`,
    {
      method: "POST",

      headers: {
        "Content-Type": "application/json",
        Authorization:
          `Bearer ${process.env.TAVILY_API_KEY}`,
      },

      body: JSON.stringify(body),

      // Prevent requests from running indefinitely
      signal: requestSignal,
    }
  );

  if (!response.ok) {
    throw new Error(
      `Tavily API returned HTTP ${response.status}`
    );
  }

  return response.json();
}

// Each research session has its own memory
export function createResearchContext(depth = "standard") {
  return {
    notes: [],
    searchedUrls: new Map(),
    readSources: new Map(),
    searchQueries: new Set(),
    searchRequests: 0,
    readRequests: 0,
    report: null,

    limits:
      depth === "deep"
        ? { searches: 4, reads: 10, minSources: 8 }
        : depth === "quick"
        ? { searches: 2, reads: 5, minSources: 3 }
        : { searches: 3, reads: 8, minSources: 3 },
  };
}

// TOOL 1: Search the web
export async function webSearch(
  { query },
  context,
  signal
) {
  if (
    context.searchRequests >= context.limits.searches
  ) {
    throw new Error("Search request limit reached.");
  }

  context.searchRequests++;

  const data = await searchWithFallback(
  query,

  async (searchQuery, requestSignal) => {
    const response = await tavilyRequest(
      "search",
      {
        query: searchQuery,
        search_depth: "advanced",
        max_results: 6,
        include_answer: false,
        include_raw_content: false,
      },
      requestSignal
    );

    return response.results || [];
  },

  signal,

  context.provider
);

  const results = (data.results || [])
    .filter((result) => {
      try {
        const url = new URL(result.url);

        return ["https:", "http:"].includes(
          url.protocol
        );
      } catch {
        return false;
      }
    })
    .map((result) => ({
      title: result.title || "Untitled source",
      url: result.url,
      snippet: (result.content || "").slice(0, 600),
    }));

  if (!results.length) {
    throw new Error("No search results found.");
  }

  // Remember URLs so the model cannot invent sources
  for (const result of results) {
    context.searchedUrls.set(result.url, result.title);
  }

  context.searchQueries.add(
    query.toLowerCase().trim()
  );

  return {
  query,
  provider: data.provider,
  total: results.length,
  results,
  };
}

// TOOL 2: Read a search result
export async function readUrl(
  { url },
  context,
  signal
) {
  if (!context.searchedUrls.has(url)) {
    throw new Error(
      "URL must come from an earlier search result."
    );
  }

  // Return cached content instead of reading twice
  if (context.readSources.has(url)) {
    return context.readSources.get(url);
  }

  if (context.readRequests >= context.limits.reads) {
    throw new Error("Page reading limit reached.");
  }

  context.readRequests++;

  const data = await tavilyRequest(
    "extract",
    {
      urls: [url],
      extract_depth: "basic",
    },
    signal
  );

  const result = data.results?.[0];

  if (!result?.raw_content) {
    throw new Error("Unable to extract page content.");
  }

  // Clean any HTML that remains in extracted content
  const $ = cheerio.load(result.raw_content);

  $(
    "script, style, nav, footer, header, iframe, aside"
  ).remove();

  const content = $("body")
    .text()
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 6000);

  if (content.length < 100) {
    throw new Error("Insufficient readable content.");
  }

  const source = {
    url,
    title: context.searchedUrls.get(url),
    content,
  };

  context.readSources.set(url, source);

  return source;
}

// TOOL 3: Save a research finding
export function saveNote(input, context) {
  const source = context.readSources.get(
    input.source_url
  );

  // Only accept notes from successfully read articles
  if (!source) {
    throw new Error(
      "Read the source before saving research notes."
    );
  }

  if (context.notes.length >= 30) {
    throw new Error("Research note limit reached.");
  }

  const duplicate = context.notes.some(
    (note) => note.title === input.title
  );

  if (duplicate) {
    throw new Error("Note title already exists.");
  }

  const note = {
    title: input.title,
    content: input.content,
    source_url: source.url,

    // Use the known source title, not an invented one
    source_title: source.title,
    savedAt: new Date().toISOString(),
  };

  context.notes.push(note);

  // A changed note collection invalidates an old report
  context.report = null;

  return {
    success: true,
    message: "Research note saved.",
    totalNotes: context.notes.length,
  };
}

// TOOL 4: Compile the final report
export function compileReport(input, context) {
  const requiredHeadings = [
    "Executive Summary",
    "Key Findings",
    "Data Points",
    "Recommendations",
  ];

  if (
    !requiredHeadings.every((heading) =>
      input.sections.some(
        (section) => section.heading === heading
      )
    )
  ) {
    throw new Error(
      "Include all four required report headings."
    );
  }

  const noteMap = new Map(
    context.notes.map((note) => [note.title, note])
  );

  const citedNotes = input.sections.flatMap(
    (section) =>
      section.note_titles.map((title) => {
        const note = noteMap.get(title);

        if (!note) {
          throw new Error(`Unknown note: ${title}`);
        }

        return note;
      })
  );

  const citedUrls = [
    ...new Set(
      citedNotes.map((note) => note.source_url)
    ),
  ];

  if (
    citedUrls.length < context.limits.minSources
  ) {
    throw new Error(
      `At least ${context.limits.minSources} cited sources are required.`
    );
  }

  const requiredSearches =
    context.limits.minSources === 8 ? 4 : 2;

  if (
    context.searchQueries.size < requiredSearches
  ) {
    throw new Error(
      `Complete ${requiredSearches} different search queries first.`
    );
  }

  // Generate references from real source records
  const references = [
    ...context.readSources.values(),
  ].map((source, index) => ({
    id: index + 1,
    title: source.title,
    url: source.url,
  }));

  const sections = requiredHeadings.map(
    (heading) => {
      const section = input.sections.find(
        (item) => item.heading === heading
      );

      const notes = section.note_titles.map(
        (title) => noteMap.get(title)
      );

      return {
        heading,
        content: section.content,

        evidence: notes.map((note) => ({
          title: note.title,
          content: note.content,

          citation: references.find(
            (reference) =>
              reference.url === note.source_url
          ).id,
        })),

        citations: [
          ...new Set(
            notes.map(
              (note) =>
                references.find(
                  (reference) =>
                    reference.url === note.source_url
                ).id
            )
          ),
        ],
      };
    }
  );

  context.report = {
    title: input.report_title,
    sections,
    references,
  };

  return {
    success: true,
    message: "Research report compiled successfully.",
    totalSources: references.length,
  };
}

// Connect tool names to JavaScript functions
export async function executeTool(
  name,
  input,
  context,
  signal
) {
  if (!Object.hasOwn(schemas, name)) {
    throw new Error(`Unknown tool: ${name}`);
  }

  const validatedInput = schemas[name].parse(input);

  switch (name) {
    case "web_search":
      return webSearch(validatedInput, context, signal);

    case "read_url":
      return readUrl(validatedInput, context, signal);

    case "save_note":
      return saveNote(validatedInput, context);

    case "compile_report":
      return compileReport(validatedInput, context);

    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}