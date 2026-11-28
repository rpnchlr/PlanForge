# CIA-P Project Report Draft

**Name:** ____________________  
**USN:** ____________________  
**Topic:** Engineering Project Idea and Implementation Planner (PlanForge)

## 1. Abstract

PlanForge is a web application that converts an engineering project idea into a structured implementation blueprint. It uses a React interface to collect the problem, domain, timeline, team context and constraints. A Python FastAPI backend sends the structured request directly to the Gemini API and returns objectives, technology recommendations, delivery phases, API contracts, risks, safety notes and evaluation metrics. The application also provides a deterministic local starter plan when the free-tier model is unavailable, allowing the core workflow to remain demonstrable.

## 2. Methodology

The system follows a client-server architecture. The React frontend validates the project brief and sends JSON to the FastAPI backend. The backend validates request fields with Pydantic, constructs a controlled planning prompt, calls Gemini through a server-side REST request, parses the JSON response and displays the resulting blueprint. The plan is divided into discovery, core development, hardening and deployment phases. The frontend supports copying or downloading the plan as JSON. Vercel is used as the deployment target, with the React build served alongside a Python serverless API.

## 3. API Discussion

The application exposes `GET /api/health` for service status, `POST /api/v1/plans` for authenticated plan generation and `POST /api/v1/webhooks/plan-updates` for receiving review or deployment updates. External plan requests require an `X-API-Key` header. Webhook requests require an `X-Webhook-Secret` header and use JSON request and response bodies. The API returns standard HTTP status codes including 200 for successful requests, 202 for accepted webhook events, 401 for failed authentication, 422 for invalid input and 503 for missing server configuration. OpenAPI documentation is available through FastAPI.

## 4. Safety Utilised

The Gemini key is stored only in a server-side `.env` variable and is never exposed to the React client. API keys and webhook secrets are checked before external operations. Input length and types are validated before processing. The prompt instructs the model not to invent personal data or recommend unsafe handling of sensitive data. AI output is labelled as generated content and should be reviewed by the student before implementation. CORS, explicit JSON schemas and controlled error responses reduce accidental exposure and unreliable integrations.

## 5. Conclusion and Future Scope

PlanForge demonstrates how Generative AI can support the early engineering lifecycle without replacing engineering judgement. It creates a practical starting point for scope definition, implementation planning, API design and risk review. Future work may add saved project versions using PostgreSQL, faculty review comments, plan comparison, export to a formatted report, user authentication and evaluation dashboards that compare generated plans against project outcomes.

*Format reminder: transfer this content to the prescribed template, use Cambria throughout, 11 pt normal text, 12 pt headings, single spacing, and keep it within one sheet using both sides. Replace the name and USN placeholders before printing.*
