import "dotenv/config";

import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { randomUUID } from "node:crypto";

const defaultDirectory = fileURLToPath(
  new URL("../sessions/", import.meta.url)
);

// Railway can use a persistent mounted volume
const SESSION_DIR =
  process.env.SESSIONS_DIR || defaultDirectory;

// Prevent invalid file names and path traversal
function validateId(id) {
  const pattern =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  if (!pattern.test(id)) {
    throw new Error("Invalid research session ID.");
  }
}

// Ensure the storage directory exists
async function ensureDirectory() {
  await fs.mkdir(SESSION_DIR, {
    recursive: true,
  });
}

// Save completed research
export async function saveSession(session) {
  await ensureDirectory();

  validateId(session.id);

  const file = path.join(
    SESSION_DIR,
    `${session.id}.json`
  );

  const temporaryFile =
    `${file}.${randomUUID()}.tmp`;

  // Write before renaming to avoid partial JSON files
  await fs.writeFile(
    temporaryFile,
    JSON.stringify(session, null, 2),
    "utf8"
  );

  await fs.rename(temporaryFile, file);

  return session;
}

// Get a specific research session
export async function getSession(id) {
  validateId(id);
  await ensureDirectory();

  try {
    const file = path.join(
      SESSION_DIR,
      `${id}.json`
    );

    const content = await fs.readFile(file, "utf8");

    return JSON.parse(content);

  } catch (error) {
    if (error.code === "ENOENT") {
      return null;
    }

    throw error;
  }
}

// Return a lightweight list of saved research
export async function getHistory() {
  await ensureDirectory();

  const files = await fs.readdir(SESSION_DIR);

  const sessions = [];

  for (const file of files) {
    if (!file.endsWith(".json")) continue;

    const session = await getSession(
      file.replace(".json", "")
    );

    if (!session) continue;

    sessions.push({
      id: session.id,
      topic: session.topic,
      title: session.report.title,
      generatedAt: session.generatedAt,
      sourcesConsulted: session.sourcesConsulted,
      iterations: session.iterations,
      depth: session.depth,
    });
  }

  // Show the newest research first
  return sessions.sort(
    (a, b) =>
      new Date(b.generatedAt) -
      new Date(a.generatedAt)
  );
}