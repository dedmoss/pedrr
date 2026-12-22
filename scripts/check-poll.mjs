import assert from "node:assert/strict";
import { randomUUID as makeUUID } from "node:crypto";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createPollHandler } from "../api/semifinals-poll.js";

const COOKIE = "pedrr_semifinals_2026";

async function invoke(handler, voter, method = "GET", picks) {
  const req = {
    method, body: picks,
    headers: {
      host: "pedrr-preview-check.invalid", cookie: COOKIE + "=" + voter,
      ...(method === "POST" ? {
        origin: "https://pedrr-preview-check.invalid", "content-type": "application/json"
      } : {})
    }
  };
  const res = {
    statusCode: 200, headers: {},
    setHeader(key, value) { this.headers[key.toLowerCase()] = value; },
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; }
  };
  await handler(req, res);
  assert.equal(res.statusCode, 200, "Poll returned HTTP " + res.statusCode + ".");
  assert.equal(res.headers["Cache-Control".toLowerCase()], "private, no-store");
  return res.body;
}

export async function checkPoll({ storage, randomUUID = makeUUID,
  environment = globalThis.process?.env?.VERCEL_ENV, log = console.log } = {}) {
  // Production builds never create or remove ballots, including test ballots.
  if (environment !== "preview") return { skipped: true };

  let step = "connect private storage";
  try {
    const store = storage || await import("@vercel/blob");
    const voter = randomUUID();
    const pathname = "polls/semifinals-2026/preview/" + voter + ".json";
    const read = () => store.get(pathname, { access: "private", useCache: false });
    const handler = createPollHandler({ storage: store, environment: "preview" });
    let attemptedWrite = false;
    let passed = false;
    try {
      step = "verify unused test path";
      assert.equal(await read(), null, "Refusing to overwrite an existing ballot.");
      step = "verify results are hidden before voting";
      assert.deepEqual(await invoke(handler, voter), { voted: false, picks: null, results: null });

      step = "save a private preview ballot";
      const picks = { moss: "doug", bulge: "randy" };
      attemptedWrite = true;
      const first = await invoke(handler, voter, "POST", picks);
      assert.equal(first.voted, true);
      assert.deepEqual(first.picks, picks);
      assert.ok(first.results.total >= 1 && first.results.moss.doug >= 1 && first.results.bulge.randy >= 1);

      step = "verify durable private storage";
      const saved = await read();
      assert.equal(saved?.statusCode, 200);
      const persisted = await new Response(saved.stream).json();
      assert.equal(persisted.moss, picks.moss);
      assert.equal(persisted.bulge, picks.bulge);
      assert.equal(Object.keys(persisted).length, 2);

      step = "verify duplicate vote is immutable";
      const duplicate = await invoke(handler, voter, "POST", { moss: "david", bulge: "matt" });
      assert.equal(duplicate.voted, true);
      assert.deepEqual(duplicate.picks, picks);
      const returning = await invoke(handler, voter);
      assert.equal(returning.voted, true);
      assert.deepEqual(returning.picks, picks);
      assert.ok(returning.results.total >= 1);

      step = "verify a new viewer cannot read shared results";
      const stranger = randomUUID();
      assert.deepEqual(await invoke(handler, stranger), { voted: false, picks: null, results: null });
      passed = true;
    } finally {
      if (attemptedWrite) {
        try { await store.del(pathname); }
        catch (error) {
          step = "remove only the integration test ballot";
          throw error;
        }
      }
    }
    if (passed) log(JSON.stringify({
      event: "PEDRR_POLL_INTEGRATION", status: "passed", namespace: "preview",
      checks: ["private-storage", "durable-vote", "immutable-repeat", "returning-voter", "results-gate"],
      cleanup: "completed"
    }));
    return { passed };
  } catch (error) {
    // Never print SDK responses, credentials or the private ballot pathname.
    throw new Error("Preview poll integration failed during: " + step + ".", { cause: error });
  }
}

if (globalThis.process?.argv?.[1] && resolve(globalThis.process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { await checkPoll(); }
  catch (error) {
    console.error(JSON.stringify({ event: "PEDRR_POLL_INTEGRATION_FAILED", error: error.message }));
    globalThis.process.exitCode = 1;
  }
}
