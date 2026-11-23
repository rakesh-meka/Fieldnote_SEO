from contextlib import contextmanager
from threading import Lock
from fastapi import APIRouter, HTTPException
from blog_generation import Generator
from blog_models import Brief, DraftEdit, GenerateRequest
from blog_store import DraftStore

router = APIRouter(prefix="/blogs", tags=["blogs"])
generator = Generator()
_store = None
_active = set()
_guard = Lock()


def store():
    global _store
    with _guard:
        if _store is None:
            _store = DraftStore()
    return _store


@contextmanager
def editing(draft_id):
    with _guard:
        if draft_id in _active:
            raise HTTPException(409, "This draft is being updated. Please wait before retrying.")
        _active.add(draft_id)
    try:
        yield
    finally:
        with _guard:
            _active.discard(draft_id)


def find(draft_id):
    draft = store().get(draft_id)
    if draft is None:
        raise HTTPException(404, "Draft not found.")
    return draft


@router.get("")
def list_drafts():
    return store().list()


@router.post("/outline", status_code=201)
def outline(brief: Brief):
    data = brief.model_dump()
    return store().create(data, generator.outline(data))


@router.get("/{draft_id}")
def get_draft(draft_id: str):
    return find(draft_id)


@router.put("/{draft_id}")
def save_draft(draft_id: str, request: DraftEdit):
    with editing(draft_id):
        draft = find(draft_id)
        draft.update(request.model_dump())
        draft["status"] = "complete" if draft["article"] and draft["seo_title"] and draft["meta_description"] else "article_ready" if draft["article"] else "outline_ready"
        return store().save(draft)


@router.post("/{draft_id}/generate")
def generate(draft_id: str, request: GenerateRequest):
    with editing(draft_id):
        draft = find(draft_id)
        if request.metadata_only:
            if not draft["article"]:
                raise HTTPException(400, "Generate an article before requesting metadata.")
            if any(draft[k] != request.model_dump()[k] for k in ("brief", "title", "outline")):
                raise HTTPException(409, "Save your edits before retrying metadata.")
        else:
            # Persist reviewed input first; keep a previous article if generation fails.
            draft.update(request.model_dump(exclude={"metadata_only"}))
            draft = store().save(draft)
            draft.update(generator.article(draft))
            draft.update(status="article_ready", seo_title="", meta_description="")
            draft = store().save(draft)
        draft.update(generator.metadata(draft))
        draft["status"] = "complete"
        return store().save(draft)
