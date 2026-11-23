# Luma SEO & Editorial Studio

A local AI SEO Advisor & Editorial Studio. Ask questions about a website, page, or local search goal and get a structured action plan. Or turn a topic into an editable outline, review it, generate an article and SEO metadata, then edit, save and export Markdown.

## Architecture

```mermaid
flowchart LR
    User[Site owner] --> UI[React + TypeScript / Vite :5173]
    UI --> Gateway[Express API gateway :5000]
    Gateway --> API[FastAPI :3000]
    API --> Workflow[Outline → Article → Metadata]
    API --> Advisor[Question → Strategy → Action plan]
    Workflow --> Claude[Anthropic structured output]
    Advisor --> Claude
    Workflow --> DB[(SQLite drafts)]
    API --> DB
    UI --> Export[Copy / Markdown download]
```

The existing three folders remain the application boundaries. `backend-layer` validates transport and forwards API requests. `ai-layer` owns prompts, Pydantic validation, generation and persistence. `frontend-layer` owns the writing workspace and SEO advisor. The old chatbot screen is retained as unused source; `/api/chat` and `/chat` still work. Existing RAG files and documents are preserved, but never used by the blog workflow.

## Setup (Windows PowerShell)

Run from `C:\SEO_Chatbot_V2`. Python 3.14 and Node 24 were used for validation.

```powershell
py -3.14 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r ai-layer\requirements-lock.txt
npm --prefix backend-layer ci
npm --prefix frontend-layer ci
```

The lock file includes the tested Python runtime and test dependencies. `requirements.txt` and `requirements-dev.txt` describe the direct dependency ranges. Optional legacy document-chat dependencies are in `ai-layer/Rag/requirements.txt`; they are not needed to run the blog generator.

Existing `.env` files are preserved. For a fresh checkout, copy each layer's `.env.example` to `.env` **only if that file does not already exist**. Set your real `ANTHROPIC_API_KEY` in `ai-layer/.env`. `ANTHROPIC_MODEL` selects a model with structured-output support. Keys remain server-side. Never put credentials in a `VITE_` variable.

## Run

```powershell
.\start.ps1
```

