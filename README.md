# NYX Studio

An independent website creation studio powered by the NYX intelligence system.

## Stack

- React + TypeScript + Vite
- Vercel serverless functions for server-side AI requests
- Groq Responses API with Structured Outputs for NYX planning, website generation and iteration

## Local setup

1. Install Node.js 22 or newer.
2. Install dependencies with `npm install`.
3. Copy `.env.example` to `.env` and add your API key.
4. Run the Vercel development server with `npx vercel dev`.

The Vercel development server is required for local `/api/*` functions. `npm run dev` starts the Vite front end only.

## Deploy

Import this repository into Vercel and keep the project root at the repository root. Vercel detects the Vite front end and the `api/` serverless functions.

Add these environment variables in the Vercel project settings:

- `GROQ_API_KEY` — required; stored only on the server. Create it in the Groq Console.
- `GROQ_MODEL` — optional; defaults to `openai/gpt-oss-120b`. Set this to a model supported by Groq's Responses API.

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


## Website generation

`POST /api/generate` accepts a brief and an optional structured plan:

```json
{
  "brief": "A premium website for an independent design studio.",
  "plan": {}
}
```

It returns three separate source files: `html` (body markup), `css`, and `javascript`, plus design notes. The workspace can preview the generated page in an isolated iframe, edit the source files, and export `index.html`, `styles.css`, and `script.js`.

The preview iframe runs without same-origin access and has a restrictive Content Security Policy. It blocks network connections, forms, nested frames and external scripts. This is a constrained browser preview, not a cloud build sandbox or production security certification.

The generation endpoint has a lightweight per-instance request limit. Before public launch, replace it with a distributed rate limiter, add authenticated ownership and quotas, and move project files from local storage to durable object/database storage.


## Service readiness

`GET /api/status` reports whether the server has an AI API key configured and which model name is selected. It never returns the key itself. The Settings screen uses this endpoint to show the connection state.


## Natural-language iteration

`POST /api/iterate` accepts the project brief, a change request, and the current website files. NYX Build returns complete revised HTML, CSS and JavaScript source files. The workspace stores the new files with the local project draft and refreshes the isolated preview.

The edit endpoint limits the change request to 1,500 characters and the current source payload to 130 KB. It is intended for focused iterations, not arbitrary repository-wide code execution.
