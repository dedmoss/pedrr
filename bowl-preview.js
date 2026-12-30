(function initBowlPreview() {
  "use strict";
  const view = document.getElementById("bowl-preview-view");
  if (!view) return;
  const shell = view.querySelector(".bowl-shell");
  const stages = Array.from(view.querySelectorAll(".bowl-stage"));
  const tab = document.querySelector('[data-view="bowl-preview-view"]');
  const progress = document.getElementById("bowl-progress");
  const back = document.getElementById("bowl-back");
  const next = document.getElementById("bowl-next");
  const pause = document.getElementById("bowl-pause");
  const all = document.getElementById("bowl-all");
  const replay = document.getElementById("bowl-replay");
  const track = document.getElementById("bowl-track");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const mobile = window.matchMedia("(max-width: 850px)");
  const copy = stages.map(s => s.querySelector(".bowl-copy").textContent.trim());
  const hash = "#busch-bowl-preview";
  let index = 0, cursor = 0, timer = null, running = false, readingAll = false;
  let phase = "idle", pending = null, deadline = 0, remaining = 0;

  const chapterButtons = stages.map((stage, i) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.setAttribute("aria-label", "Chapter " + (i + 1) + ": " + stage.dataset.chapter);
    btn.title = stage.dataset.chapter;
    btn.addEventListener("click", () => show(i, true));
    track.append(btn);
    return btn;
  });
  // All completed David–Randy meetings in chronological order, from the Pedrr archive + 2026 ESPN.
  const series = [
    [2010,4,111,76],[2010,11,94,123],[2011,2,106,57],[2012,9,93.04,98.36],
    [2013,8,112.70,71.22],[2014,8,126.22,120.34],[2015,8,87.22,121.40],
    [2016,8,98.92,99.68],[2017,8,72.80,68.62],[2018,11,107.74,131.12],
    [2019,11,81.72,60.80],[2020,11,108.78,100.08],
    [2021,6,112.32,92.38],[2021,17,153.30,110.18,"Busch Bowl XII"],
    [2022,6,75.92,103.62],[2023,6,97.08,121.58],
    [2024,2,80.20,89.56],[2024,13,124.26,118.06],
    [2025,2,67.94,112.14],[2025,13,71,106.14],
    [2026,3,90.58,91.94],[2026,14,128.38,77.84]
  ];
  const timeline = document.getElementById("bowl-h2h-grid");
  series.forEach(([year, week, d, r, label]) => {
    const item = document.createElement("span");
    item.className = (d > r ? "david" : "randy") + (label ? " bowl-game" : "");
    item.textContent = d > r ? "D" : "R";
    item.title = year + " · " + (label || ("Week " + week)) + " · David " + Math.round(d) + " – Randy " + Math.round(r);
    item.setAttribute("aria-label", item.title);
    timeline.append(item);
  });

  function clear() { if (timer !== null) clearTimeout(timer); timer = null; }
  function schedule(fn, delay) {
    clear(); pending = fn; remaining = delay; deadline = Date.now() + delay;
    if (running) timer = setTimeout(fn, delay);
  }
  function update() {
    progress.textContent = readingAll ? "PEDRR // FULL PREVIEW" :
      "PEDRR // " + String(index + 1).padStart(2, "0") + "/" + stages.length;
    pause.disabled = readingAll || phase === "complete";
    pause.textContent = running ? "[ PAUSE ]" : "[ RESUME ]";
    back.disabled = !readingAll && index === 0;
    next.disabled = !readingAll && index === stages.length - 1;
    all.textContent = readingAll ? "[ PRESENTATION ]" : "[ READ ALL ]";
    chapterButtons.forEach((b, i) => {
      b.classList.toggle("is-current", i === index);
      b.classList.toggle("is-past", i < index);
      if (i === index) b.setAttribute("aria-current", "step");
      else b.removeAttribute("aria-current");
    });
  }
  function fullyReveal(i) {
    const p = stages[i].querySelector(".bowl-copy");
    p.textContent = copy[i]; p.classList.remove("is-typing");
    stages[i].querySelector(".bowl-board")?.classList.remove("is-unrevealed");
  }
  function stop() {
    if (running) remaining = Math.max(0, deadline - Date.now());
    clear(); running = false; update();
  }
  function scrollToChapter() {
    view.scrollTop = 0;
    if (mobile.matches && view.classList.contains("active")) {
      view.scrollIntoView({behavior:"instant", block:"start"});
    }
  }
  function finish() {
    fullyReveal(index);
    if (index === stages.length - 1) {
      running = false; clear(); pending = null; phase = "complete"; update(); loadPoll();
      return;
    }
    phase = "holding";
    // Allow a little more time for historical score tables than for prose.
    const rows = stages[index].querySelectorAll("tbody tr, .bowl-lossrow").length;
    const board = stages[index].querySelector(".bowl-board");
    const hold = rows >= 8 ? 22000 : rows > 2 ? 12500 : board ? 9000 : 4500;
    schedule(() => show(index + 1, true), hold); update();
  }
  function step() {
    if (!running || !view.classList.contains("active") || readingAll) return;
    const p = stages[index].querySelector(".bowl-copy");
    const char = copy[index][cursor++];
    if (char === undefined) { finish(); return; }
    p.textContent = copy[index].slice(0, cursor);
    if (cursor >= copy[index].length) { finish(); return; }
    let delay = 24 + cursor % 5 * 3;
    if (char === "." || char === "?" || char === "!") {
      if (/\s/.test(copy[index][cursor] || "")) delay += 650;
    } else if (char === "\n" && copy[index][cursor] === "\n") delay += 600;
    else if (char === "," || char === ":" || char === ";") delay += 110;
    schedule(step, delay);
  }
  function show(i, resetScroll = false) {
    clear(); readingAll = false; shell.classList.remove("bowl-readall");
    index = Math.max(0, Math.min(stages.length - 1, i));
    stages.forEach((stage, n) => {
      stage.hidden = n !== index;
      stage.querySelector(".bowl-copy").classList.remove("is-typing");
      stage.querySelector(".bowl-board")?.classList.remove("is-unrevealed");
    });
    if (resetScroll) scrollToChapter();
    cursor = 0; phase = "typing"; running = !reduced.matches;
    const p = stages[index].querySelector(".bowl-copy");
    p.textContent = "";
    p.classList.add("is-typing");
    stages[index].querySelector(".bowl-board")?.classList.add("is-unrevealed");
    if (reduced.matches) {
      fullyReveal(index); phase = "complete"; running = false; clear(); pending = null; update();
      if (index === stages.length - 1) loadPoll();
    } else {
      schedule(step, 500); update();
    }
  }
  function showAll() {
    stop(); readingAll = true; shell.classList.add("bowl-readall");
    stages.forEach((stage, i) => { stage.hidden = false; fullyReveal(i); });
    phase = "complete"; scrollToChapter(); update(); loadPoll();
  }
  function start() { show(0, true); }
  function activate() {
    if (location.hash !== hash) history.replaceState(null, "", hash);
    start();
  }
  back.addEventListener("click", () => show(index - 1, true));
  next.addEventListener("click", () => show(index + 1, true));
  replay.addEventListener("click", start);
  document.getElementById("bowl-end-replay").addEventListener("click", start);
  pause.addEventListener("click", () => {
    if (running) { stop(); return; }
    if (pending && !readingAll && phase !== "complete") {
      running = true; schedule(pending, remaining); update();
    }
  });
  all.addEventListener("click", () => readingAll ? show(index, true) : showAll());
  tab.addEventListener("click", activate);
  document.querySelectorAll(".nav-btn").forEach(button => {
    if (button === tab) return;
    button.addEventListener("click", () => {
      stop();
      if (location.hash === hash) history.replaceState(null, "", location.pathname + location.search);
    });
  });

  const form = document.getElementById("bowl-poll-form");
  const status = document.getElementById("bowl-poll-status");
  const submit = document.getElementById("bowl-poll-submit");
  const results = document.getElementById("bowl-poll-results");
  const retry = document.getElementById("bowl-poll-retry");
  let pollReady = false, pollBusy = false, voted = false;
  const selected = () => form.querySelector('[name="champion"]:checked')?.value;
  function refreshControls() {
    form.querySelectorAll("input").forEach(input => { input.disabled = pollBusy || voted || !pollReady; });
    submit.disabled = pollBusy || voted || !pollReady || !selected();
  }
  function renderPoll(data) {
    pollReady = true; voted = data.voted === true;
    retry.hidden = true;
    form.hidden = voted;
    results.hidden = !voted;
    if (!voted) { status.textContent = "Pick your champion. Results unlock after your vote."; return; }
    status.textContent = "Prediction recorded. Your compliance has been appreciated.";
    results.replaceChildren();
    const total = data.results.total;
    for (const [key,name] of [["david","David"],["randy","Randy"]]) {
      const count = data.results[key];
      const pct = total ? Math.round(count / total * 100) : 0;
      const line = document.createElement("div"); line.className = "bowl-poll-line";
      const title = document.createElement("div");
      const left = document.createElement("span"); left.textContent = name + (data.picks.champion === key ? " · YOUR PICK" : "");
      const right = document.createElement("span"); right.textContent = pct + "% · " + count + (count === 1 ? " vote" : " votes");
      title.append(left,right);
      const base = document.createElement("div"); base.setAttribute("aria-hidden","true");
      const fill = document.createElement("i"); fill.style.width = pct + "%"; base.append(fill);
      line.append(title,base); results.append(line);
    }
    const note = document.createElement("p"); note.textContent = total + (total === 1 ? " ballot cast." : " ballots cast."); results.append(note);
  }
  async function request(options) {
    const response = await fetch("/api/busch-bowl-poll", {
      credentials: "same-origin", cache: "no-store", signal: AbortSignal.timeout(15000), ...options
    });
    if (!response.ok) throw new Error("Ballot unavailable");
    return response.json();
  }
  function error() {
    status.textContent = "The ballot box is temporarily unavailable. Retry; your ballot counts only once.";
    retry.hidden = false;
  }
  async function loadPoll() {
    if (pollBusy) return;
    pollBusy = true; refreshControls(); status.textContent = "Opening the ballot box…";
    try { renderPoll(await request()); }
    catch { error(); }
    finally { pollBusy = false; refreshControls(); }
  }
  form.addEventListener("change", refreshControls);
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const champion = selected();
    if (!pollReady || pollBusy || voted || !champion) return;
    pollBusy = true; refreshControls(); status.textContent = "Recording your prediction…";
    try { renderPoll(await request({method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({champion})})); }
    catch { error(); }
    finally { pollBusy = false; refreshControls(); }
  });
  retry.addEventListener("click",loadPoll);
  if (location.hash === hash) tab.click();
})();
