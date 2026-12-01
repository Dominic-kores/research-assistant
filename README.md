# ResearchHub AI — AI Research Assistant

ResearchHub AI is a full-stack, agent-powered research application
that autonomously searches the web, reads articles, extracts key
findings, and generates structured research reports with citations.

Powered by Anthropic Claude, the application uses the ReAct
(Reasoning + Acting) pattern, tool calling, and real-time streaming
to automate multi-step research workflows.

## Project Objectives

- Build an autonomous AI agent using the Anthropic SDK.
- Implement the ReAct agent execution loop.
- Define and execute tools using JSON Schema.
- Integrate real-time web search and content extraction.
- Stream agent progress using Server-Sent Events (SSE).
- Generate structured research reports with citations.
- Manage persistent research history.
- Export research reports as downloadable PDFs.
- Deploy a full-stack AI-powered application.

## Key Features

- Autonomous AI research agent
- Real-time web search using Tavily
- Automatic article reading and content extraction
- Evidence-based research findings
- Structured reports with clickable citations
- Real-time research progress dashboard
- Quick, Standard and Deep research modes
- Research history and session management
- Downloadable PDF reports
- Follow-up questions using existing research notes
- Multiple search providers with automatic fallback (optional)
- Research cancellation
- Responsive and modern user interface
- Error handling and input validation
- Rate limiting and agent iteration limits

## Technology Stack

| Technology | Purpose |
|------------|---------|
| React.js | Frontend development |
| Vite | Frontend development environment |
| Tailwind CSS | User interface styling |
| Lucide React | Icons |
| React Router | Application navigation |
| Node.js | Backend runtime |
| Express.js | REST API |
| Anthropic Claude SDK | AI agent |
| Tavily API | Web search and content extraction |
| Serper API | Alternative search provider (optional) |
| Cheerio | HTML content cleaning |
| Zod | Input validation |
| PDFKit | PDF generation |
| JSON Files | Persistent research storage |
| SSE | Real-time progress streaming |
| Vercel | Frontend deployment |
| Railway | Backend deployment |

## How the AI Agent Works

The application follows the ReAct (Reasoning + Acting)
agent execution pattern.

```text
User Research Topic
        ↓
Claude AI Agent
        ↓
Select Research Tool
        ↓
Execute Tool
        ↓
Observe Tool Results
        ↓
Evaluate Available Information
        ↓
Repeat Until Research Is Complete
        ↓
Compile Structured Report
        ↓
Save Research Session
        ↓
Display Report / Download PDF
```

The agent operates with a maximum of 20 iterations by
default to prevent infinite loops and excessive API usage.

##  Agent Tools

| Tool | Description |
|------|-------------|
| web_search() | Searches the web for relevant information |
| read_url() | Reads and extracts article content |
| save_note() | Saves research findings and their sources |
| compile_report() | Compiles findings into a structured report |

The agent autonomously determines which tools to execute
based on the research topic and previously collected information.

##  Research Report Structure

Every completed research report contains:

1. **Executive Summary** — Overview of the research topic.
2. **Key Findings** — Evidence-based findings with citations.
3. **Data Points** — Relevant statistics, facts and figures.
4. **Recommendations** — Actionable research recommendations.
5. **References** — Numbered sources with clickable URLs.

## Project Structure

```text
research-assistant/
│
├── backend/
│   ├── tools/
│   │   ├── definitions.js
│   │   └── implementations.js
│   │
│   ├── services/
│   │   ├── history.js
│   │   ├── pdf-generator.js
│   │   └── search.js
│   │
│   ├── sessions/
│   ├── tests/
│   │   └── tools.test.js
│   │
│   ├── agent.js
│   ├── server.js
│   ├── .env.example
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── ResearchInput.jsx
│   │   │   ├── ProgressFeed.jsx
│   │   │   ├── ReportViewer.jsx
│   │   │   └── HistorySidebar.jsx
│   │   │
│   │   ├── pages/
│   │   │   ├── Home.jsx
│   │   │   └── History.jsx
│   │   │
│   │   ├── api.js
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   │
│   ├── vite.config.js
│   ├── vercel.json
│   └── package.json
│
├── .gitignore
└── README.md
```

##  Getting Started

### Prerequisites

Ensure the following are installed or available:

- Node.js 22.12 or newer
- npm
- Git
- VS Code
- Anthropic API key
- Tavily API key
- Serper API key (optional)

### 1. Clone the Repository

```bash
git clone https://github.com/Dominic-kores/research-assistant

cd research-assistant
```

### 2. Backend Setup

```bash
cd backend

npm install
```

Create the environment file:

```bash
cp .env.example .env
```

Configure the backend `.env` file:

