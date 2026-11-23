"""Explicit browser-test server, never imported by production. No paid AI calls."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from app import app
import blog_routes
from blog_store import DraftStore
from test_blogs import OUTLINE, ARTICLE, META


class FixtureGenerator:
    def outline(self, brief):
        return {**OUTLINE, "title": "TEST FIXTURE: " + brief["topic"]}

    def article(self, draft):
        return {"article": ARTICLE}

    def metadata(self, draft):
        return META


if __name__ == "__main__":
    import uvicorn
    blog_routes._store = DraftStore(Path(__file__).resolve().parents[2] / ".artifacts" / "browser-test.sqlite3")
    blog_routes.generator = FixtureGenerator()
    uvicorn.run(app, host="127.0.0.1", port=3001)
