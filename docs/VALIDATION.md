# Implementation validation

Verified on 19 November 2026.

- Frontend production build: passed TypeScript and Vite compilation.
- Python API tests: 16 passed, including reviewed-outline propagation, SQLite reopening, failed metadata recovery, invalid input and output, missing credentials, unknown drafts and write exclusion.
- Express gateway tests: 5 passed, covering request forwarding, validation errors, timeout handling, sanitization and legacy chat validation.
- Live Anthropic smoke test: outline (201), article and metadata (200); resulting isolated draft reached `complete`. This used the configured model and server credential. The result was 557 words against a requested 300, and its meta description was 174 characters. These are advisory targets, not enforced editorial guarantees.
- Browser workflow in an isolated fixture workspace: outline generation, reviewed outline, article generation, editing, saving, saved-draft search/reopen, persistence after page reload, clipboard copy and Markdown download succeeded.
- Confirmed exported Markdown contains current saved edits and metadata.
- Preview rendered literal `<script>` markup and a `javascript:` link as inert text.
- Desktop and mobile screenshots captured. Mobile document width matched its 390px viewport; no horizontal overflow. Mobile navigation opens and closes; hidden navigation is excluded from keyboard interaction via CSS visibility. No browser console errors were reported.
- Native unsaved-navigation confirmation is implemented, but automated cancellation of the browser dialog was not reliably observable with this browser integration.
- Local startup and AI-only restart were exercised. The AI service was restarted with outbound network access after the initial sandbox connection failed. The open browser's input was preserved.

Browser screenshots are under `.artifacts/`; automated/live test databases are isolated there. Production drafts use `ai-layer/data/blogs.sqlite3`. No existing environment file or reference document was replaced.
