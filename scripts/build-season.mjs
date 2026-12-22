import { writeFile, readFile, rename, rm } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";

const YEAR = 2026;
const MAX_SNAPSHOT_AGE = 7 * 24 * 60 * 60 * 1000;
const OUTPUT = fileURLToPath(new URL("../season-snapshot.json", import.meta.url));
const VIEWS = ["mTeam", "mStandings", "mSettings", "mMatchup", "mMatchupScore"];
export const ESPN_URL = "https://lm-api-reads.fantasy.espn.com/apis/v3/games/ffl/seasons/" +
  YEAR + "/segments/0/leagues/530294?" + VIEWS.map((view) => "view=" + view).join("&");

let analyzerPromise;
async function browserAnalyzer() {
  if (!analyzerPromise) {
    analyzerPromise = (async () => {
      const previous = globalThis.window;
      globalThis.window = {};
      try {
        await import("../season-preview.js");
        const analyze = globalThis.window.PedrrSeason?.analyze;
        if (typeof analyze !== "function") throw new Error("Season analyzer is missing.");
        return analyze;
      } finally {
        if (previous === undefined) delete globalThis.window;
        else globalThis.window = previous;
      }
    })();
  }
  return analyzerPromise;
}

function verifiedAnalysis(data) {
  if (!data || data.year !== YEAR || data.status?.completedRegularSeason !== true) return false;
  function section(matchup, names) {
    return matchup && Array.isArray(matchup.names) && matchup.names.length === 2 &&
      matchup.names.every((name) => typeof name === "string") &&
      (!names || JSON.stringify(matchup.names) === JSON.stringify(names)) &&
      typeof matchup.copy === "string" && matchup.copy.length > 0 &&
      Array.isArray(matchup.rows) && matchup.rows.length > 0 && matchup.rows.every((row) =>
        Array.isArray(row) && row.length === 3 && row.every((value) =>
          typeof value === "string" || (typeof value === "number" && Number.isFinite(value))));
  }
  return section(data.moss, ["CMSH", "David"]) && section(data.bulge, ["Randy", "Matt"]) &&
    [["timmy", "Timmy"], ["vos", "Vos"]].every(([key, name]) => {
      const parting = data.parting?.[key];
      return section(parting) && parting.names[0] === name && parting.source?.liveResultAvailable === true;
    });
}

function sanitizedSnapshot(analyzed, fetchedAt) {
  // analyze() explicitly constructs these public summaries. The raw ESPN
  // members, teams and schedule are never persisted or sent to build logs.
  return {
    year: analyzed.year, bowl: analyzed.bowl,
    moss: analyzed.moss, bulge: analyzed.bulge,
    ...(analyzed.parting === undefined ? {} : { parting: analyzed.parting }),
    status: { completedRegularSeason: true }, fetchedAt,
    source: {
      provider: "ESPN", url: ESPN_URL, season: YEAR,
      scope: "Completed regular-season games",
      regularSeasonPeriods: analyzed.source?.regularSeasonPeriods
    }
  };
}

async function atomicWrite(pathname, contents) {
  const temporary = pathname + ".tmp";
  try {
    await writeFile(temporary, contents, "utf8");
    await rename(temporary, pathname);
  } finally {
    await rm(temporary, { force: true });
  }
}

export async function buildSeason({ fetcher = globalThis.fetch, analyze,
  output = OUTPUT, write = atomicWrite, read = readFile,
  now = () => new Date(), wait = (ms) => new Promise((done) => setTimeout(done, ms)),
  timeoutMs = 12000, attempts = 3, log = console.log } = {}) {
  const analyzeSeason = analyze || await browserAnalyzer();
  let snapshot, lastError;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetcher(ESPN_URL, {
        signal: controller.signal,
        headers: { Accept: "application/json", "User-Agent": "Pedrr.com" }
      });
      if (!response.ok) throw new Error("ESPN returned HTTP " + response.status + ".");
      const analyzed = analyzeSeason(await response.json());
      if (!verifiedAnalysis(analyzed)) throw new Error("The completed 2026 regular season and Timmy/Vos quarterfinal eliminations could not be verified.");
      snapshot = sanitizedSnapshot(analyzed, now().toISOString());
      break;
    } catch (error) {
      lastError = error;
    } finally {
      clearTimeout(timeout);
    }
    if (attempt + 1 < attempts) await wait(500 * (attempt + 1));
  }

  let fallback = false;
  if (!snapshot) {
    try {
      const previous = JSON.parse(await read(output, "utf8"));
      const age = now().getTime() - Date.parse(previous.fetchedAt);
      if (!verifiedAnalysis(previous) || previous.source?.provider !== "ESPN" ||
          previous.source?.season !== YEAR || !Number.isFinite(age) || age < -300000 || age > MAX_SNAPSHOT_AGE) {
        throw new Error("The existing season snapshot is invalid or expired.");
      }
      snapshot = sanitizedSnapshot(previous, previous.fetchedAt);
      snapshot.source.snapshotFallback = true;
      fallback = true;
    } catch {
      throw new Error("Cannot build verified 2026 numbers after " + attempts +
        " attempts; no valid snapshot from the last seven days is available. " +
        (lastError?.name === "AbortError" ? "ESPN timed out." : String(lastError?.message || "ESPN is unavailable.")));
    }
  }

  await write(output, JSON.stringify(snapshot, null, 2) + "\n");
  const summary = (section) => ({
    names: section.names, rows: section.rows,
    ...(section.record === undefined ? {} : { record: section.record })
  });
  log(JSON.stringify({
    event: "PEDRR_SEASON_SNAPSHOT", status: "verified", mode: fallback ? "recent-snapshot" : "live",
    fetchedAt: snapshot.fetchedAt, source: snapshot.source,
    matchups: { moss: summary(snapshot.moss), bulge: summary(snapshot.bulge) },
    parting: { timmy: summary(snapshot.parting.timmy), vos: summary(snapshot.parting.vos) }
  }));
  for (const [key, section] of [["moss", snapshot.moss], ["bulge", snapshot.bulge],
    ["timmy", snapshot.parting.timmy], ["vos", snapshot.parting.vos]]) {
    log(JSON.stringify({ event: "PEDRR_SEASON_SCENE", key, section }));
  }
  return snapshot;
}

if (globalThis.process?.argv?.[1] && resolve(globalThis.process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { await buildSeason(); }
  catch (error) {
    console.error(JSON.stringify({ event: "PEDRR_SEASON_SNAPSHOT_FAILED", error: error.message }));
    globalThis.process.exitCode = 1;
  }
}
