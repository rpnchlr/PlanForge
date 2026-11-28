import json
import os
from typing import Any

import httpx
from dotenv import load_dotenv
from fastapi import Depends, FastAPI, Header, HTTPException, Request, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

load_dotenv()

app = FastAPI(
    title="PlanForge API",
    description="AI-assisted engineering project planning API with API-key authentication and webhooks.",
    version="1.0.0",
    docs_url="/api/docs",
    openapi_url="/api/openapi.json",
)

origins = [item.strip() for item in os.getenv("CORS_ORIGINS", "*").split(",") if item.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


class ProjectPlanRequest(BaseModel):
    title: str = Field(min_length=4, max_length=120)
    problem_statement: str = Field(min_length=20, max_length=500)
    domain: str = Field(default="Artificial Intelligence", max_length=60)
    duration_weeks: int = Field(default=8, ge=2, le=52)
    experience_level: str = Field(default="Intermediate", max_length=30)
    team_size: int = Field(default=1, ge=1, le=20)
    technologies: str = Field(default="", max_length=240)
    constraints: str = Field(default="", max_length=500)


class PlanPhase(BaseModel):
    name: str
    outcome: str
    duration: str
    tasks: list[str]


class ApiEndpoint(BaseModel):
    method: str
    path: str
    purpose: str


class Risk(BaseModel):
    risk: str
    mitigation: str


class ProjectPlan(BaseModel):
    title: str
    one_liner: str
    summary: str
    objectives: list[str]
    recommended_stack: list[str]
    evaluation_metrics: list[str]
    phases: list[PlanPhase]
    api_contract: list[ApiEndpoint]
    risks: list[Risk]
    safety_notes: list[str]
    source: str = "gemini"


class WebhookEvent(BaseModel):
    event: str = Field(min_length=3, max_length=80)
    plan_id: str = Field(min_length=1, max_length=120)
    status: str = Field(min_length=1, max_length=40)
    message: str = Field(default="", max_length=500)


def require_api_key(x_api_key: str | None = Header(default=None)) -> None:
    """Protect external integrations while keeping the browser UI on its same-origin route."""
    expected = os.getenv("API_KEY", "").strip()
    if not expected:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="API authentication is not configured. Set API_KEY in the server environment.",
        )
    if x_api_key != expected:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or missing X-API-Key.")


def require_webhook_secret(x_webhook_secret: str | None = Header(default=None)) -> None:
    expected = os.getenv("WEBHOOK_SECRET", "").strip()
    if not expected:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail="Webhook secret is not configured.")
    if x_webhook_secret != expected:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or missing X-Webhook-Secret.")


@app.get("/api/health")
async def health() -> dict[str, Any]:
    return {
        "status": "ok",
        "service": "planforge",
        "gemini_configured": bool(os.getenv("GEMINI_API_KEY", "").strip()),
        "api_auth_configured": bool(os.getenv("API_KEY", "").strip()),
    }


@app.post("/api/plans", response_model=ProjectPlan)
async def create_browser_plan(payload: ProjectPlanRequest) -> ProjectPlan:
    """Same-origin route used by the PlanForge browser interface."""
    return await build_plan(payload)


@app.post("/api/v1/plans", response_model=ProjectPlan, dependencies=[Depends(require_api_key)])
async def create_external_plan(payload: ProjectPlanRequest) -> ProjectPlan:
    """Authenticated API route for external applications."""
    return await build_plan(payload)


@app.post("/api/v1/webhooks/plan-updates", status_code=status.HTTP_202_ACCEPTED, dependencies=[Depends(require_webhook_secret)])
async def receive_plan_update(event: WebhookEvent, request: Request) -> dict[str, Any]:
    """Receive external review/deployment updates using JSON and a shared webhook secret."""
    return {
        "accepted": True,
        "event": event.event,
        "plan_id": event.plan_id,
        "status": event.status,
        "message": event.message,
        "received_from": request.client.host if request.client else "unknown",
    }


async def build_plan(payload: ProjectPlanRequest) -> ProjectPlan:
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key:
        return local_starter_plan(payload)
    try:
        generated = await ask_gemini(payload, api_key)
        generated.source = "gemini"
        return generated
    except (httpx.HTTPError, ValueError, KeyError, TypeError, json.JSONDecodeError) as exc:
        # A usable local draft keeps the demo available if the free-tier API is rate-limited.
        fallback = local_starter_plan(payload)
        fallback.source = "fallback"
        return fallback


