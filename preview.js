(function initSemifinalPreview() {
  const preview = document.getElementById("semifinals-preview-view");
  const stages = Array.from(preview.querySelectorAll(".preview-stage"));
  const progress = document.getElementById("preview-progress");
  const pause = document.getElementById("preview-pause");
  const back = document.getElementById("preview-back");
  const next = document.getElementById("preview-next");
  const replay = document.getElementById("preview-replay");
  const endReplay = document.getElementById("preview-end-replay");
  const tab = document.querySelector('[data-view="semifinals-preview-view"]');
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const transitionTime = 400;
  let index = 0, chars = [], pos = 0, timer = null, running = false;
  let phase = "idle", pending = null, deadline = 0, remaining = 0;
  let generation = 0, seasonData = null, seasonError = null, seasonPromise = null;

  function clear() { if (timer !== null) clearTimeout(timer); timer = null; }
  function schedule(fn, ms) {
    clear(); pending = fn; remaining = ms; deadline = Date.now() + ms;
    if (running) timer = setTimeout(fn, ms);
  }
  function update() {
    progress.textContent = "PEDRR // " + (index + 1) + " / " + stages.length +
      (phase === "complete" ? " // YOUR PREDICTIONS" : phase === "loading" ? " // READING 2026" : "");
    pause.textContent = running ? "[ PAUSE ]" : "[ RESUME ]";
    pause.disabled = phase === "complete";
    back.disabled = index === 0;
    next.disabled = index === stages.length - 1;
  }
  function characterDelay(char, position, text) {
    if (stages[index].dataset.typing === "fast") {
      if (char === "?") return 4000;
      return /[.!]/.test(char) && (!text[position] || /\s/.test(text[position])) ? 100 : 8;
    }
    let delay = 38 + (position % 4) * 2;
    const following = text[position];
    if (char === "…") delay += 2200;
    else if (/[.!?]/.test(char) && (!following || /\s/.test(following))) delay += 1250;
    else if (/[,;:]/.test(char)) delay += 260;
    else if (char === "\n" && following === "\n") delay += 700;
    return delay;
  }
  function writeCopy(target, text, title) {
    if (!title) { target.textContent = text; return; }
    const heading = document.createElement("strong");
    heading.className = "preview-typed-title";
    heading.textContent = text.slice(0, title.length);
    target.replaceChildren(heading, document.createTextNode(text.slice(title.length)));
  }
  function beginText() {
    const stage = stages[index];
    const typed = stage.querySelector(".preview-typed");
    chars = Array.from(stage.querySelector(".preview-ghost").textContent);
    pos = 0; typed.textContent = ""; typed.classList.add("typing");
    phase = "typing"; update();
    if (reduced.matches) completeText();
    else schedule(type, stage.dataset.typing === "fast" ? 100 : 650);
  }
  function completeText() {
    const stage = stages[index];
    const typed = stage.querySelector(".preview-typed");
    writeCopy(typed, chars.join(""), stage.dataset.typedTitle); typed.classList.remove("typing");
    const reveal = stage.querySelector(".preview-reveal");
    if (reveal) reveal.classList.add("revealed");
    if (index === stages.length - 1) {
      running = false; phase = "complete"; clear(); pending = null; update();
      loadPoll(); return;
    }
    phase = "holding";
    // The opener moves on immediately; tables get time to be read.
    const readingTime = stage.querySelector(".preview-table-wrap table") ? 10000 : 1600;
    const hold = reduced.matches ? Math.max(readingTime, chars.length * 35) : index === 0 ? 400 : readingTime;
    schedule(advance, hold); update();
  }
  function type() {
    if (!running || !preview.classList.contains("active")) return;
    if (pos >= chars.length) { completeText(); return; }
    const char = chars[pos++];
    const stage = stages[index];
    writeCopy(stage.querySelector(".preview-typed"), chars.slice(0, pos).join(""), stage.dataset.typedTitle);
    if (pos === chars.length) completeText();
    else schedule(type, characterDelay(char, pos, chars));
  }
  function cell(tag, value, scope) {
    const el = document.createElement(tag); el.textContent = value;
    if (scope) el.scope = scope;
    return el;
  }
  function renderSeason(stage, data) {
    const title = stage.dataset.typedTitle;
    writeCopy(stage.querySelector(".preview-ghost"), (title ? title + "\n\n" : "") + data.copy, title);
    const wrap = stage.querySelector(".preview-table-wrap");
    wrap.replaceChildren();
    const table = document.createElement("table");
    const tableLabel = data.tableLabel || (["timmy", "vos"].includes(stage.dataset.season) ? "PARTING SHOTS" : "2026 REGULAR SEASON");
    table.setAttribute("aria-label", data.names.join(" vs ") + " · " + tableLabel.toLowerCase());
    const head = document.createElement("thead"), header = document.createElement("tr");
    header.append(cell("th", tableLabel, "col"));
    data.names.forEach(function(name) { header.append(cell("th", name.toUpperCase(), "col")); });
    head.append(header); table.append(head);
    const body = document.createElement("tbody");
    data.rows.forEach(function(row) {
      const tr = document.createElement("tr");
      const values = [cell("td", row[1]), cell("td", row[2])];
      if (stage.dataset.season === "moss" && ["POINTS FOR", "SCORING GAP"].includes(row[0])) {
        tr.classList.add(row[0] === "POINTS FOR" ? "preview-scoring-total" : "preview-scoring-gap");
        const numbers = row.slice(1).map(Number);
        const high = Math.max(...numbers.filter(Number.isFinite));
        values.forEach(function(value, i) {
          if (Number.isFinite(high) && numbers[i] === high) value.classList.add("preview-scoring-leader");
        });
      }
      tr.append(cell("th", row[0], "row"), ...values);
      body.append(tr);
    });
    table.append(body); wrap.append(table);
    stage.querySelector(".preview-season-retry").hidden = true;
  }
  function loadSeason(retry) {
    if (retry) { seasonPromise = null; seasonError = null; }
    if (!seasonPromise) {
      seasonPromise = window.PedrrSeason.load().then(function(data) {
        seasonData = data; seasonError = null;
        stages.filter(function(stage) { return stage.dataset.season; }).forEach(function(stage) {
          const entry = data[stage.dataset.season] || data.parting?.[stage.dataset.season];
          if (entry) renderSeason(stage, entry);
        });
        return data;
      }).catch(function(error) {
        seasonError = error;
        stages.filter(function(stage) { return stage.dataset.season; }).forEach(function(stage) {
          const key = stage.dataset.season;
          const fallback = key === "moss" || key === "bulge" ? window.PedrrSeason.draft(key) : window.PedrrSeason.parting?.(key);
          if (fallback) renderSeason(stage, fallback);
          else {
            stage.querySelector(".preview-ghost").textContent = "The 2026 numbers are temporarily unavailable.\n\nI will not invent evidence. Retry the numbers, or use Next to inspect the historical record.\n\nYour patience has been logged.";
            stage.querySelector(".preview-table-wrap").replaceChildren();
          }
          stage.querySelector(".preview-season-retry").hidden = false;
        });
        return null;
      });
    }
    return seasonPromise;
  }
  function show(i) {
    clear(); const thisGeneration = ++generation;
    index = Math.max(0, Math.min(stages.length - 1, i));
    stages.forEach(function(stage, n) {
      stage.hidden = n !== index;
      stage.querySelector(".preview-typed").classList.remove("typing");
      const reveal = stage.querySelector(".preview-reveal");
      if (reveal) reveal.classList.remove("revealed");
    });
    preview.scrollTop = 0; running = true;
    const stage = stages[index];
    if (stage.dataset.season && !seasonData && !seasonError) {
      phase = "loading"; stage.querySelector(".preview-typed").textContent = "Reading the 2026 regular season…";
      pending = beginText; remaining = 0; update();
      loadSeason().then(function() {
        if (generation !== thisGeneration) return;
        if (running && preview.classList.contains("active")) beginText();
        else { pending = beginText; remaining = 0; }
      });
      return;
    }
    beginText();
  }
  function advance() {
    if (!running || index >= stages.length - 1) return;
    phase = "transition";
    // Let the completed thought sit in silence before the next scene.
    schedule(function() { show(index + 1); }, transitionTime);
  }
  function stop() {
    if (running && phase !== "loading") remaining = Math.max(0, deadline - Date.now());
    clear(); running = false; update();
  }
  function start() {
    show(0);
    if (window.matchMedia("(max-width: 850px)").matches) {
      preview.scrollIntoView({behavior: "instant", block: "start"});
    }
  }
  pause.addEventListener("click", function() {
    if (phase === "complete") return;
    if (running) { stop(); return; }
    running = true; update();
    if (phase === "loading" && !seasonData && !seasonError) return;
    if (pending) schedule(pending, remaining);
  });
  back.addEventListener("click", function() { show(index - 1); });
  next.addEventListener("click", function() { show(index + 1); });
  replay.addEventListener("click", start); endReplay.addEventListener("click", start);
  preview.querySelectorAll(".preview-season-retry").forEach(function(button) {
    button.addEventListener("click", function() {
      const current = index; button.disabled = true;
      loadSeason(true).then(function() {
        button.disabled = false;
        if (index === current && preview.classList.contains("active")) show(current);
      });
    });
  });
  tab.addEventListener("click", function() {
    if (location.hash !== "#semi-finals-preview") history.replaceState(null, "", "#semi-finals-preview");
    start();
  });
  document.querySelectorAll(".nav-btn").forEach(function(button) {
    if (button === tab) return;
    button.addEventListener("click", function() {
      stop(); ++generation;
      if (location.hash === "#semi-finals-preview") history.replaceState(null, "", location.pathname + location.search);
    });
  });

  const form = document.getElementById("preview-poll-form");
  const pollStatus = document.getElementById("preview-poll-status");
  const pollResults = document.getElementById("preview-poll-results");
  const submit = document.getElementById("preview-poll-submit");
  const pollRetry = document.getElementById("preview-poll-retry");
  let pollReady = false, voted = false, pollBusy = false;
  function selections() {
    return {moss: form.querySelector('[name="moss"]:checked')?.value,
      bulge: form.querySelector('[name="bulge"]:checked')?.value};
  }
  function setPollBusy(busy) {
    pollBusy = busy;
    form.querySelectorAll("input").forEach(function(input) { input.disabled = busy || voted; });
    const picks = selections();
    submit.disabled = busy || voted || !pollReady || !picks.moss || !picks.bulge;
  }
  function showPoll(data) {
    pollReady = true; voted = data.voted === true;
    form.hidden = voted; pollResults.hidden = !voted; pollRetry.hidden = true;
    if (!voted) {
      pollStatus.textContent = "Choose both winners. Results unlock after your vote.";
      setPollBusy(false); return;
    }
    pollStatus.textContent = "Prediction recorded. The naughtyboyz have been consulted.";
    pollResults.replaceChildren();
    const results = data.results;
    [["The Battle of the Bulge", "bulge", [["randy", "Randy"], ["matt", "Matt"]]],
     ["Moss Bowl XXXI", "moss", [["doug", "CMSH"], ["david", "David"]]]].forEach(function(matchup) {
      const group = document.createElement("div"); group.className = "poll-result-group";
      const title = document.createElement("p"); title.className = "poll-matchup"; title.textContent = matchup[0]; group.append(title);
      matchup[2].forEach(function(candidate) {
        const count = results[matchup[1]][candidate[0]];
        const percent = results.total ? Math.round(count / results.total * 100) : 0;
        const row = document.createElement("div"); row.className = "poll-result-row";
        const label = document.createElement("div"); label.className = "poll-result-label";
        const name = document.createElement("span"); name.textContent = candidate[1] + (data.picks[matchup[1]] === candidate[0] ? " · YOUR PICK" : "");
        const value = document.createElement("span"); value.textContent = percent + "% · " + count + (count === 1 ? " vote" : " votes");
        label.append(name, value);
        const track = document.createElement("div"); track.className = "poll-track"; track.setAttribute("aria-hidden", "true");
        const bar = document.createElement("div"); bar.className = "poll-bar"; bar.style.width = percent + "%";
        track.append(bar); row.append(label, track); group.append(row);
      });
      pollResults.append(group);
    });
    const total = document.createElement("p"); total.className = "poll-total";
    total.textContent = results.total + (results.total === 1 ? " ballot cast." : " ballots cast."); pollResults.append(total);
    setPollBusy(false);
  }
  async function pollRequest(options) {
    const response = await fetch("/api/semifinals-poll", {
      cache: "no-store", credentials: "same-origin", signal: AbortSignal.timeout(20000), ...options
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Voting is temporarily unavailable.");
    return data;
  }
  function pollFailure() {
    pollStatus.textContent = "The ballot box is temporarily unavailable. Please retry. Your vote will only be counted once.";
    pollRetry.hidden = false; setPollBusy(false);
  }
  async function loadPoll() {
    if (pollBusy) return;
    setPollBusy(true); pollStatus.textContent = "Opening the ballot box…";
    try { showPoll(await pollRequest()); } catch (error) { pollFailure(); }
  }
  form.addEventListener("change", function() { setPollBusy(pollBusy); });
  form.addEventListener("submit", async function(event) {
    event.preventDefault();
    const picks = selections();
    if (!pollReady || pollBusy || voted || !picks.moss || !picks.bulge) return;
    setPollBusy(true); pollStatus.textContent = "Recording your predictions…";
    try { showPoll(await pollRequest({method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify(picks)})); }
    catch (error) { pollFailure(); }
  });
  pollRetry.addEventListener("click", loadPoll);
  loadSeason();
  if (location.hash === "#semi-finals-preview") tab.click();
})();
