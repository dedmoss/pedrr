import { randomUUID as makeUUID } from "node:crypto";

// Independent from the semifinals poll: distinct cookie and storage prefix.
const COOKIE = "pedrr_busch_bowl_2026";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const LIMIT = 1024;
const valid = value => value !== null && typeof value === "object" &&
  !Array.isArray(value) && Object.keys(value).length === 1 &&
  Object.hasOwn(value, "champion") && ["david", "randy"].includes(value.champion);
const header = (req, name) => typeof req.headers?.[name] === "string" ? req.headers[name] : "";
function voterCookie(req) {
  const value = header(req, "cookie").split(";").map(s => s.trim())
    .find(s => s.startsWith(COOKIE + "="))?.slice(COOKIE.length + 1);
  return value && UUID.test(value) ? value.toLowerCase() : null;
}
function sameOrigin(req) {
  try {
    const origin = new URL(header(req, "origin"));
    return origin.host === header(req, "host") && (origin.protocol === "https:" ||
      (origin.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(origin.hostname)));
  } catch { return false; }
}
function readPicks(body) {
  const raw = typeof body === "string" ? body : Buffer.isBuffer(body) ? body.toString("utf8") : JSON.stringify(body);
  if (typeof raw !== "string" || Buffer.byteLength(raw) > LIMIT) return null;
  const parsed = JSON.parse(raw);
  return valid(parsed) ? {champion: parsed.champion} : null;
}

export function createBowlPollHandler({storage, randomUUID=makeUUID,
  environment=globalThis.process?.env?.VERCEL_ENV}={}) {
  const prefix = "polls/busch-bowl-2026/" + (environment === "production" ? "production/" : "preview/");
  let storagePromise;
  const connect = () => storage ? Promise.resolve(storage) : (storagePromise ||= import("@vercel/blob"));
  async function readBallot(store, pathname) {
    const blob = await store.get(pathname, {access:"private",useCache:false});
    if (!blob) return null;
    if (blob.statusCode !== 200 || !blob.stream || blob.blob?.size > LIMIT) throw new Error("Invalid ballot");
    const picks = await new Response(blob.stream).json();
    if (!valid(picks)) throw new Error("Invalid stored ballot");
    return {champion:picks.champion};
  }
  async function tally(store, ownPath, ownPicks) {
    const ballots = new Map([[ownPath,ownPicks]]);
    const paths = new Set(); let cursor;
    do {
      const page = await store.list({prefix,limit:100,cursor});
      if (!Array.isArray(page.blobs)) throw new Error("Invalid ballot listing");
      for (const {pathname} of page.blobs) {
        if (typeof pathname !== "string" || !pathname.startsWith(prefix) || pathname === ownPath) continue;
        const filename = pathname.slice(prefix.length);
        if (filename.endsWith(".json") && UUID.test(filename.slice(0,-5))) paths.add(pathname);
      }
      if (!page.hasMore) break;
      if (!page.cursor || cursor === page.cursor) throw new Error("Invalid pagination cursor");
      cursor = page.cursor;
    } while (true);
    const arr = [...paths];
    for (let i=0;i<arr.length;i+=10) {
      await Promise.all(arr.slice(i,i+10).map(async path => {
        const pick = await readBallot(store,path); if (pick) ballots.set(path,pick);
      }));
    }
    const results = {david:0,randy:0,total:0};
    for (const pick of ballots.values()) { results[pick.champion]++; results.total++; }
    return results;
  }
  return async function handler(req,res) {
    res.setHeader("Cache-Control","private, no-store");
    res.setHeader("Vary","Cookie");
    res.setHeader("X-Content-Type-Options","nosniff");
    if (!["GET","POST"].includes(req.method)) {
      res.setHeader("Allow","GET, POST"); return res.status(405).json({error:"Method not allowed."});
    }
    if ((header(req,"origin") && !sameOrigin(req)) ||
      (req.method === "POST" && !sameOrigin(req))) {
      return res.status(403).json({error:"Use the poll on this website."});
    }
    let incoming;
    if (req.method === "POST") {
      if (!/^application\/json(?:\s*;|$)/i.test(header(req,"content-type"))) return res.status(415).json({error:"Send JSON."});
      if (Number(header(req,"content-length")) > LIMIT) return res.status(413).json({error:"Request too large."});
      try { incoming = readPicks(req.body); } catch { incoming = null; }
      if (!incoming) return res.status(400).json({error:"Pick David or Randy."});
    }
    let voter = voterCookie(req), newVoter = !voter;
    if (newVoter) {
      voter = randomUUID().toLowerCase();
      res.setHeader("Set-Cookie",COOKIE+"="+voter+"; Path=/api; HttpOnly; Secure; SameSite=Lax; Max-Age=15552000");
    }
    const path = prefix + voter + ".json";
    if (req.method === "GET" && newVoter) return res.status(200).json({voted:false,picks:null,results:null});
    try {
      const store = await connect();
      let picks = await readBallot(store,path);
      if (!picks && req.method === "POST") {
        try {
          await store.put(path,JSON.stringify(incoming),{access:"private",addRandomSuffix:false,allowOverwrite:false,contentType:"application/json"});
          picks = incoming;
        } catch (e) { picks = await readBallot(store,path); if (!picks) throw e; }
      }
      if (!picks) return res.status(200).json({voted:false,picks:null,results:null});
      return res.status(200).json({voted:true,picks,results:await tally(store,path,picks)});
    } catch { return res.status(503).json({error:"The poll is temporarily unavailable. Please try again."}); }
  };
}
export default createBowlPollHandler();
