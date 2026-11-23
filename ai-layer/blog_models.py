from typing import Literal
from pydantic import BaseModel, ConfigDict, Field


class Model(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")


class Brief(Model):
    topic: str = Field(min_length=3, max_length=300)
    keyword: str = Field(min_length=2, max_length=120)
    audience: str = Field(default="General readers", min_length=2, max_length=200)
    business_name: str = Field(default="", max_length=120)
    business_type: str = Field(default="", max_length=160)
    target_location: str = Field(default="", max_length=160)
    conversion_goal: str = Field(default="Inform readers", max_length=160)
    tone: Literal["Informative", "Friendly", "Professional", "Conversational", "Persuasive"] = "Informative"
    style: Literal["Clear and explanatory", "Step-by-step guide", "Listicle", "Storytelling"] = "Clear and explanatory"
    target_words: int = Field(default=1000, ge=300, le=2500)


class OutlineResult(Model):
    title: str = Field(min_length=3, max_length=200)
    outline: str = Field(min_length=20, max_length=12000, description="Markdown outline with H2 and H3 headings and notes for each section")


class ArticleResult(Model):
    article: str = Field(min_length=100, max_length=60000, description="Complete English Markdown article; use H2/H3 headings, do not repeat the title as an H1")


class MetadataResult(Model):
    seo_title: str = Field(min_length=3, max_length=200)
    meta_description: str = Field(min_length=20, max_length=500)


class DraftEdit(OutlineResult):
    brief: Brief
    article: str = Field(default="", max_length=60000)
    seo_title: str = Field(default="", max_length=200)
    meta_description: str = Field(default="", max_length=500)


class GenerateRequest(OutlineResult):
    brief: Brief
    metadata_only: bool = False