```env
PORT=5003

ANTHROPIC_API_KEY=your_anthropic_api_key
ANTHROPIC_MODEL=your_supported_claude_model_id

TAVILY_API_KEY=your_tavily_api_key

SERPER_API_KEY=your_optional_serper_api_key
SEARCH_PROVIDER=tavily

CLIENT_URL=http://localhost:5173

MAX_ITERATIONS=20
```

Start the backend:

```bash
npm run dev
```

### 3. Frontend Setup

Open a separate terminal from the project root:

```bash
cd frontend

npm install
```

Create a `.env` file:

```env
VITE_API_BASE_URL=http://localhost:5003/api
```

Start the frontend:

```bash
npm run dev
```

##  Local Application URLs

| Service | URL |
|---------|-----|
| Frontend | http://localhost:5173 |
| Backend | http://localhost:5003 |
| Health Check | http://localhost:5003/api/health |

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/health | Backend health check |
| GET | /api/research/stream?topic=... | Stream research progress |
| POST | /api/research | Start non-streaming research |
| GET | /api/research/history | Retrieve research history |
| GET | /api/research/history/:id | Retrieve a specific report |
| GET | /api/research/export/:id | Download report as PDF |
| POST | /api/research/follow-up/:id | Ask a follow-up question |

##  Research Depth Modes

| Mode | Target Sources | Search Queries |
|------|----------------|----------------|
| Quick | 3–5 | 2 |
| Standard | 3–8 | 2–3 |
| Deep | 8–10 | 4 |

Research duration and source availability depend on the
complexity of the topic and external API performance.

##  Real-Time Streaming

The application uses Server-Sent Events (SSE) to stream
agent activities from the backend to the frontend.

Supported events include:

- `start` — Research session started.
- `iteration` — Current agent iteration.
- `tool_use` — Agent executing a research tool.
- `tool_result` — Tool execution completed.
- `warning` — Recoverable tool execution issue.
- `complete` — Research completed successfully.
- `result` — Final research report.
- `error` — Research execution failed.
- `done` — Streaming connection closed.

##  Research History

Completed research sessions are stored as JSON files.

Each session contains:

- Unique session ID
- Research topic
- Generation timestamp
- Research depth
- Structured report
- Research notes
- Source references
- Number of sources consulted
- Agent iterations
- Token usage

Users can revisit previous reports and download them
as PDF documents without repeating the research process.

##  Testing

Run backend unit tests:

```bash
cd backend

npm test
```

Test the backend health endpoint:

```bash
curl http://localhost:5003/api/health
```

Test non-streaming research:

```bash
curl -X POST http://localhost:5003/api/research \
  -H "Content-Type: application/json" \
  -d '{
    "topic": "AI adoption in Kenyan agriculture",
    "depth": "quick"
  }'
```

Build the frontend:

```bash
cd frontend

npm run build
```

##  Security and Error Handling

- Environment variables protect API credentials.
- Zod validates user inputs and tool arguments.
- CORS restricts permitted browser origins.
- Rate limiting controls excessive research requests.
- Maximum iterations prevent runaway agents.
- Request timeouts prevent indefinite execution.
- Source URL validation reduces fabricated references.
- Research sessions maintain independent agent memory.
- Retrieved website content is treated as untrusted data.

Authentication and per-user session ownership are required
before unrestricted public use.

## Deployment

| Platform | Service |
|----------|---------|
| Vercel | React frontend |
| Railway | Express backend |
| Railway Volume | Persistent research history |
| GitHub | Source code management |

### Live Application

- **Frontend:** https://research-assistant-six-sandy.vercel.app
- **Backend:** https://research-assistant-production-49f6ce13.up.railway.app/api



## Example Research Topics

- Impact of artificial intelligence on Kenyan agriculture.
- Commercial livestock farming opportunities in Africa.
- Emerging technologies in supply chain management.
- Renewable energy opportunities in Kenya.
- Digital transformation in African businesses.
- Smart farming and precision agriculture.
- AI-powered livestock management systems.

##  Learning Outcomes

This project demonstrates practical understanding of:

- Autonomous AI agents
- ReAct reasoning and acting patterns
- Agent execution loops
- Anthropic SDK integration
- Tool calling with JSON Schema
- External API integration
- Server-Sent Events and real-time streaming
- Research report generation
- Persistent session management
- Server-side PDF generation
- Full-stack application deployment

## Future Improvements

- User authentication and authorization
- PostgreSQL database integration
- Private research workspaces
- AI-powered research analytics
- Model Context Protocol (MCP) integration
- Scheduled research automation using n8n
- Semantic search and vector embeddings
- Multi-agent research collaboration
- Multilingual research reports
- Email delivery of completed reports




##  Author

**Dominic Kores Kisioya**

Full-Stack Software & AI Engineer


**ResearchHub AI — Discover. Research. Understand.**