import "dotenv/config";
import express from "express";
import cors from "cors";
import rateLimit from "express-rate-limit";
import { z } from "zod";

import {
  runResearch,
  answerFollowUp,
} from "./agent.js";

import {
  saveSession,
  getSession,
  getHistory,
} from "./services/history.js";

import {
  generatePDF,
} from "./services/pdf-generator.js";

const app = express();
const PORT = process.env.PORT || 5003;

// Fail early if required configuration is missing
const requiredVariables = [
  "ANTHROPIC_API_KEY",
  "ANTHROPIC_MODEL",
  "TAVILY_API_KEY",
];

for (const variable of requiredVariables) {
  if (!process.env[variable]) {
    throw new Error(`Missing environment variable: ${variable}`);
  }
}

// Enable when running behind Railway's trusted proxy
if (process.env.TRUST_PROXY === "1") {
  app.set("trust proxy", 1);
}

// Allow the configured frontend to access the API
const allowedOrigins = [
  "https://research-assistant-six-sandy.vercel.app",
  ...(process.env.CLIENT_URL || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
];

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      callback(new Error("Origin not allowed."));
    },
  })
);

app.use(express.json({ limit: "20kb" }));

// Limit expensive AI requests
const researchLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,

  message: {
    error: "Too many research requests. Try again later.",
  },
});

const researchSchema = z.object({
  topic: z.string().trim().min(5).max(500),

  depth: z
    .enum(["quick", "standard", "deep"])
    .default("standard"),
    provider: z
  .enum(["tavily", "serper"])
  .default("tavily"),
});

// Limit simultaneous research sessions
let activeResearch = 0;
const MAX_ACTIVE_RESEARCH = 3;

// Combine cancellation and maximum run duration
function createResearchSignal(res) {
  const controller = new AbortController();

  res.on("close", () => {
    controller.abort();
  });

  return AbortSignal.any([
    controller.signal,
    AbortSignal.timeout(10 * 60 * 1000),
  ]);
}

// 1. Health check
app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    status: "healthy",
    service: "ResearchHub AI",
    timestamp: new Date().toISOString(),
  });
});

// 2. Streaming research endpoint
app.get(
  "/api/research/stream",
  researchLimiter,
  async (req, res) => {
    const parsed = researchSchema.safeParse(req.query);

    if (!parsed.success) {
      return res.status(400).json({
        error: "Provide a valid research topic and depth.",
      });
    }

    if (activeResearch >= MAX_ACTIVE_RESEARCH) {
      return res.status(503).json({
        error: "Research service is busy. Try again later.",
      });
    }

    activeResearch++;

    const { topic, depth, provider } = parsed.data;
    const signal = createResearchSignal(res);

    // Required SSE headers
    res.setHeader(
      "Content-Type",
      "text/event-stream; charset=utf-8"
    );

    res.setHeader(
      "Cache-Control",
      "no-cache, no-transform"
    );

    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");

    res.flushHeaders();

    // Send one properly formatted SSE event
    function sendEvent(event) {
      if (!res.destroyed && !res.writableEnded) {
        res.write(
          `data: ${JSON.stringify(event)}\n\n`
        );
      }
    }

    // Keep the connection active between tool calls
    const heartbeat = setInterval(() => {
      if (!res.destroyed && !res.writableEnded) {
        res.write(": heartbeat\n\n");
      }
    }, 15000);

    try {
      const result = await runResearch(topic, {
        depth,
        provider,
        signal,
        onProgress: sendEvent,
      });

      signal.throwIfAborted();

      // Store report before delivering final result
      await saveSession(result);

      sendEvent({
        type: "complete",
        message: "Research completed successfully.",
      });

      sendEvent({
        type: "result",
        data: result,
      });

    } catch (error) {
      console.error("Research error:", error.message);

      sendEvent({
        type: "error",
        message: signal.aborted
          ? "Research was cancelled or timed out."
          : "Research could not be completed. Check backend logs.",
      });

    } finally {
      activeResearch--;
      clearInterval(heartbeat);

      sendEvent({ type: "done" });

      if (!res.destroyed && !res.writableEnded) {
        res.end();
      }
    }
  }
);

// 3. Non-streaming research endpoint
app.post(
  "/api/research",
  researchLimiter,
  async (req, res) => {
    const parsed = researchSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        error: "Provide a valid research topic and depth.",
      });
    }

    if (activeResearch >= MAX_ACTIVE_RESEARCH) {
      return res.status(503).json({
        error: "Research service is busy.",
      });
    }

    activeResearch++;

    try {
      const result = await runResearch(
        parsed.data.topic,
        {
          depth: parsed.data.depth,
          provider: parsed.data.provider,
          signal: createResearchSignal(res),
        }
      );

      await saveSession(result);

      res.json(result);

    } catch (error) {
      console.error(error.message);

      if (!res.destroyed) {
        res.status(500).json({
          error: "Research failed. Check backend logs.",
        });
      }

    } finally {
      activeResearch--;
    }
  }
);

// 4. Get research history
app.get("/api/research/history", async (req, res) => {
  try {
    const history = await getHistory();
    res.json(history);

  } catch (error) {
    console.error(error.message);

    res.status(500).json({
      error: "Unable to retrieve research history.",
    });
  }
});

// Shared session-loading middleware
async function loadSession(req, res, next) {
  try {
    const session = await getSession(req.params.id);

    if (!session) {
      return res.status(404).json({
        error: "Research session not found.",
      });
    }

    req.researchSession = session;

    next();

  } catch (error) {
    console.error(error.message);

    const invalidId =
      error.message === "Invalid research session ID.";

    res.status(invalidId ? 400 : 500).json({
      error: invalidId
        ? "Invalid session ID."
        : "Unable to load research session.",
    });
  }
}

// 5. Get a single research report
app.get(
  "/api/research/history/:id",
  loadSession,
  (req, res) => {
    res.json(req.researchSession);
  }
);

// 6. Download report as PDF
app.get(
  "/api/research/export/:id",
  loadSession,
  (req, res) => {
    generatePDF(req.researchSession, res);
  }
);

// 7. Bonus: follow-up questions
app.post(
  "/api/research/follow-up/:id",
  researchLimiter,
  loadSession,
  async (req, res) => {
    const question = z
      .string()
      .trim()
      .min(3)
      .max(1000)
      .safeParse(req.body.question);

    if (!question.success) {
      return res.status(400).json({
        error: "Please provide a valid question.",
      });
    }

    try {
      const answer = await answerFollowUp(
        req.researchSession,
        question.data
      );

      res.json({ answer });

    } catch (error) {
      console.error(error.message);

      res.status(500).json({
        error: "Unable to answer follow-up question.",
      });
    }
  }
);

// Unknown routes
app.use((req, res) => {
  res.status(404).json({
    error: "Endpoint not found.",
  });
});

// Global error handler
app.use((error, req, res, next) => {
  console.error(error.message);

  if (res.headersSent) {
    return next(error);
  }

  res.status(
    error.message === "Origin not allowed." ? 403 : 500
  ).json({
    error: "Request could not be processed.",
  });
});

// Start the Express server
app.listen(PORT, "0.0.0.0", () => {
  console.log(`ResearchHub API running on port ${PORT}`);
});