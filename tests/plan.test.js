import test from "node:test";
import assert from "node:assert/strict";
import handler from "../api/plan.js";
import generateHandler from "../api/generate.js";
import statusHandler from "../api/status.js";
import iterateHandler from "../api/iterate.js";

function mockResponse() {
  return {
    statusCode: 200,
    headers: {},
    payload: null,
    setHeader(name, value) { this.headers[name] = value; },
    status(code) { this.statusCode = code; return this; },
    json(value) { this.payload = value; return this; }
  };
}

test("planning endpoint rejects methods other than POST", async () => {
  const req = { method: "GET", headers: { "x-forwarded-for": "test-get" } };
  const res = mockResponse();
  await handler(req, res);
  assert.equal(res.statusCode, 405);
  assert.equal(res.headers.Allow, "POST");
});

test("planning endpoint reports an unconfigured model connection", async () => {
  const previous = process.env.OPENAI_API_KEY;
  delete process.env.OPENAI_API_KEY;
  const req = { method: "POST", headers: { "x-forwarded-for": "test-no-key" }, body: { brief: "Build a clear company website." } };
  const res = mockResponse();
  await handler(req, res);
  if (previous !== undefined) process.env.OPENAI_API_KEY = previous;
  assert.equal(res.statusCode, 503);
  assert.match(res.payload.error, /OPENAI_API_KEY/);
});

test("planning endpoint validates short briefs before contacting the provider", async () => {
  const previous = process.env.OPENAI_API_KEY;
  process.env.OPENAI_API_KEY = "test-key-not-used";
  const req = { method: "POST", headers: { "x-forwarded-for": "test-short-brief" }, body: { brief: "Too short" } };
  const res = mockResponse();
  await handler(req, res);
  if (previous === undefined) delete process.env.OPENAI_API_KEY;
  else process.env.OPENAI_API_KEY = previous;
  assert.equal(res.statusCode, 400);
  assert.match(res.payload.error, /more detail/);
});

test("planning endpoint rejects oversized briefs", async () => {
  const previous = process.env.OPENAI_API_KEY;
  process.env.OPENAI_API_KEY = "test-key-not-used";
  const req = { method: "POST", headers: { "x-forwarded-for": "test-long-brief" }, body: { brief: "x".repeat(5001) } };
  const res = mockResponse();
  await handler(req, res);
  if (previous === undefined) delete process.env.OPENAI_API_KEY;
  else process.env.OPENAI_API_KEY = previous;
  assert.equal(res.statusCode, 400);
  assert.match(res.payload.error, /5000 characters/);
});

test("generation endpoint rejects methods other than POST", async () => {
  const req = { method: "GET", headers: { "x-forwarded-for": "generate-get" } };
  const res = mockResponse();
  await generateHandler(req, res);
  assert.equal(res.statusCode, 405);
  assert.equal(res.headers.Allow, "POST");
});

test("generation endpoint reports an unconfigured model connection", async () => {
  const previous = process.env.OPENAI_API_KEY;
  delete process.env.OPENAI_API_KEY;
  const req = { method: "POST", headers: { "x-forwarded-for": "generate-no-key" }, body: { brief: "Build a polished website for a design studio." } };
  const res = mockResponse();
  await generateHandler(req, res);
  if (previous !== undefined) process.env.OPENAI_API_KEY = previous;
  assert.equal(res.statusCode, 503);
  assert.match(res.payload.error, /OPENAI_API_KEY/);
});

test("generation endpoint validates brief length before contacting the provider", async () => {
  const previous = process.env.OPENAI_API_KEY;
  process.env.OPENAI_API_KEY = "test-key-not-used";
  const req = { method: "POST", headers: { "x-forwarded-for": "generate-short-brief" }, body: { brief: "Short" } };
  const res = mockResponse();
  await generateHandler(req, res);
  if (previous === undefined) delete process.env.OPENAI_API_KEY;
  else process.env.OPENAI_API_KEY = previous;
  assert.equal(res.statusCode, 400);
});

test("planning endpoint returns structured output from the model provider", async () => {
  const previousKey = process.env.OPENAI_API_KEY;
  const previousModel = process.env.OPENAI_MODEL;
  const previousFetch = globalThis.fetch;
  process.env.OPENAI_API_KEY = "test-key";
  process.env.OPENAI_MODEL = "test-model";
  const plan = {
    projectTitle: "Northstar Studio",
    oneLineSummary: "A clear website for an independent studio.",
    positioning: "A focused creative partner.",
    targetAudience: ["Growing teams"],
    primaryGoals: ["Explain the offer"],
    pages: [{ name: "Home", purpose: "Introduce the studio", keySections: ["Hero", "Work", "Contact"] }],
    visualDirection: "Editorial and restrained.",
    visualSystem: { palette: "Ink and ivory", typography: "Expressive sans", imagery: "Documentary", interaction: "Subtle transitions" },
    keyFeatures: ["Contact form"],
    contentGuidance: ["Lead with outcomes"],
    assumptions: ["The studio serves businesses"],
    openQuestions: ["What is the primary service?"]
  };
  globalThis.fetch = async () => ({
    ok: true,
    status: 200,
    json: async () => ({ output: [{ type: "message", content: [{ type: "output_text", text: JSON.stringify(plan) }] }] })
  });
  try {
    const req = { method: "POST", headers: { "x-forwarded-for": "plan-success" }, body: { brief: "Build a website for a small independent design studio." } };
    const res = mockResponse();
    await handler(req, res);
    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.payload.plan, plan);
    assert.equal(res.payload.model, "test-model");
  } finally {
    globalThis.fetch = previousFetch;
    if (previousKey === undefined) delete process.env.OPENAI_API_KEY;
    else process.env.OPENAI_API_KEY = previousKey;
    if (previousModel === undefined) delete process.env.OPENAI_MODEL;
    else process.env.OPENAI_MODEL = previousModel;
  }
});

