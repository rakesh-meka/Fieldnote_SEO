from types import SimpleNamespace
from unittest.mock import MagicMock
import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient
import anthropic
import blog_routes
from app import app
from blog_generation import Generator
from blog_models import Brief, OutlineResult
from blog_store import DraftStore

BRIEF = Brief(topic="Solar energy at home", keyword="solar energy", audience="Homeowners", tone="Friendly", target_words=300).model_dump()
OUTLINE = {"title": "Solar energy for your home", "outline": "## Why solar energy matters\nExplain benefits.\n## Getting started\nConsider the roof."}
ARTICLE = "Solar energy can help homeowners think differently about electricity.\n\n## A practical starting point\nReview your roof, energy use, budget and available advice before deciding.\n\n## Next steps\nAsk a qualified installer to assess your home."
META = {"seo_title": "Solar energy: a practical guide for homeowners", "meta_description": "Explore solar energy for your home, understand the practical considerations, and learn which questions to ask before you get started."}


@pytest.fixture
def client(tmp_path, monkeypatch):
    monkeypatch.setattr(blog_routes, "_store", DraftStore(tmp_path / "drafts.sqlite3"))
    fake = MagicMock()
    fake.outline.return_value = OUTLINE
    fake.article.return_value = {"article": ARTICLE}
    fake.metadata.return_value = META
    monkeypatch.setattr(blog_routes, "generator", fake)
    with TestClient(app) as client:
        yield client, fake


def create(client):
    response = client.post("/blogs/outline", json=BRIEF)
    assert response.status_code == 201
    return response.json()


def generation_request(draft, **extra):
    return {key: draft[key] for key in ("brief", "title", "outline")} | extra


def edit_request(draft):
    return {key: draft[key] for key in ("brief", "title", "outline", "article", "seo_title", "meta_description")}


def test_complete_workflow_and_restart(client):
    http, fake = client
    draft = create(http)
    draft["outline"] += "\n## Reviewed addition\nExplain costs without invented figures."
    draft["brief"]["style"] = "Step-by-step guide"
    result = http.post(f"/blogs/{draft['id']}/generate", json=generation_request(draft))
    assert result.status_code == 200
    saved = result.json()
    assert saved["status"] == "complete"
    assert fake.article.call_args.args[0]["outline"] == draft["outline"]
    assert fake.article.call_args.args[0]["brief"]["style"] == "Step-by-step guide"
    assert fake.metadata.call_args.args[0]["article"] == ARTICLE
    assert saved["checks"]["heading_count"] == 2
    assert saved["checks"]["keyword_in_article"] is True
    saved["article"] += "\n\nA human editor added this sentence."
    saved["meta_description"] = "Human-reviewed description."
    result = http.put(f"/blogs/{draft['id']}", json=edit_request(saved))
    assert result.status_code == 200
    reopened = DraftStore(blog_routes._store.path).get(draft["id"])
    assert reopened["article"].endswith("A human editor added this sentence.")
    assert reopened["checks"]["meta_description_length"] == len(saved["meta_description"])
    assert http.get("/blogs").json()[0]["id"] == draft["id"]


def test_metadata_failure_preserves_article_and_retry_skips_article(client):
    http, fake = client
    draft = create(http)
    fake.metadata.side_effect = HTTPException(429, "Please retry later.")
    assert http.post(f"/blogs/{draft['id']}/generate", json=generation_request(draft)).status_code == 429
    saved = http.get(f"/blogs/{draft['id']}").json()
    assert saved["article"] == ARTICLE
    assert saved["status"] == "article_ready"
    fake.metadata.side_effect = None
    assert http.post(f"/blogs/{draft['id']}/generate", json=generation_request(saved, metadata_only=True)).status_code == 200
    assert fake.article.call_count == 1


def test_article_failure_keeps_outline_and_existing_content(client):
    http, fake = client
    draft = create(http)
    fake.article.side_effect = HTTPException(504, "AI generation timed out.")
    assert http.post(f"/blogs/{draft['id']}/generate", json=generation_request(draft)).status_code == 504
    saved = http.get(f"/blogs/{draft['id']}").json()
    assert saved["outline"] == OUTLINE["outline"]
    assert saved["article"] == ""
    fake.metadata.assert_not_called()


@pytest.mark.parametrize("change", [{"topic": " "}, {"keyword": ""}, {"target_words": 299}, {"target_words": 2600}, {"tone": "unknown"}, {"extra": "ignored?"}])
def test_invalid_brief_does_not_call_ai(client, change):
    http, fake = client
    assert http.post("/blogs/outline", json=BRIEF | change).status_code == 422
    fake.outline.assert_not_called()


def test_unknown_draft_and_update_lock(client):
    http, _ = client
    assert http.get("/blogs/missing").status_code == 404
    draft = create(http)
    with blog_routes.editing(draft["id"]):
        assert http.put(f"/blogs/{draft['id']}", json=edit_request(draft)).status_code == 409
        assert http.post(f"/blogs/{draft['id']}/generate", json=generation_request(draft)).status_code == 409
    assert http.put(f"/blogs/{draft['id']}", json=edit_request(draft)).status_code == 200


def test_metadata_requires_article(client):
    http, _ = client
    draft = create(http)
    assert http.post(f"/blogs/{draft['id']}/generate", json=generation_request(draft, metadata_only=True)).status_code == 400


def test_missing_key_keeps_api_and_storage_available(monkeypatch):
    monkeypatch.delenv("ANTHROPIC_API_KEY", raising=False)
    with pytest.raises(HTTPException) as caught:
        Generator().outline(BRIEF)
    assert caught.value.status_code == 503


@pytest.mark.parametrize("stop,parsed,code", [("max_tokens", None, 502), ("refusal", None, 502), ("end_turn", {"title": "bad"}, 502), ("end_turn", OUTLINE, None)])
def test_provider_structured_output(monkeypatch, stop, parsed, code):
    monkeypatch.setenv("ANTHROPIC_API_KEY", "test-key")
    sdk = MagicMock()
    sdk.__enter__.return_value = sdk
    sdk.messages.parse.return_value = SimpleNamespace(stop_reason=stop, parsed_output=parsed)
    monkeypatch.setattr(anthropic, "Anthropic", lambda **kwargs: sdk)
    if code:
        with pytest.raises(HTTPException) as caught:
            Generator().outline(BRIEF)
        assert caught.value.status_code == code
    else:
        assert Generator().outline(BRIEF) == OUTLINE
        kwargs = sdk.messages.parse.call_args.kwargs
        assert kwargs["output_format"] is OutlineResult
        assert '"tone": "Friendly"' in kwargs["messages"][0]["content"]
