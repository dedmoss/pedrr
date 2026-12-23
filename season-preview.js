(function () {
  "use strict";

  const YEAR = 2026;
  const HISTORICAL_LOSS_SCORES = [128.6,113.16,112.94,110.18,109.9,109.86,105.9,105.86,103.94,103.92,103.88,103.46,102.66,102.66,102.46,102.08,100.38,99.86,99.52,99.14,97.76,97.72,97.16,96.66,96.48,95.5,95.14,93.88,93.48,93.26,93.16,93.16,92.9,92.76,90.18,89.92,89.08,87.52,87.16,87.04,86.66,86.44,86.2,86.18,85.52,82.02,81.46,80.7,79.92,79.18,79.08,78.86,76.94,75.58,75.3,75.12,73.94,72.72,71.72,67.98,66.8,66.16,63.32,61.9,61.44,59.42,58.56,57.34,49.44,44.7];
  const PARTING_HISTORY = {
    timmy: { name: "Timmy", regularWins: 33, regularLosses: 23, regularTies: 0, playoffWins: 1, playoffLosses: 2, titles: 0 },
    vos: { name: "Vos", regularWins: 108, regularLosses: 102, regularTies: 2, playoffWins: 10, playoffLosses: 6, titles: 1 }
  };

  function parting(key) {
    if (key !== "timmy" && key !== "vos") throw new Error("Unknown eliminated team.");
    const history = PARTING_HISTORY[key];
    const timmy = key === "timmy";
    return {
      names: [history.name, "Archive"],
      copy: timmy
        ? "Sam aka Timmy aka Walmart.\n\nHis quarterfinal run is over.\n\nThrough 2025, his first four seasons produced a 33–23 regular-season record and a 2024 Busch Bowl appearance. A promising résumé. Unfortunately, the bracket does not accept résumés.\n\nThe live quarterfinal score and its record ranking are currently unavailable."
        : "And Vos.\n\nHe looked like a contender all season. Then the quarterfinals arrived.\n\nThrough 2025, he had ten playoff wins and one pink tank. Experience is useful. Unfortunately, the bracket does not award points for being a credible threat in October.\n\nThe live quarterfinal result is currently unavailable.",
      rows: [["REGULAR SEASON TO 2025", history.regularWins + "–" + history.regularLosses + (history.regularTies ? "–" + history.regularTies : ""), "—"], ["PLAYOFFS TO 2025", history.playoffWins + "–" + history.playoffLosses, "—"]],
      source: { provider: "PEDRR ESPN archives and commissioner-confirmed elimination", through: 2025, liveResultAvailable: false }
    };
  }
  const MATCHUPS = {
    moss: {
      names: ["CMSH", "David"],
      title: "Moss Bowl XXXI.",
      story: "CMSH chose Christian McCaffrey over James Cook. Cook landed with David. That choice could decide this matchup. The draft has requested a follow-up meeting."
    },
    bulge: {
      names: ["Randy", "Matt"],
      title: "The Battle of the Bulge.",
      story: "Matt built his season around Jahmyr Gibbs. Mung would like to thank himself."
    }
  };
  const ALIASES = {
    "dedmoss": "CMSH", "doug moss": "CMSH", "cmsh": "CMSH",
    "dcm341": "David", "david moss": "David", "david mos": "David", "david": "David",
    "mumets14": "Matt", "matt ungaro": "Matt", "matt": "Matt",
    "wrlj9688": "Randy", "randy lovelace": "Randy", "randy": "Randy",
    "seamusj": "Timmy", "sam propper": "Timmy", "timmy": "Timmy",
    "dandrewvos": "Vos", "douglas vos": "Vos", "vos": "Vos"
  };

  function number(value) {
    if (typeof value !== "number" && typeof value !== "string") return null;
    if (typeof value === "string" && !value.trim()) return null;
    const result = Number(value);
    return Number.isFinite(result) ? result : null;
  }

  function manager(value) {
    return ALIASES[String(value || "").trim().toLowerCase()] || null;
  }

  function recordText(record) {
    return record.wins + "–" + record.losses + (record.ties ? "–" + record.ties : "");
  }

  function draft(key) {
    const matchup = MATCHUPS[key];
    if (!matchup) throw new Error("Unknown semifinal matchup.");
    return {
      names: matchup.names.slice(),
      copy: (key === "bulge" ? "Mung vs. The Tuggernaut. A Busch League classic.\n\n" : "") + matchup.story + "\n\nLive season records are unavailable.",
      rows: [["2026 NUMBERS", "Unavailable", "Unavailable"]],
      source: { provider: "Commissioner-confirmed matchup context", season: YEAR, scope: "Semifinal matchup story" }
    };
  }

  function analyze(data) {
    if (!data || typeof data !== "object") throw new Error("ESPN returned an invalid season response.");
    if (number(data.seasonId) !== YEAR) throw new Error("ESPN did not return the 2026 season.");
    const periods = number(data.settings && data.settings.scheduleSettings && data.settings.scheduleSettings.matchupPeriodCount);
    if (!Number.isInteger(periods) || periods < 1 || periods > 20) {
      throw new Error("The 2026 regular-season schedule could not be verified.");
    }
    if (!Array.isArray(data.teams) || !Array.isArray(data.schedule)) {
      throw new Error("ESPN did not include current teams and completed matchups.");
    }

    const members = new Map();
    (data.members || []).forEach(function (member) {
      const fullName = [member.firstName || "", member.lastName || ""].join(" ").trim();
      const name = manager(fullName) || manager(member.displayName);
      if (name) members.set(String(member.id), name);
    });

    const teams = new Map();
    const teamNames = new Map();
    data.teams.forEach(function (team) {
      const owners = [team.primaryOwner].concat(team.owners || []).filter(function (owner) { return owner !== undefined && owner !== null; });
      let name = null;
      for (const owner of owners) {
        name = members.get(String(owner)) || manager(owner);
        if (name) break;
      }
      if (!name) return;
      if (teams.has(name)) throw new Error("More than one ESPN team is assigned to " + name + ".");
      teams.set(name, team);
      teamNames.set(String(team.id), name);
    });
    ["CMSH", "David", "Randy", "Matt"].forEach(function (name) {
      if (!teams.has(name)) throw new Error("The current ESPN team for " + name + " could not be identified.");
    });

    const currentPeriod = number(data.status && data.status.currentMatchupPeriod);
    const completed = data.schedule.filter(function (game) {
      const period = number(game.matchupPeriodId);
      if (!Number.isInteger(period) || period < 1 || period > periods || !game.home || !game.away) return false;
      if (currentPeriod !== null && period > currentPeriod) return false;
      const home = number(game.home.totalPoints);
      const away = number(game.away.totalPoints);
      if (home === null || away === null) return false;
      const winner = String(game.winner || "").toUpperCase();
      if (home === 0 && away === 0 && winner !== "TIE") return false;
      if (["HOME", "AWAY", "TIE"].includes(winner)) return true;
      // A missing winner can be inferred only from a past period with recorded
      // scoring. Explicit UNDECIDED games and empty 0–0 future fixtures stay out.
      return !winner && currentPeriod !== null && period < currentPeriod && (home !== 0 || away !== 0);
    });

    const summaries = new Map();
    teams.forEach(function (team, name) {
      const id = String(team.id);
      const games = completed.filter(function (game) { return String(game.home.teamId) === id || String(game.away.teamId) === id; });
      if (!games.length) throw new Error("No completed 2026 regular-season games were available for " + name + ".");
      const seenPeriods = new Set();
      const calculated = { wins: 0, losses: 0, ties: 0, pointsFor: 0, pointsAgainst: 0 };
      games.forEach(function (game) {
        const period = Number(game.matchupPeriodId);
        if (seenPeriods.has(period)) throw new Error("The regular-season schedule contains duplicate matchups for " + name + ".");
        seenPeriods.add(period);
        const isHome = String(game.home.teamId) === id;
        const scored = Number((isHome ? game.home : game.away).totalPoints);
        const allowed = Number((isHome ? game.away : game.home).totalPoints);
        calculated.pointsFor += scored;
        calculated.pointsAgainst += allowed;
        const winner = String(game.winner || "").toUpperCase();
        if (winner === "TIE" || (!winner && scored === allowed)) calculated.ties += 1;
        else if (winner === (isHome ? "HOME" : "AWAY") || (!winner && scored > allowed)) calculated.wins += 1;
        else calculated.losses += 1;
      });

      let record = calculated;
      const overall = team.record && team.record.overall;
      if (overall) {
        const wins = number(overall.wins), losses = number(overall.losses), ties = number(overall.ties);
        const pointsFor = number(overall.pointsFor);
        // ESPN's overall record is accepted only after its game count, results
        // and points reconcile with every completed regular-season fixture.
        if (wins !== null && losses !== null && ties !== null && pointsFor !== null &&
            wins + losses + ties === periods && games.length === periods &&
            wins === calculated.wins && losses === calculated.losses && ties === calculated.ties &&
            Math.abs(pointsFor - calculated.pointsFor) < 0.05) {
          record = { wins: wins, losses: losses, ties: ties, pointsFor: pointsFor, pointsAgainst: calculated.pointsAgainst };
        }
      }
      const seed = number(team.playoffSeed);
      summaries.set(name, {
        name: name, id: id, games: games.length, record: record,
        pointsPerGame: record.pointsFor / games.length,
        seed: Number.isInteger(seed) && seed > 0 && seed <= data.teams.length ? seed : null
      });
    });

    function matchup(leftName, rightName, key) {
      const left = summaries.get(leftName), right = summaries.get(rightName);
      const rows = [["RECORD", recordText(left.record), recordText(right.record)]];
      if (left.seed !== null || right.seed !== null) rows.push(["PLAYOFF SEED", left.seed === null ? "—" : "#" + left.seed, right.seed === null ? "—" : "#" + right.seed]);
      rows.push(["POINTS FOR", left.record.pointsFor.toFixed(2), right.record.pointsFor.toFixed(2)]);
      rows.push(["POINTS PER GAME", left.pointsPerGame.toFixed(2), right.pointsPerGame.toFixed(2)]);
      const headToHead = completed.filter(function (game) {
        const names = [teamNames.get(String(game.home.teamId)), teamNames.get(String(game.away.teamId))];
        return names.includes(leftName) && names.includes(rightName);
      });
      if (headToHead.length) {
        const wins = [0, 0];
        headToHead.forEach(function (game) {
          const home = Number(game.home.totalPoints), away = Number(game.away.totalPoints);
          const winner = String(game.winner || "").toUpperCase();
          if (winner === "TIE" || (!winner && home === away)) return;
          const winningSide = winner === "HOME" ? game.home : winner === "AWAY" ? game.away : home > away ? game.home : game.away;
          wins[teamNames.get(String(winningSide.teamId)) === leftName ? 0 : 1] += 1;
        });
        rows.push(["2026 H2H WINS", String(wins[0]), String(wins[1])]);
      }
      const finished = left.games === periods && right.games === periods;
      const sameRecord = recordText(left.record) === recordText(right.record);
      const records = sameRecord
        ? "Both " + (key === "moss" ? "Mosses " : "") + (finished ? "finished " : "are ") + recordText(left.record).replace(/–/g, "-") + "."
        : leftName + (finished ? " finished " : " is ") + recordText(left.record) + ". " + rightName + (finished ? " finished " : " is ") + recordText(right.record) + ".";
      let copy = key === "bulge"
        ? "Mung vs. The Tuggernaut. A Busch League classic.\n\n"
        : records + "\n\n";
      const difference = Math.abs(left.pointsPerGame - right.pointsPerGame);
      if (difference < 0.005) {
        copy += "They are level on regular-season scoring, at " + left.pointsPerGame.toFixed(2) + " points per game.";
      } else {
        const leader = left.pointsPerGame > right.pointsPerGame ? left : right;
        const other = leader === left ? right : left;
        const totalDifference = Math.abs(left.record.pointsFor - right.record.pointsFor);
        if (key === "bulge" && left.games === right.games && totalDifference < 10) {
          copy += "Across " + left.games + " weeks, " + leader.name + " outscored " + other.name + " by " + totalDifference.toFixed(2) + " points. A statistical landslide, if you are an ant.";
        } else if (sameRecord) {
          copy += leader.name + " outscored " + other.name + " by " + totalDifference.toFixed(2) + " points. Same record. Different operating systems.";
        } else {
          copy += leader.name + " averaged " + difference.toFixed(2) + " more points per game. The records tell one story. The scoring tells another.";
        }
      }
      if (key === "moss") copy += "\n\n" + MATCHUPS[key].story;
      return { names: [leftName, rightName], copy: copy, rows: rows };
    }


    function departingTeams() {
      const result = { timmy: parting("timmy"), vos: parting("vos") };
      const qualifierCount = number(data.settings.scheduleSettings.playoffTeamCount);
      if (qualifierCount !== 6) return result;
      const alive = new Set(data.teams.filter(function (team) {
        const seed = number(team.playoffSeed);
        return seed !== null && seed > 0 && seed <= qualifierCount;
      }).map(function (team) { return String(team.id); }));
      if (alive.size !== qualifierCount) return result;
      const losses = [];
      const playoffPeriods = Array.from(new Set(data.schedule.map(function (game) {
        return number(game.matchupPeriodId);
      }).filter(function (period) { return period !== null && period > periods; }))).sort(function (a, b) { return a - b; });

      playoffPeriods.forEach(function (period) {
        const eliminated = [];
        data.schedule.forEach(function (game) {
          if (number(game.matchupPeriodId) !== period || !game.home || !game.away ||
              !alive.has(String(game.home.teamId)) || !alive.has(String(game.away.teamId)) ||
              (currentPeriod !== null && period > currentPeriod)) return;
          const homeScore = number(game.home.totalPoints), awayScore = number(game.away.totalPoints);
          const winner = String(game.winner || "").toUpperCase();
          if (homeScore === null || awayScore === null || (homeScore === 0 && awayScore === 0) ||
              (winner !== "HOME" && winner !== "AWAY")) return;
          const winningSide = winner === "HOME" ? game.home : game.away;
          const losingSide = winner === "HOME" ? game.away : game.home;
          const loserId = String(losingSide.teamId), winnerId = String(winningSide.teamId);
          eliminated.push(loserId);
          if (period !== periods + 1) return;
          const scoringPeriods = data.settings.scheduleSettings.matchupPeriods && data.settings.scheduleSettings.matchupPeriods[period];
          const singleWeek = Array.isArray(scoringPeriods)
            ? scoringPeriods.length === 1
            : number(data.settings.scheduleSettings.playoffMatchupPeriodLength) === 1;
          losses.push({
            name: teamNames.get(loserId), opponent: teamNames.get(winnerId),
            id: loserId, opponentId: winnerId, score: number(losingSide.totalPoints),
            opponentScore: number(winningSide.totalPoints), period: period, singleWeek: singleWeek
          });
        });
        eliminated.forEach(function (id) { alive.delete(id); });
      });

      const scoring = data.teams.map(function (team) {
        const id = String(team.id);
        const games = completed.filter(function (game) {
          return String(game.home.teamId) === id || String(game.away.teamId) === id;
        });
        return { id: id, games: games.length, points: games.reduce(function (sum, game) {
          return sum + number((String(game.home.teamId) === id ? game.home : game.away).totalPoints);
        }, 0) };
      });
      const completeScoring = scoring.length === Number(data.settings.size || data.teams.length) &&
        scoring.every(function (team) { return team.games === periods; });

      ["timmy", "vos"].forEach(function (key) {
        const history = PARTING_HISTORY[key], name = history.name;
        const loss = losses.find(function (game) { return game.name === name && game.opponent; });
        const season = summaries.get(name);
        const opponent = loss && summaries.get(loss.opponent);
        if (!loss || !season || season.games !== periods) return;
        const rows = [["QUARTERFINAL", loss.score.toFixed(2), loss.opponentScore.toFixed(2)],
          ["2026 RECORD", recordText(season.record), opponent ? recordText(opponent.record) : "—"]];
        const ownScoring = scoring.find(function (team) { return team.id === loss.id; });
        const opponentScoring = scoring.find(function (team) { return team.id === loss.opponentId; });
        const scoringRank = completeScoring && ownScoring
          ? 1 + scoring.filter(function (team) { return team.points > ownScoring.points + 0.005; }).length : null;
        const opponentRank = completeScoring && opponentScoring
          ? 1 + scoring.filter(function (team) { return team.points > opponentScoring.points + 0.005; }).length : null;
        const comparableCurrent = losses.filter(function (game) { return game.singleWeek; });
        const rank = loss.singleWeek
          ? 1 + HISTORICAL_LOSS_SCORES.filter(function (score) { return score > loss.score + 0.005; }).length
            + comparableCurrent.filter(function (game) { return game !== loss && game.score > loss.score + 0.005; }).length : null;
        const tiedForFirst = rank === 1 && (HISTORICAL_LOSS_SCORES.some(function (score) { return Math.abs(score - loss.score) < 0.005; }) ||
          comparableCurrent.some(function (game) { return game !== loss && Math.abs(game.score - loss.score) < 0.005; }));
        const careerRecord = recordText({
          wins: history.regularWins + season.record.wins,
          losses: history.regularLosses + season.record.losses,
          ties: history.regularTies + season.record.ties
        });
        let copy;
        if (key === "timmy") {
          const ranking = rank === null
            ? "The single-week record ranking is unavailable."
            : rank === 1
              ? "That " + (tiedForFirst ? "ties" : "is") + " the highest single-week playoff losing score in the archives."
              : "That ranks number " + rank + " among single-week playoff losing scores since 2012.";
          copy = "Sam aka Timmy aka Walmart.\n\nHe finished " + recordText(season.record) +
            (scoringRank !== null ? " with the number " + scoringRank + " scoring team." : ".") +
            "\n\nIn the quarterfinal, he scored " + loss.score.toFixed(2) + ". " + loss.opponent + " scored " + loss.opponentScore.toFixed(2) + ". " + ranking +
            "\n\nHis career regular-season record is now " + careerRecord + ". He reached the 2024 Busch Bowl. The résumé is growing. So is the grievance folder.";
          if (rank !== null) rows.push(["PLAYOFF LOSS SCORE RANK", "#" + rank, "—"]);
        } else {
          copy = "And Vos.\n\nHe " + (season.seed !== null ? "was the number " + season.seed + " seed at " : "finished ") + recordText(season.record) +
            (scoringRank !== null ? ", with the number " + scoringRank + " scoring team." : ". A season-long contender.") +
            "\n\nThen " + loss.opponent + " won their quarterfinal, " + loss.opponentScore.toFixed(2) + " to " + loss.score.toFixed(2) +
            ". A whole season looking dangerous. One afternoon becoming available for holiday plans." +
            "\n\nHe already has a pink tank. That does not make this exit feel any less rude.";
          if (scoringRank !== null) rows.push(["2026 SCORING RANK", "#" + scoringRank, opponentRank === null ? "—" : "#" + opponentRank]);
        }
        result[key] = {
          names: [name, loss.opponent], copy: copy, rows: rows,
          source: { provider: "ESPN", season: YEAR, scope: "Verified title-path quarterfinal elimination", period: loss.period,
            archiveThrough: 2025, archiveSingleWeekLosses: HISTORICAL_LOSS_SCORES.length, liveResultAvailable: true },
          record: { regularSeasonCareer: careerRecord, singleWeekPlayoffLossRank: rank, previousHighLosingScore: HISTORICAL_LOSS_SCORES[0], scoringRank: scoringRank }
        };
      });
      return result;
    }

    return {
      year: YEAR, bowl: "Busch Bowl XVII",
      moss: matchup("CMSH", "David", "moss"), bulge: matchup("Randy", "Matt", "bulge"),
      parting: departingTeams(),
      source: { url: "/api/live", provider: "ESPN", season: YEAR, scope: "Completed regular-season games", regularSeasonPeriods: periods },
      status: { completedRegularSeason: Array.from(summaries.values()).every(function (team) { return team.games === periods; }) }
    };
  }

  function validateSnapshot(data) {
    const fetchedAt = data && (typeof data.fetchedAt === "number" ? data.fetchedAt : Date.parse(data.fetchedAt));
    const age = Date.now() - fetchedAt;
    function section(value, names) {
      return value && Array.isArray(value.names) && value.names.length === 2 &&
        value.names.every(function (name) { return typeof name === "string"; }) &&
        (!names || names.every(function (name, index) { return value.names[index] === name; })) &&
        typeof value.copy === "string" && value.copy.trim() && Array.isArray(value.rows) && value.rows.length > 0 && value.rows.length <= 8 &&
        value.rows.every(function (row) { return Array.isArray(row) && row.length === 3 && row.every(function (cell) { return typeof cell === "string"; }); });
    }
    if (!data || data.year !== YEAR || data.bowl !== "Busch Bowl XVII" ||
        !Number.isFinite(fetchedAt) || age < -300000 || age > 7 * 24 * 60 * 60 * 1000 ||
        !section(data.moss, ["CMSH", "David"]) || !section(data.bulge, ["Randy", "Matt"]) ||
        !data.parting || !section(data.parting.timmy) || !section(data.parting.vos) ||
        data.parting.timmy.names[0] !== "Timmy" || data.parting.vos.names[0] !== "Vos" ||
        !data.source || data.source.provider !== "ESPN" || data.source.season !== YEAR) {
      throw new Error("The saved season snapshot is missing, stale, or invalid.");
    }
    return Object.assign({}, data, {
      source: Object.assign({}, data.source, { snapshot: true, fetchedAt: new Date(fetchedAt).toISOString() }),
      status: Object.assign({}, data.status, { snapshotAsOf: new Date(fetchedAt).toISOString() })
    });
  }

  async function request(snapshot) {
    const controller = new AbortController();
    const timeout = setTimeout(function () { controller.abort(); }, 10000);
    try {
      const response = await fetch(snapshot ? "/season-snapshot.json" : "/api/live", { signal: controller.signal, headers: { "Accept": "application/json" } });
      if (!response.ok) throw new Error("ESPN season data returned HTTP " + response.status + ".");
      const data = await response.json();
      return snapshot ? validateSnapshot(data) : analyze(data);
    } finally {
      clearTimeout(timeout);
    }
  }

  async function load() {
    let lastError;
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try { return await request(); }
      catch (error) { lastError = error; }
    }
    try { return await request(true); }
    catch (error) { /* A stale or wrong-season snapshot never becomes a fallback. */ }
    throw new Error("The 2026 matchup numbers are unavailable. " + (lastError && lastError.name === "AbortError" ? "ESPN took too long to respond." : String(lastError && lastError.message || "Please try again.")));
  }

  window.PedrrSeason = { load: load, analyze: analyze, draft: draft, parting: parting };
})();
