from typing import Literal

from pydantic import Field

from blog_models import Model


class SEOHistoryMessage(Model):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=5000)


class SEORequest(Model):
    question: str = Field(min_length=4, max_length=1200)
    business_name: str = Field(default="", max_length=120)
    business_type: str = Field(default="", max_length=160)
    website_url: str = Field(default="", max_length=500)
    page_url: str = Field(default="", max_length=500)
    target_location: str = Field(default="", max_length=160)
    primary_keyword: str = Field(default="", max_length=160)
    audience: str = Field(default="", max_length=200)
    conversion_goal: str = Field(default="Leads", max_length=160)
    tone: Literal["Clear and practical", "Friendly", "Professional", "Direct"] = "Clear and practical"
    page_content: str = Field(default="", max_length=12000)
    history: list[SEOHistoryMessage] = Field(default_factory=list, max_length=8)


class SEOPlan(Model):
    search_intent: Literal["Informational", "Commercial", "Transactional", "Navigational", "Local", "Mixed", "Unclear"]
    target_query: str = Field(min_length=3, max_length=200)
    reader_need: str = Field(min_length=10, max_length=500)
    evidence_supplied: list[str] = Field(default_factory=list, max_length=8)
    information_gaps: list[str] = Field(default_factory=list, max_length=8)
    local_relevance: Literal["High", "Medium", "Low", "Unknown"]
    content_direction: str = Field(min_length=10, max_length=600)
    focus_areas: list[str] = Field(min_length=2, max_length=5)


class SEOAction(Model):
    priority: Literal["Do first", "Next", "Later"]
    area: Literal["Content", "On-page", "Local SEO", "Technical", "Trust", "Measurement"]
    action: str = Field(min_length=10, max_length=240)
    reason: str = Field(min_length=10, max_length=500)
    steps: list[str] = Field(min_length=1, max_length=5)
    effort: Literal["Low", "Medium", "High"]


class SEORecommendations(Model):
    summary: str = Field(min_length=30, max_length=1400)
    action_plan: list[SEOAction] = Field(min_length=4, max_length=8)
    suggested_title: str = Field(min_length=3, max_length=200)
    suggested_meta_description: str = Field(min_length=20, max_length=300)
    suggested_h1: str = Field(min_length=3, max_length=160)
    content_gaps: list[str] = Field(min_length=2, max_length=6)
    local_actions: list[str] = Field(default_factory=list, max_length=6)
    technical_checks: list[str] = Field(min_length=2, max_length=6)
    measurement_plan: list[str] = Field(min_length=2, max_length=5)
    information_to_collect: list[str] = Field(default_factory=list, max_length=6)
    limitations: list[str] = Field(min_length=1, max_length=4)
