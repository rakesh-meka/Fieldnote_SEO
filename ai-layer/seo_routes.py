from fastapi import APIRouter

from seo_advisor import SEOAdvisor
from seo_models import SEORequest

router = APIRouter(prefix="/seo", tags=["seo-advisor"])
advisor = SEOAdvisor()


@router.post("/advice")
def get_seo_advice(request: SEORequest):
    return advisor.advise(request.model_dump())
