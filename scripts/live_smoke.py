"""One live three-stage smoke test, isolated from user drafts. Makes paid API calls."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "ai-layer"))
from fastapi.testclient import TestClient
from app import app
import blog_routes
from blog_store import DraftStore

blog_routes._store = DraftStore(Path(__file__).resolve().parents[1] / ".artifacts" / "live-smoke.sqlite3")
with TestClient(app) as client:
    outline = client.post("/blogs/outline", json={"topic": "Practical ways to build a daily reading habit", "keyword": "daily reading habit", "audience": "Busy adults", "tone": "Friendly", "style": "Step-by-step guide", "target_words": 300})
    print("Outline status:", outline.status_code)
    if outline.status_code != 201:
        print(outline.json().get("detail", "Request failed"))
        sys.exit(1)
    draft = outline.json()
    result = client.post(f"/blogs/{draft['id']}/generate", json={key: draft[key] for key in ("brief", "title", "outline")})
    print("Article/metadata status:", result.status_code)
    if result.status_code != 200:
        print(result.json().get("detail", "Request failed"))
        sys.exit(1)
    print("Saved status:", result.json()["status"])
    print("Checks:", result.json()["checks"])
