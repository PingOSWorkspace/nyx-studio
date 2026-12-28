import test from "node:test";
import assert from "node:assert/strict";
import handler from "../api/plan.js";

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
