(function () {
  "use strict";

  const YEAR = 2026;
  const HISTORICAL_LOSS_SCORES = [128.6,113.16,112.94,110.18,109.9,109.86,105.9,105.86,103.94,103.92,103.88,103.46,102.66,102.66,102.46,102.08,100.38,99.86,99.52,99.14,97.76,97.72,97.16,96.66,96.48,95.5,95.14,93.88,93.48,93.26,93.16,93.16,92.9,92.76,90.18,89.92,89.08,87.52,87.16,87.04,86.66,86.44,86.2,86.18,85.52,82.02,81.46,80.7,79.92,79.18,79.08,78.86,76.94,75.58,75.3,75.12,73.94,72.72,71.72,67.98,66.8,66.16,63.32,61.9,61.44,59.42,58.56,57.34,49.44,44.7];
  // Official regular-season standings totals per game, 190 team-seasons, 2010–2025.
  // Final standings resolve discrepancies in the archived 2011 game scores.
  // Use averages because regular seasons have ranged from 12 to 14 games.
  const HISTORICAL_SEASON_PPG = [111.01076923076923,110.48615384615385,108.35714285714285,107.41666666666667,106.76307692307692,106.70461538461538,106.4446153846154,106.13538461538464,106,105.37076923076921,105.3046153846154,105.30153846153846,104.96000000000001,104.89428571428572,104.84153846153846,104.69538461538461,104.13692307692307,104.00461538461539,103.24307692307693,103.24,102.88461538461542,102.57857142857142,102.54714285714286,102.20153846153848,102.16615384615385,101.57846153846153,101.57714285714285,101.20153846153848,100.88142857142859,100.63384615384618,100.24285714285715,100.11,100.05384615384618,100.00714285714285,99.98714285714286,99.84461538461537,99.45846153846153,99.43571428571428,99.40285714285714,98.94857142857143,98.26307692307691,98.23076923076923,98.10714285714288,98.05714285714284,97.81428571428572,97.74714285714285,97.74153846153847,97.39384615384614,97.04307692307692,96.56923076923076,96.46000000000001,96.35846153846154,96.27384615384616,96.14153846153847,96.12571428571428,95.99428571428572,95.82153846153845,95.79384615384615,95.56307692307693,95.54857142857144,95.41230769230768,95.27230769230769,95,94.79428571428572,94.72461538461538,94.67857142857142,94.62428571428572,94.37999999999998,94.35692307692307,94.12285714285713,94.01,93.94714285714285,93.75,93.60571428571428,93.32285714285715,93.02153846153848,92.97384615384618,92.76285714285713,92.68615384615386,92.55384615384618,92.35714285714286,91.99076923076925,91.74923076923079,91.58333333333333,91.5646153846154,91.44461538461539,91.43384615384615,91.40307692307692,91.39846153846153,91.15384615384616,90.95230769230768,90.9514285714286,90.74,90.73846153846155,90.67076923076925,90.66461538461537,90.60428571428572,90.55230769230768,90.51428571428573,90.45538461538462,90.30857142857143,90.23000000000002,90.07692307692308,90.02428571428571,89.86857142857141,89.14285714285715,89.13285714285713,89.07714285714287,89.07076923076923,88.84461538461537,88.74714285714286,88.74153846153847,88.66666666666667,88.36615384615385,88.1923076923077,88.08615384615383,87.90615384615384,87.83428571428571,87.76461538461537,87.74428571428572,87.72769230769231,87.65230769230767,87.64285714285712,87.58333333333333,87.57142857142857,87.5476923076923,87.51076923076923,87.50461538461538,87.47846153846154,87.23076923076923,87.07076923076926,86.9846153846154,86.87692307692308,86.69384615384615,86.65571428571427,86.53846153846153,86.40923076923076,86.32615384615386,86.30857142857144,86.29538461538462,86.1657142857143,86.14999999999999,85.92307692307692,85.91666666666667,85.83692307692309,85.80923076923077,85.4846153846154,85.45538461538462,85.3042857142857,85.14,85.01230769230772,84.9814285714286,84.22,84.19692307692307,84.16153846153846,84.12307692307694,84.10153846153844,83.52307692307691,83.35846153846154,83.14615384615384,83.03714285714285,82.92153846153847,82.46857142857142,82.39846153846155,81.96153846153847,81.7476923076923,81.41384615384615,81.33333333333333,81.32714285714287,80.81846153846155,80.78307692307693,80.6676923076923,80.12461538461538,80.0076923076923,79.75,79.49230769230768,79.24461538461539,78.92307692307692,78.75571428571428,78.66666666666667,78.42461538461538,78.41666666666667,77.39428571428572,74.3076923076923,74.20571428571428,72.58333333333333,72.46153846153847,70.77230769230769,68,64.88615384615383];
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
        ? "Sam aka Timmy aka Walmart.\n\nHis quarterfinal run is over.\n\nThrough 2025, his first four seasons produced a 33–23 regular-season record. He reached Busch Bowl XV, only to lose to Peter. A promising résumé. Unfortunately, the bracket does not accept résumés.\n\nThe live quarterfinal score and its record ranking are currently unavailable."
        : "And Vos.\n\nHe looked like a contender all season. Then he lost his bye. Then he lost to Randy.\n\nA whole season looking dangerous. One afternoon becoming available for holiday plans.\n\nAlso somebody punish this guy.",
      rows: [["REGULAR SEASON TO 2025", history.regularWins + "–" + history.regularLosses + (history.regularTies ? "–" + history.regularTies : ""), "—"], ["PLAYOFFS TO 2025", history.playoffWins + "–" + history.playoffLosses, "—"]],
      source: { provider: "PEDRR ESPN archives and commissioner-confirmed elimination", through: 2025, liveResultAvailable: false }
    };
  }
  const MATCHUPS = {
    moss: {
      names: ["CMSH", "David"],
      title: "Moss Bowl XXXI."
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
      copy: key === "moss"
        ? "The scoring comparison is temporarily unavailable. Please retry the season numbers."
        : "Mung vs. The Tuggernaut. A Busch League classic.\n\n" + matchup.story + "\n\nLive season records are unavailable.",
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

    const leagueScoring = data.teams.map(function(team) {
      const id = String(team.id);
      const games = completed.filter(function(game) {
        return String(game.home.teamId) === id || String(game.away.teamId) === id;
      });
      const points = games.reduce(function(sum, game) {
        return sum + Number((String(game.home.teamId) === id ? game.home : game.away).totalPoints);
      }, 0);
      return { id: id, games: games.length, points: points, average: points / games.length };
    });
    const completeLeagueScoring = leagueScoring.length === Number(data.settings.size || data.teams.length) &&
      leagueScoring.every(function(team) { return team.games === periods; });
    const leagueAverage = completeLeagueScoring
      ? leagueScoring.reduce(function(sum, team) { return sum + team.average; }, 0) / leagueScoring.length : null;
    function ordinal(value) {
      const word = ["", "first", "second", "third", "fourth", "fifth", "sixth",
        "seventh", "eighth", "ninth", "tenth", "eleventh", "twelfth"][value];
      if (word) return word;
      const ending = value % 100;
      return value + (ending >= 11 && ending <= 13 ? "th" : ["th", "st", "nd", "rd"][value % 10] || "th");
    }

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
        ? (key === "moss" ? "This year, both Mosses " : "Both ") + (finished ? "finished " : "are ") + recordText(left.record).replace(/–/g, "-") + "."
        : leftName + (finished ? " finished " : " is ") + recordText(left.record) + ". " + rightName + (finished ? " finished " : " is ") + recordText(right.record) + ".";
      let copy = key === "bulge"
        ? "Mung vs. The Tuggernaut. A Busch League classic.\n\n"
        : records + "\n\n";
      if (key === "moss" && finished && completeLeagueScoring) {
        const historicalRank = function(subject) {
          return 1 + HISTORICAL_SEASON_PPG.filter(function(average) {
            return average > subject.pointsPerGame + 0.0000001;
          }).length + leagueScoring.filter(function(team) {
            return team.average > subject.pointsPerGame + 0.0000001;
          }).length;
        };
        const historicalCount = HISTORICAL_SEASON_PPG.length + leagueScoring.length;
        const relativeAverage = function(team) {
          const difference = (team.pointsPerGame / leagueAverage - 1) * 100;
          return (difference >= 0 ? "+" : "") + difference.toFixed(1) + "%";
        };
        rows.splice(1, rows.length - 1,
          ["POINTS FOR", left.record.pointsFor.toFixed(2), right.record.pointsFor.toFixed(2)],
          ["SCORING GAP", left.record.pointsFor > right.record.pointsFor ? "+" + (left.record.pointsFor - right.record.pointsFor).toFixed(2) : "—",
            right.record.pointsFor > left.record.pointsFor ? "+" + (right.record.pointsFor - left.record.pointsFor).toFixed(2) : "—"],
          ["POINTS PER GAME", left.pointsPerGame.toFixed(2), right.pointsPerGame.toFixed(2)],
          ["ALL-TIME PPG RANK", "#" + historicalRank(left) + " / " + historicalCount, "#" + historicalRank(right) + " / " + historicalCount],
          ["VS LEAGUE AVERAGE", relativeAverage(left), relativeAverage(right)]);
        copy += rightName + " had the " + ordinal(historicalRank(right)) + "-highest scoring average in league history: " + right.pointsPerGame.toFixed(2) + " PPG.\n\n" +
          leftName + " had the " + ordinal(historicalRank(left)) + ": " + left.pointsPerGame.toFixed(2) + " PPG." +
          (sameRecord ? "\n\nSame record. Different operating systems." : "");
        return { names: [leftName, rightName], copy: copy, rows: rows };
      }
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
              : "That ranks #" + rank + " among single-week playoff losing scores since 2012.";
          copy = "Sam aka Timmy aka Walmart.\n\nHe finished " + recordText(season.record) +
            (scoringRank !== null ? " with the number " + scoringRank + " scoring team." : ".") +
            "\n\nIn the quarterfinal, he scored " + loss.score.toFixed(2) + ". " + loss.opponent + " scored " + loss.opponentScore.toFixed(2) + ". " + ranking +
            "\n\nHis career regular-season record is now " + careerRecord + ". He reached Busch Bowl XV, only to lose to Peter. The résumé is growing. So is the grievance folder.";
          if (rank !== null) rows.push(["PLAYOFF LOSS SCORE RANK", "#" + rank, "—"]);
        } else {
          copy = "And Vos.\n\nHe looked like a contender all season. Then he lost his bye. Then he lost to " + loss.opponent + "." +
            "\n\nA whole season looking dangerous. One afternoon becoming available for holiday plans.\n\nAlso somebody punish this guy.";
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
