import json
import os
import re
import sqlite3
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
from uuid import uuid4


def checks(draft):
    article = draft.get("article", "")
    brief = draft["brief"]
    words = len(re.findall(r"\b[\w]+(?:['’-][\w]+)*\b", article))
    headings = len(re.findall(r"^#{2,3}\s+\S", article, flags=re.MULTILINE))
    keyword = brief["keyword"].casefold()
    return {
        "word_count": words,
        "target_words": brief["target_words"],
        "keyword_in_article": keyword in article.casefold(),
        "keyword_in_title": keyword in draft.get("title", "").casefold(),
        "heading_count": headings,
        "seo_title_length": len(draft.get("seo_title", "")),
        "meta_description_length": len(draft.get("meta_description", "")),
    }


class DraftStore:
    def __init__(self, path=None):
        self.path = Path(path or os.getenv("BLOG_DB_PATH", str(Path(__file__).parent / "data" / "blogs.sqlite3")))
        self.path.parent.mkdir(parents=True, exist_ok=True)
        with self.connect() as db:
            db.execute("CREATE TABLE IF NOT EXISTS drafts (id TEXT PRIMARY KEY, payload TEXT NOT NULL, updated_at TEXT NOT NULL)")

    @contextmanager
    def connect(self):
        db = sqlite3.connect(self.path, timeout=10)
        try:
            with db:
                yield db
        finally:
            db.close()

    def create(self, brief, outline):
        now = datetime.now(timezone.utc).isoformat()
        draft = {"id": str(uuid4()), "brief": brief, **outline, "article": "", "seo_title": "", "meta_description": "", "status": "outline_ready", "created_at": now, "updated_at": now}
        return self.save(draft)

    def save(self, draft):
        draft = dict(draft)
        draft["updated_at"] = datetime.now(timezone.utc).isoformat()
        draft["checks"] = checks(draft)
        with self.connect() as db:
            db.execute("INSERT INTO drafts VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET payload=excluded.payload, updated_at=excluded.updated_at", (draft["id"], json.dumps(draft), draft["updated_at"]))
        return draft

    def get(self, draft_id):
        with self.connect() as db:
            row = db.execute("SELECT payload FROM drafts WHERE id=?", (draft_id,)).fetchone()
        return json.loads(row[0]) if row else None

    def list(self):
        with self.connect() as db:
            rows = db.execute("SELECT payload FROM drafts ORDER BY updated_at DESC").fetchall()
        return [{key: d[key] for key in ("id", "title", "status", "updated_at", "brief")} for d in (json.loads(row[0]) for row in rows)]
