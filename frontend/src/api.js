export const API_BASE = (
  import.meta.env.VITE_API_BASE_URL ||
  "https://research-assistant-production-49f6ce13.up.railway.app/api"
).replace(/\/+$/, "");

// Reusable JSON request helper
async function request(path, options = {}) {
  const response = await fetch(
    `${API_BASE}${path}`,
    options
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "Request failed.");
  }

  return data;
}

export function fetchHistory() {
  return request("/research/history");
}

export function fetchSession(id) {
  return request(
    `/research/history/${encodeURIComponent(id)}`
  );
}

export function askFollowUp(id, question) {
  return request(
    `/research/follow-up/${encodeURIComponent(id)}`,
    {
      method: "POST",

      headers: {
        "Content-Type": "application/json",
      },

      body: JSON.stringify({ question }),
    }
  );
}

// Construct the report download URL
export function getPDFUrl(id) {
  return `${API_BASE}/research/export/${encodeURIComponent(id)}`;
}

// Read SSE events using the Fetch API
export async function streamResearch(
  topic,
  depth,
  provider = "tavily",
  onEvent,
  signal
) {
  const params = new URLSearchParams({
    topic,
    depth,
    provider,
  });

  const response = await fetch(
    `${API_BASE}/research/stream?${params}`,
    {
      signal,

      headers: {
        Accept: "text/event-stream",
      },
    }
  );

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));

    throw new Error(
      data.error || `HTTP error ${response.status}`
    );
  }

  if (!response.body) {
    throw new Error("Streaming is unavailable.");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();

  // Network chunks may contain incomplete SSE events
  let buffer = "";
  let finished = false;
  let receivedResult = false;

  function processEvents() {
    let boundary;

    while (
      (boundary = buffer.indexOf("\n\n")) !== -1
    ) {
      const rawEvent = buffer.slice(0, boundary);

      buffer = buffer.slice(boundary + 2);

      const data = rawEvent
        .split("\n")
        .filter((line) => line.startsWith("data:"))
        .map((line) => line.slice(5).trimStart())
        .join("\n");

      // Ignore heartbeat comments
      if (!data) continue;

      const event = JSON.parse(data);

      onEvent(event);

      if (event.type === "result") {
        receivedResult = true;
      }

      if (event.type === "error") {
        throw new Error(event.message);
      }

      if (event.type === "done") {
        finished = true;
      }
    }
  }

  try {
    while (!finished) {
      const { done, value } = await reader.read();

      if (done) {
        buffer += decoder.decode();
        processEvents();
        break;
      }

      // Preserve text split across network chunks
      buffer += decoder.decode(value, {
        stream: true,
      });

      processEvents();
    }

    if (!finished || !receivedResult) {
      throw new Error(
        "Research connection ended before completion."
      );
    }

  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}