test("generation endpoint returns separate website source files", async () => {
  const previousKey = process.env.OPENAI_API_KEY;
  const previousModel = process.env.OPENAI_MODEL;
  const previousFetch = globalThis.fetch;
  process.env.OPENAI_API_KEY = "test-key";
  process.env.OPENAI_MODEL = "test-model";
  const site = {
    title: "Northstar Studio",
    summary: "A considered studio website.",
    html: "<main><h1>Northstar Studio</h1></main>",
    css: "body { background: #111; color: white; }",
    javascript: "document.documentElement.dataset.ready = 'true';",
    designNotes: ["Responsive editorial layout"]
  };
  globalThis.fetch = async () => ({
    ok: true,
    status: 200,
    json: async () => ({ output: [{ type: "message", content: [{ type: "output_text", text: JSON.stringify(site) }] }] })
  });
  try {
    const req = { method: "POST", headers: { "x-forwarded-for": "generate-success" }, body: { brief: "Build a premium website for an independent design studio." } };
    const res = mockResponse();
    await generateHandler(req, res);
    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.payload.site, site);
    assert.equal(res.payload.model, "test-model");
  } finally {
    globalThis.fetch = previousFetch;
    if (previousKey === undefined) delete process.env.OPENAI_API_KEY;
    else process.env.OPENAI_API_KEY = previousKey;
    if (previousModel === undefined) delete process.env.OPENAI_MODEL;
    else process.env.OPENAI_MODEL = previousModel;
  }
});

test("status endpoint exposes readiness without exposing secrets", async () => {
  const previousKey = process.env.OPENAI_API_KEY;
  const previousModel = process.env.OPENAI_MODEL;
  process.env.OPENAI_API_KEY = "never-return-this-secret";
  process.env.OPENAI_MODEL = "test-model";
  try {
    const req = { method: "GET", headers: {} };
    const res = mockResponse();
    await statusHandler(req, res);
    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.payload, { aiConfigured: true, model: "test-model" });
    assert.equal(JSON.stringify(res.payload).includes("never-return-this-secret"), false);
  } finally {
    if (previousKey === undefined) delete process.env.OPENAI_API_KEY;
    else process.env.OPENAI_API_KEY = previousKey;
    if (previousModel === undefined) delete process.env.OPENAI_MODEL;
    else process.env.OPENAI_MODEL = previousModel;
  }
});

test("iteration endpoint validates the requested change before contacting the provider", async () => {
  const previous = process.env.OPENAI_API_KEY;
  process.env.OPENAI_API_KEY = "test-key-not-used";
  const req = {
    method: "POST",
    headers: { "x-forwarded-for": "iterate-invalid" },
    body: {
      brief: "Build a premium website for a design studio.",
      changeRequest: " ",
      site: { html: "<main></main>", css: "", javascript: "" }
    }
  };
  const res = mockResponse();
  await iterateHandler(req, res);
  if (previous === undefined) delete process.env.OPENAI_API_KEY;
  else process.env.OPENAI_API_KEY = previous;
  assert.equal(res.statusCode, 400);
  assert.match(res.payload.error, /Describe the change/);
});

test("iteration endpoint returns the revised website source", async () => {
  const previousKey = process.env.OPENAI_API_KEY;
  const previousModel = process.env.OPENAI_MODEL;
  const previousFetch = globalThis.fetch;
  process.env.OPENAI_API_KEY = "test-key";
  process.env.OPENAI_MODEL = "test-model";
  const site = {
    title: "Northstar Studio",
    summary: "Updated studio site.",
    html: "<main><h1>Northstar Studio</h1><section><h2>Our approach</h2></section></main>",
    css: "body { background: #111; color: white; }",
    javascript: "",
    designNotes: ["Added an approach section"]
  };
  globalThis.fetch = async () => ({
    ok: true,
    status: 200,
    json: async () => ({ output: [{ type: "message", content: [{ type: "output_text", text: JSON.stringify(site) }] }] })
  });
  try {
    const req = {
      method: "POST",
      headers: { "x-forwarded-for": "iterate-success" },
      body: {
        brief: "Build a premium website for a design studio.",
        changeRequest: "Add a section explaining our approach.",
        site: { title: "Northstar Studio", html: "<main></main>", css: "", javascript: "" }
      }
    };
    const res = mockResponse();
    await iterateHandler(req, res);
    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.payload.site, site);
    assert.equal(res.payload.model, "test-model");
  } finally {
    globalThis.fetch = previousFetch;
    if (previousKey === undefined) delete process.env.OPENAI_API_KEY;
    else process.env.OPENAI_API_KEY = previousKey;
    if (previousModel === undefined) delete process.env.OPENAI_MODEL;
    else process.env.OPENAI_MODEL = previousModel;
  }
});
