# ResearchHub AI

An AI research assistant that takes a topic, searches the web, reads sources, takes notes and writes a structured report with citations. It's built on Claude using a tool-calling (ReAct) agent loop, and you can watch its progress live in the browser.

![ResearchHub AI screenshot](screenshots/research-test.png)

## Features

- **Autonomous research agent**: Claude plans searches, reads articles, saves evidence-backed notes and compiles a report using four tools (`web_search`, `read_url`, `save_note`, `compile_report`).
- **Live progress streaming**: Server-Sent Events show each search, read and note as it happens.
- **Research depth levels**: `quick`, `standard` and `deep`, which change how many searches are run and how many sources are cited.
- **Structured reports**: Executive Summary, Key Findings, Data Points, Recommendations and auto-generated References.
- **Search providers**: Tavily (default) or Serper, with automatic fallback to the other one.
- **History**: Completed sessions are saved as JSON and can be browsed later.
- **PDF export**: Download any report as a formatted PDF.
- **Follow-up questions**: Ask about a finished report. Answers come only from the saved notes, with no new web search.
- **Safeguards**: Rate limiting, input validation with Zod, a cap on concurrent research runs, a 10-minute timeout, an iteration cap and prompt-injection-aware system prompts.

## Tech stack

| Layer    | Tech |
|----------|------|
| Frontend | React 19, Vite, Tailwind CSS 4, React Router, lucide-react |
| Backend  | Node.js, Express 5, Anthropic SDK, Cheerio, PDFKit, Zod |
| Search   | Tavily API, Serper API |

## Project structure

```
research-assistant/
├── backend/
│   ├── server.js              # Express API and SSE endpoint
│   ├── agent.js               # Claude ReAct agent loop and follow-up answers
│   ├── tools/
│   │   ├── definitions.js     # Tool schemas given to Claude
│   │   └── implementations.js # Tool execution logic
│   ├── services/
│   │   ├── search.js          # Tavily/Serper search with fallback
│   │   ├── history.js         # JSON file session storage
│   │   └── pdf-generator.js   # PDF report export
│   └── tests/
└── frontend/
    └── src/
        ├── api.js             # API client and SSE stream reader
        ├── pages/             # Home, History
        └── components/        # Input, progress feed, report viewer, sidebar
```

## Getting started

### Prerequisites

- Node.js 20 or later
- An [Anthropic API key](https://console.anthropic.com/)
- A [Tavily API key](https://tavily.com/) (a [Serper](https://serper.dev/) key is optional)

### 1. Clone the repository

```bash
git clone https://github.com/Dominic-kores/research-assistant.git
cd research-assistant
```

### 2. Set up the backend

```bash
cd backend
npm install
cp .env.example .env
```

Fill in `backend/.env`:

```env
PORT=5003
ANTHROPIC_API_KEY=your-anthropic-key
ANTHROPIC_MODEL=claude-sonnet-5-5
TAVILY_API_KEY=your-tavily-key
CLIENT_URL=http://localhost:5173
MAX_ITERATIONS=20
```

> The frontend expects the API at `http://localhost:5003/api` by default. If you use a different `PORT`, set `VITE_API_BASE_URL` in the frontend to match.

Start the server:

```bash
npm run dev    # with auto-reload (nodemon)
# or
npm start
```

### 3. Set up the frontend

In a new terminal:

```bash
cd frontend
npm install
npm run dev
```

Then open http://localhost:5173.

## Environment variables

### Backend (`backend/.env`)

| Variable | Required | Description |
|----------|----------|-------------|
| `ANTHROPIC_API_KEY` | Yes | Anthropic API key |
| `ANTHROPIC_MODEL` | Yes | Claude model ID to use |
| `TAVILY_API_KEY` | Yes | Tavily search API key |
| `SERPER_API_KEY` | No | Serper API key, used as the alternate or fallback provider |
| `SEARCH_PROVIDER` | No | Default provider: `tavily` (default) or `serper` |
| `PORT` | No | API port (default `5003`) |
| `CLIENT_URL` | No | Allowed frontend origin(s) for CORS, comma-separated |
| `MAX_ITERATIONS` | No | Agent loop cap, kept between 15 and 25 (default `20`) |
| `SESSIONS_DIR` | No | Where session JSON files are stored (default `backend/sessions/`) |
| `TRUST_PROXY` | No | Set to `1` when running behind a reverse proxy (e.g. Railway) |

### Frontend (`frontend/.env`)

| Variable | Required | Description |
|----------|----------|-------------|
| `VITE_API_BASE_URL` | No | Backend API base URL (default `http://localhost:5003/api`) |

## API reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET`  | `/api/health` | Health check |
| `GET`  | `/api/research/stream?topic=&depth=&provider=` | Run research and stream progress over SSE |
| `POST` | `/api/research` | Run research without streaming. Body: `{ topic, depth, provider }` |
| `GET`  | `/api/research/history` | List saved research sessions |
| `GET`  | `/api/research/history/:id` | Get one research session |
| `GET`  | `/api/research/export/:id` | Download a report as PDF |
| `POST` | `/api/research/follow-up/:id` | Ask a follow-up question. Body: `{ question }` |

`depth` is one of `quick`, `standard` or `deep`. `provider` is `tavily` or `serper`. Research and follow-up endpoints allow 5 requests per 15 minutes per IP.

## How the agent works

1. The user's topic is sent to Claude along with a system prompt and four tool definitions.
2. Claude calls `web_search` with several different queries, then `read_url` on the most relevant results.
3. Findings from sources it has read are recorded with `save_note`, along with the source URL.
4. Claude calls `compile_report`, linking each report section to the notes that support it. References are built from the sources it consulted.
5. Every tool call and result is streamed to the frontend. The loop stops when the report is compiled, or when the iteration limit or the timeout is reached.

## Testing

```bash
cd backend
npm test
```

## Scripts

| Location | Command | Description |
|----------|---------|-------------|
| backend  | `npm run dev` | Start the API with nodemon |
| backend  | `npm start` | Start the API |
| backend  | `npm test` | Run tests with the Node test runner |
| frontend | `npm run dev` | Start the Vite dev server |
| frontend | `npm run build` | Production build |
| frontend | `npm run lint` | Run ESLint |
