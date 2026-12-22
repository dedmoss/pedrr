import { randomUUID as makeUUID } from "node:crypto";

const COOKIE = "pedrr_semifinals_2026";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const MAX_BODY_BYTES = 1024;

function validPicks(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value) &&
    Object.keys(value).length === 2 &&
    Object.hasOwn(value, "moss") && Object.hasOwn(value, "bulge") &&
    ["doug", "david"].includes(value.moss) &&
    ["randy", "matt"].includes(value.bulge);
}

function readPicks(body) {
  const raw = typeof body === "string" ? body :
    Buffer.isBuffer(body) ? body.toString("utf8") : JSON.stringify(body);
  if (typeof raw !== "string" || Buffer.byteLength(raw) > MAX_BODY_BYTES) return null;
  const picks = JSON.parse(raw);
  return validPicks(picks) ? { moss: picks.moss, bulge: picks.bulge } : null;
}

function header(req, name) {
  return typeof req.headers?.[name] === "string" ? req.headers[name] : "";
}

function voterCookie(req) {
  const entry = header(req, "cookie").split(";")
    .map((part) => part.trim()).find((part) => part.startsWith(COOKIE + "="));
  const value = entry?.slice(COOKIE.length + 1);
  return value && UUID.test(value) ? value.toLowerCase() : null;
}

function sameOrigin(req) {
  try {
    const origin = new URL(header(req, "origin"));
    return origin.host === header(req, "host") &&
      (origin.protocol === "https:" ||
        (origin.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(origin.hostname)));
  } catch {
    return false;
  }
}

// The store is private. SDK authentication uses the project's connected Blob
// store and its rotating Vercel OIDC token; no credentials reach the browser.
export function createPollHandler({ storage, randomUUID = makeUUID,
  environment = globalThis.process?.env?.VERCEL_ENV } = {}) {
  const prefix = "polls/semifinals-2026/" +
    (environment === "production" ? "production/" : "preview/");
  let storagePromise;
  const connect = () => storage ? Promise.resolve(storage) :
    (storagePromise ||= import("@vercel/blob"));

  async function readBallot(store, pathname) {
    const blob = await store.get(pathname, { access: "private", useCache: false });
    if (!blob) return null;
    if (blob.statusCode !== 200 || !blob.stream || blob.blob?.size > MAX_BODY_BYTES) {
      throw new Error("Invalid ballot response");
    }
    const picks = await new Response(blob.stream).json();
    if (!validPicks(picks)) throw new Error("Invalid stored ballot");
    return { moss: picks.moss, bulge: picks.bulge };
  }

  async function tally(store, ownPath, ownPicks) {
    // Include the ballot we just read or saved even if a listing briefly lags.
    const ballots = new Map([[ownPath, ownPicks]]);
    const paths = new Set();
    let cursor;
    do {
      const page = await store.list({ prefix, limit: 100, cursor });
      if (!Array.isArray(page.blobs)) throw new Error("Invalid ballot listing");
      for (const blob of page.blobs) {
        const pathname = blob.pathname;
        if (typeof pathname !== "string" || !pathname.startsWith(prefix)) continue;
        const filename = pathname.slice(prefix.length);
        if (filename.endsWith(".json") && UUID.test(filename.slice(0, -5)) && pathname !== ownPath) {
          paths.add(pathname);
        }
      }
      if (!page.hasMore) break;
      if (!page.cursor || page.cursor === cursor) throw new Error("Invalid listing cursor");
      cursor = page.cursor;
    } while (true);

    const allPaths = [...paths];
    for (let offset = 0; offset < allPaths.length; offset += 10) {
      await Promise.all(allPaths.slice(offset, offset + 10).map(async (pathname) => {
        const picks = await readBallot(store, pathname);
        if (picks) ballots.set(pathname, picks);
      }));
    }
    const results = { moss: { doug: 0, david: 0 }, bulge: { randy: 0, matt: 0 }, total: 0 };
    for (const picks of ballots.values()) {
      results.moss[picks.moss] += 1;
      results.bulge[picks.bulge] += 1;
      results.total += 1;
    }
    return results;
  }

  return async function handler(req, res) {
    res.setHeader("Cache-Control", "private, no-store");
    res.setHeader("Vary", "Cookie");
    res.setHeader("X-Content-Type-Options", "nosniff");
    if (!["GET", "POST"].includes(req.method)) {
      res.setHeader("Allow", "GET, POST");
      return res.status(405).json({ error: "Method not allowed." });
    }
    if ((header(req, "origin") && !sameOrigin(req)) ||
      (req.method === "POST" && !sameOrigin(req))) {
      return res.status(403).json({ error: "Use the poll on this website." });
    }

    let incomingPicks;
    if (req.method === "POST") {
      if (!/^application\/json(?:\s*;|$)/i.test(header(req, "content-type"))) {
        return res.status(415).json({ error: "Send your picks as JSON." });
      }
      if (Number(header(req, "content-length")) > MAX_BODY_BYTES) {
        return res.status(413).json({ error: "Request too large." });
      }
      try { incomingPicks = readPicks(req.body); } catch { incomingPicks = null; }
      if (!incomingPicks) return res.status(400).json({ error: "Pick one winner for each matchup." });
    }

    let voter = voterCookie(req);
    const newVoter = !voter;
    if (newVoter) {
      voter = randomUUID().toLowerCase();
      res.setHeader("Set-Cookie", COOKIE + "=" + voter +
        "; Path=/api; HttpOnly; Secure; SameSite=Lax; Max-Age=15552000");
    }
    const pathname = prefix + voter + ".json";
    if (req.method === "GET" && newVoter) {
      return res.status(200).json({ voted: false, picks: null, results: null });
    }

    try {
      const store = await connect();
      let picks = await readBallot(store, pathname);
      if (!picks && req.method === "POST") {
        try {
          // A fixed pathname plus overwrite protection makes simultaneous
          // duplicate submissions count once, even across function instances.
          await store.put(pathname, JSON.stringify(incomingPicks), {
            access: "private", addRandomSuffix: false, allowOverwrite: false,
            contentType: "application/json"
          });
          picks = incomingPicks;
        } catch (error) {
          picks = await readBallot(store, pathname);
          if (!picks) throw error;
        }
      }
      if (!picks) return res.status(200).json({ voted: false, picks: null, results: null });
      const results = await tally(store, pathname, picks);
      return res.status(200).json({ voted: true, picks, results });
    } catch {
      return res.status(503).json({ error: "The poll is temporarily unavailable. Please try again." });
    }
  };
}

export default createPollHandler();
