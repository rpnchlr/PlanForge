# PlanForge

PlanForge is an AI-assisted **Engineering Project Idea and Implementation Planner** for the GenAI Applications CIA-P. It turns a project idea into a review-ready blueprint containing objectives, delivery phases, API endpoints, risks, safety notes and evaluation metrics.

## Stack

- React + Vite frontend
- Python FastAPI backend
- Direct Gemini REST API integration through the backend
- Vercel deployment configuration
- No database required for the current planner workflow

## Local setup

```bash
npm install
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
```

Fill these fields in `.env`:

```env
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-3.8-flash
API_KEY=create-a-long-random-key-for-external-api-users
WEBHOOK_SECRET=create-a-separate-long-random-webhook-secret
```

`GEMINI_API_KEY` is the key generated in Google AI Studio. `API_KEY` authenticates external applications through `X-API-Key`. `WEBHOOK_SECRET` authenticates webhook senders through `X-Webhook-Secret`. Do not put the Gemini key in React or commit `.env`.

Run the backend and frontend in separate terminals:

```bash
uvicorn backend.main:app --reload --port 8000
npm run dev
```

Open `http://localhost:5173`. If `GEMINI_API_KEY` is blank, the app returns a deterministic local starter plan so the interface can still be demonstrated. When the key is present, the backend calls Gemini directly.

## API

Interactive documentation is available at `/api/docs` when the backend is running.

### Authenticated plan generation

```bash
curl -X POST http://localhost:8000/api/v1/plans \
  -H 'Content-Type: application/json' \
  -H 'X-API-Key: your-api-key' \
  -d '{"title":"Smart Campus Energy Optimiser","problem_statement":"Campus buildings waste energy because schedules ignore occupancy.","domain":"Sustainability","duration_weeks":8,"experience_level":"Intermediate","team_size":1}'
```

### Webhook

```bash
curl -X POST http://localhost:8000/api/v1/webhooks/plan-updates \
  -H 'Content-Type: application/json' \
  -H 'X-Webhook-Secret: your-webhook-secret' \
  -d '{"event":"review.updated","plan_id":"campus-energy-v1","status":"approved","message":"Faculty review completed"}'
```

The webhook responds with HTTP `202 Accepted`. Invalid authentication returns `401`; malformed JSON/schema returns `422`; missing server configuration returns `503`.

## Vercel deployment

Import the repository into Vercel. The included `vercel.json` builds the React app and routes `/api/*` to the FastAPI function. Add `GEMINI_API_KEY`, `API_KEY`, `WEBHOOK_SECRET`, `GEMINI_MODEL`, `CORS_ORIGINS` and `ENVIRONMENT` in Vercel Project Settings → Environment Variables. Set `CORS_ORIGINS` to the final Vercel URL.