Open [Luma Editorial Studio](http://localhost:5173). The script starts hidden local processes and writes logs to `.artifacts`. Use `./stop.ps1` to stop only the processes it started. Ports 3000, 5000 and 5173 must be available. The scripts use these default ports; if you change them, run the services manually with matching environment configuration.

After changing AI configuration, `./scripts/restart-ai.ps1` restarts only the Python service and preserves the open browser workspace.

Alternatively, run these in three terminals from the project root:

```powershell
.\.venv\Scripts\python.exe -m uvicorn app:app --app-dir ai-layer --host 127.0.0.1 --port 3000
```

```powershell
node backend-layer/server.js
```

```powershell
npm --prefix frontend-layer run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

Interactive Python API documentation: [http://127.0.0.1:3000/docs](http://127.0.0.1:3000/docs).

## Writing workflow

1. Enter a topic, keyword, audience, tone, style, and length (300–2,500 words). English is used throughout.
2. Generate an outline. The server saves the resulting title, brief and outline automatically.
3. Edit the outline, title or brief, then select **Generate article**. The reviewed input is saved before generation.
4. The server writes and saves the article, then generates metadata in a separate request. If metadata fails, reopen the draft and use **SEO & metadata → Generate metadata**; the article will not be generated again.
5. Edit the article and metadata, then select **Save changes**. The preview updates immediately. Copy and export use current editor contents, including unsaved edits.
6. Reopen the result from **Saved drafts**. SQLite survives service restarts.

Generation failures never substitute sample output. Refreshing the page clears unsaved editor changes; navigation and browser-close warnings help prevent accidental loss. Regenerating an existing article requires confirmation because successful generation replaces its article and metadata. If generation times out, reopen the draft to inspect saved progress before retrying.

## API contract

The gateway wraps successful responses as `{ "success": true, "data": ... }` and errors as `{ "success": false, "error": "..." }`. FastAPI returns plain resource JSON.

| Gateway route | Purpose |
|---|---|
| `GET /health` | Gateway availability |
| `GET /api/status` | AI service availability and configuration status (not proof of valid credentials) |
| `POST /api/blogs/outline` | Brief → new persisted draft, HTTP 201 |
| `POST /api/seo/advice` | SEO question and optional page context → strategy and prioritized recommendations |
| `POST /api/blogs/{id}/generate` | Reviewed brief/title/outline → article + metadata |
| `GET /api/blogs` | Summaries sorted by latest update |
| `GET /api/blogs/{id}` | Complete saved draft |
| `PUT /api/blogs/{id}` | Replace editable fields and recompute checks |

An outline request contains `topic`, `keyword`, `audience`, optional `business_name`, `business_type`, `target_location`, and `conversion_goal`, plus `tone`, `style`, and `target_words`. The SEO advisor accepts a `question`, optional business/page/location context, optional page text, tone, and up to eight prior conversation turns. It does not crawl URLs or inspect live search results. Generation contains `brief`, `title`, `outline`, and optional `metadata_only: true` (requires a saved article). Save contains `brief`, `title`, `outline`, `article`, `seo_title`, and `meta_description`. IDs and timestamps are server-managed. See the Postman collection and `/docs` for runnable examples and validation rules.

Drafts progress through `outline_ready`, `article_ready`, and `complete`. Complete means all generated fields exist, not that editorial facts were verified. Database transactions are short and never held during model calls. Concurrent writes to the same draft return 409 while generation runs. Run one Python worker for this local application; cross-process coordination and collaborative editing are out of scope.

## Prompt framework and checks

The generation framework is a plain Python chain, without an agent framework dependency:

- **Outline:** brief → structured title and Markdown headings with talking points.
- **Article:** reviewed brief, title and outline → complete Markdown article.
- **Metadata:** brief, title and actual article → SEO title and meta description.
- **SEO advice chain:** user question and optional business/page context → search strategy → prioritized, structured actions.

Audience, tone, style, business details and location travel with the content stages. The advisor classifies intent and supplied evidence before generating its prioritized action plan. Prompts treat user content as data and forbid invented statistics or claims of research. Pydantic validates model responses; truncation, refusal, provider authentication, rate limits and timeouts produce actionable errors. The provider timeout is 100 seconds per stage, the gateway timeout 230 seconds, and browser timeout 240 seconds. Automatic paid retries are disabled.

Checks report word count, literal case-insensitive keyword presence, H2/H3 heading count, and metadata character lengths. Length and keyword checks are advisory, not an SEO score. They do not verify facts, originality, ranking potential or live search volume. Review facts before publishing. Markdown preview supports headings, paragraphs, lists, emphasis, code, blockquotes and HTTP(S) links. Raw HTML is displayed as text; scripts are never executed.

## Data and local scope

SQLite lives at `ai-layer/data/blogs.sqlite3` by default; `BLOG_DB_PATH` can set an absolute alternative path. Copy the database while the services are stopped to back up drafts. Secrets, the database, dependencies and test artifacts are ignored by Git. Existing data is not migrated or deleted. There are no logins, cloud deployment, web research, or CMS connections. Services bind to loopback; do not expose this unauthenticated application publicly.

## Validation

```powershell
.\.venv\Scripts\python.exe -m pytest ai-layer\tests -q
node --test backend-layer/gateway.test.js
npm --prefix frontend-layer run build
```

Tests mock paid generation and use temporary SQLite files. They cover the existing blog workflow, persistence, validation, provider errors and gateway behavior. The newly added SEO advisor chain is not yet covered by automated tests.

`ai-layer/tests/browser_fixture.py` is an explicit test-only server on port 3001, using `.artifacts/browser-test.sqlite3` and outputs prefixed `TEST FIXTURE`. It is not a production fallback. Browser verification used a separate gateway on 5001 and frontend on 5174 so user drafts were not modified.

Import `docs/Luma.postman_collection.json` into Postman. Set `base_url` if needed; the collection captures `draft_id` and draft fields automatically. The outline and article requests make paid AI calls.

Optional live verification (makes three paid model requests, writes only `.artifacts/live-smoke.sqlite3`):

```powershell
.\.venv\Scripts\python.exe scripts/live_smoke.py
```

If Python's Windows Store alias fails, use the project's `.venv\Scripts\python.exe`. A missing API key does not prevent opening drafts or editing; generation requires valid Anthropic credentials, model access and account credit.