async def ask_gemini(payload: ProjectPlanRequest, api_key: str) -> ProjectPlan:
    model = os.getenv("GEMINI_MODEL", "gemini-3.8-flash")
    prompt = f"""You are a pragmatic engineering mentor. Create a concise, buildable project blueprint.
Return ONLY valid JSON matching this exact shape:
{{"title":"string","one_liner":"string","summary":"string","objectives":["string"],"recommended_stack":["string"],"evaluation_metrics":["string"],"phases":[{{"name":"string","outcome":"string","duration":"string","tasks":["string"]}}],"api_contract":[{{"method":"GET or POST","path":"string","purpose":"string"}}],"risks":[{{"risk":"string","mitigation":"string"}}],"safety_notes":["string"]}}
Use 3-5 objectives, 4 delivery phases, 3-5 endpoints, 3 risks, and 3 safety notes. Fit the plan into {payload.duration_weeks} weeks for a {payload.team_size}-person {payload.experience_level} team. Include Gemini API integration, API-key authentication, a webhook, deployment, testing, and documentation where relevant. Never invent personal data or recommend unsafe handling of sensitive data.

Project title: {payload.title}
Problem: {payload.problem_statement}
Domain: {payload.domain}
Preferred tools: {payload.technologies or 'No preference; choose a sensible free-tier stack.'}
Constraints: {payload.constraints or 'None specified.'}
"""
    endpoint = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
    async with httpx.AsyncClient(timeout=45) as client:
        response = await client.post(endpoint, headers={"x-goog-api-key": api_key}, json={
            "contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {"temperature": 0.35, "responseMimeType": "application/json"},
        })
        response.raise_for_status()
        data = response.json()
    text = data["candidates"][0]["content"]["parts"][0]["text"]
    text = text.replace("```json", "").replace("```", "").strip()
    return ProjectPlan.model_validate(json.loads(text))


def local_starter_plan(payload: ProjectPlanRequest) -> ProjectPlan:
    tools = [item.strip() for item in payload.technologies.split(",") if item.strip()]
    stack = tools or ["React", "FastAPI", "Gemini API", "Vercel"]
    weeks = payload.duration_weeks
    return ProjectPlan(
        title=payload.title,
        one_liner=f"A focused {payload.domain.lower()} solution for: {payload.problem_statement[:105].rstrip()}.",
        summary=f"{payload.title} addresses a real user need in {payload.domain.lower()} by turning the stated problem into a testable prototype. The first release should prioritise one reliable user journey, transparent AI assistance and an API surface that can be reviewed independently.",
        objectives=[
            "Define one primary user journey and a measurable success criterion.",
            "Build a functional prototype around the highest-value workflow.",
            "Add a documented API with authentication and predictable JSON responses.",
            "Validate quality, latency and safety before deployment.",
        ],
        recommended_stack=stack,
        evaluation_metrics=["Primary workflow completes end-to-end", "Useful response quality in a small test set", "Documented API returns valid JSON", "Deployed demo works on mobile and desktop"],
        phases=[
            PlanPhase(name="Discover", outcome="A narrow scope and acceptance checklist", duration=f"Weeks 1-{max(1, weeks // 4)}", tasks=["Interview or model the target user", "Define input, output and edge cases"]),
            PlanPhase(name="Build the core", outcome="A working happy-path prototype", duration=f"Weeks {max(2, weeks // 4)}-{max(2, weeks // 2)}", tasks=["Create the React flow", "Implement FastAPI service", "Connect Gemini through the server"]),
            PlanPhase(name="Harden", outcome="A review-ready and safer application", duration=f"Weeks {max(3, weeks // 2)}-{max(3, (weeks * 3) // 4)}", tasks=["Add API-key auth and webhook", "Test quality, errors and unsafe inputs"]),
            PlanPhase(name="Ship", outcome="A documented public deployment", duration=f"Weeks {max(4, (weeks * 3) // 4)}-{weeks}", tasks=["Deploy to Vercel", "Write API docs and capture review feedback"]),
        ],
        api_contract=[
            ApiEndpoint(method="GET", path="/api/health", purpose="Service and integration status"),
            ApiEndpoint(method="POST", path="/api/v1/plans", purpose="Generate an authenticated project blueprint"),
            ApiEndpoint(method="POST", path="/api/v1/webhooks/plan-updates", purpose="Receive review or deployment updates"),
        ],
        risks=[
            Risk(risk="AI output is too generic", mitigation="Use a structured prompt, fixed schema and a small evaluation set."),
            Risk(risk="Free-tier rate limits", mitigation="Show a clear error state and retain a deterministic local draft."),
            Risk(risk="Sensitive input reaches a model", mitigation="Minimise data collection and add input/safety guidance."),
        ],
        safety_notes=["API key stays server-side", "Validate request size and schema", "Label AI-generated content for review"],
        source="fallback",
    )
