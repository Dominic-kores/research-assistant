import "dotenv/config";

// Request real search results from Serper
async function searchSerper(query, signal) {
  if (!process.env.SERPER_API_KEY) {
    throw new Error("Serper API key is missing.");
  }

  const timeout = AbortSignal.timeout(15000);

  const response = await fetch(
    "https://google.serper.dev/search",
    {
      method: "POST",

      headers: {
        "X-API-KEY": process.env.SERPER_API_KEY,
        "Content-Type": "application/json",
      },

      body: JSON.stringify({
        q: query,
        num: 6,
      }),

      signal: signal
        ? AbortSignal.any([signal, timeout])
        : timeout,
    }
  );

  if (!response.ok) {
    throw new Error(
      `Serper returned HTTP ${response.status}`
    );
  }

  const data = await response.json();

  // Normalize Serper results to the Tavily format
  return (data.organic || []).map((item) => ({
    title: item.title,
    url: item.link,
    content: item.snippet || "",
  }));
}

// Support a preferred provider and automatic fallback
export async function searchWithFallback(
  query,
  searchTavily,
  signal,
  preferred = process.env.SEARCH_PROVIDER || "tavily"
) {
  const providers =
    preferred === "serper"
      ? ["serper", "tavily"]
      : ["tavily", "serper"];

  for (const provider of providers) {
    signal?.throwIfAborted();

    try {
      const results =
        provider === "serper"
          ? await searchSerper(query, signal)
          : await searchTavily(query, signal);

      const usableResults = results.filter((item) => {
        try {
          const url = new URL(item.url);

          return ["http:", "https:"].includes(
            url.protocol
          );

        } catch {
          return false;
        }
      });

      if (usableResults.length > 0) {
        return {
          provider,
          results: usableResults,
        };
      }

    } catch (error) {
      signal?.throwIfAborted();

      console.warn(
        `${provider} search failed: ${error.message}`
      );
    }
  }

  throw new Error(
    "Both search providers failed to return results."
  );
}