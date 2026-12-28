# NYX Studio

An independent website creation studio powered by the NYX intelligence system.

## Stack

- React + TypeScript + Vite
- Vercel serverless functions for server-side AI requests
- OpenAI Responses API with Structured Outputs for the first NYX planning capability

## Local setup

1. Install Node.js 20 or newer.
2. Install dependencies with `npm install`.
3. Copy `.env.example` to `.env` and add your API key.
4. Run the Vercel development server with `npx vercel dev`.

The Vercel development server is required for local `/api/*` functions. `npm run dev` starts the Vite front end only.

## Deploy

Import this repository into Vercel and keep the project root at the repository root. Vercel detects the Vite front end and the `api/` serverless functions.

Add these environment variables in the Vercel project settings:

- `OPENAI_API_KEY` — required; stored only on the server.
- `OPENAI_MODEL` — optional; defaults to `gpt-6.3-astra`. Set this to a model enabled for your API project.

Redeploy after changing environment variables.

## First NYX capability: project planning

`POST /api/plan` accepts:

```json
{ "brief": "A clear description of the website I want to build." }
```

It returns a structured plan containing positioning, audience, goals, page map, visual direction, design system, features, content guidance, assumptions and open questions.

The route validates input, limits brief size, applies a lightweight per-instance request limit, uses a server-side API key, disables response storage, and returns safe client-facing errors. The in-memory rate limit is a basic guard, not a substitute for a distributed rate limiter before public launch.

## Current product boundaries

- Project drafts are still stored in the current browser's local storage.
- AI planning works only after the server environment is configured.
- Website code generation, sandbox execution, database-backed accounts, durable project storage, visual editing and publishing are not implemented yet.
- Never expose provider keys in client-side code or commit real secrets to this repository.
