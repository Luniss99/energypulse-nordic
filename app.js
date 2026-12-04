/* ==========================================================================
   The Nordic Energy Daily Report v8
   - Reliable 3D Flip-Book Page Turning
   - Daily Energy Games inspired by Krillion (rare answers),
     FarFlung (far-flung grid/interconnector picks), and Wonderhop (crowd pulse)
   - Strictly XSS-Safe DOM APIs (zero innerHTML on untrusted data)
   ========================================================================== */

(function () {
  "use strict";

  const DATA_URL = "data/processed_news.json";
  const STORAGE_KEY = "energypulse_nordic_v8";
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const REFERENCE_FINGRID = {
    status: "reference",
    production_mw: 10420,
    consumption_mw: 10890,
  };

  const SAMPLE_ARTICLES = [
    {
      source: "Yle News (Finland)",
      title: "Grid-scale battery storage begins commercial operation in Western Finland",
      url: "https://yle.fi/news",
      pillar: "Grid & Storage",
      tldr: "A utility-scale lithium-iron-phosphate battery facility has connected to Finland's transmission grid to absorb wind power swings. It charges during windy low-price hours and discharges within milliseconds during demand peaks.",
      why_it_matters: "Utility-scale batteries smooth out volatile Nord Pool spot prices and reduce reliance on fossil backup generators.",
      transition_sentiment: 2,
      quiz_question: "What is the primary grid role of a utility-scale battery facility in Western Finland?",
      quiz_options: [
        "Stabilizing wind power fluctuations and grid frequency",
        "Replacing nuclear baseload power plants",
        "Generating power directly from Baltic seawater",
        "Exporting coal electricity to Central Europe",
      ],
      quiz_answer_index: 0,
    },
    {
      source: "Euractiv (Energy)",
      title: "Nordic transmission operators map new cross-border interconnectors for 2030",
      url: "https://www.euractiv.com/sections/energy/",
      pillar: "Policy & Geopolitics",
      tldr: "Fingrid and neighboring Nordic operators outlined new high-voltage links to move surplus wind and hydro across borders. The upgrades target winter bottlenecks when cold snaps spike heating demand.",
      why_it_matters: "Stronger cross-border cables protect Finnish households from extreme winter price spikes and improve supply security.",
      transition_sentiment: 1,
      quiz_question: "Why are Nordic grid operators investing in cross-border interconnectors?",
      quiz_options: [
        "To balance regional wind and hydro surpluses and reduce winter bottlenecks",
        "To disconnect Finland from the European power market",
        "To phase out hydroelectric reservoirs by 2030",
        "To eliminate local distribution transformers",
      ],
      quiz_answer_index: 0,
    },
    {
      source: "The Guardian (Energy)",
      title: "Industrial heat pumps capture data center waste heat for Nordic district heating",
      url: "https://www.theguardian.com/environment/energy",
      pillar: "Renewables",
      tldr: "Utilities in Northern Europe are pairing hyperscale data centers with large electric heat pumps to feed urban district heating pipes. The setup replaces fossil boilers while using low-cost off-peak electricity.",
      why_it_matters: "Turning data center waste heat into home heating cuts urban carbon emissions and lowers long-term heating tariffs.",
      transition_sentiment: 2,
      quiz_question: "How do large-scale heat pumps paired with data centers cut emissions?",
      quiz_options: [
        "By recycling server waste heat into district heating networks",
        "By burning natural gas during peak summer hours",
        "By shutting down wind turbines during cold weather",
        "By running servers exclusively on diesel generators",
      ],
      quiz_answer_index: 0,
    },
    {
      source: "Euractiv (Energy)",
      title: "European regulators review small modular reactor licensing timelines for district heat",
      url: "https://www.euractiv.com/sections/energy/",
      pillar: "Nuclear",
      tldr: "Nuclear safety authorities are drafting streamlined licensing frameworks for small modular reactors built for municipal heating. Finnish utilities are among the frontrunners exploring SMR pilots.",
      why_it_matters: "Standardized SMR approvals could provide steady zero-carbon winter heat without competing for scarce biomass.",
      transition_sentiment: 1,
      quiz_question: "What specific application are Finnish utilities exploring for Small Modular Reactors?",
      quiz_options: [
        "Zero-carbon municipal district heating",
        "Powering personal electric scooters",
        "Replacing all solar panels in Southern Europe",
        "Short-term millisecond frequency regulation",
      ],
      quiz_answer_index: 0,
    },
  ];

  // Daily Energy Games inspired by Krillion (rarity depth), FarFlung (far-flung grid picks),
  // and Wonderhop (crowd consensus vs contrarian pick)
  const ENERGY_GAMES = {
    krillion: {
      badge: "KRILLION STYLE · RARITY DEPTH",
      prompt: "Prompt: Name a valid way to balance a grid when wind surges at 02:00. Rarer technical picks sink deeper.",
      options: [
        { label: "Onshore Wind", depth: 8, crowdPct: 48, note: "Obvious pick (48% of players). Only 8m depth—wind itself is the variable source, not the balancer." },
        { label: "Grid Battery (BESS)", depth: 24, crowdPct: 29, note: "Popular flexibility pick (29%). 24m depth—absorbs surplus power in milliseconds." },
        { label: "Thermal District Storage", depth: 58, crowdPct: 15, note: "Strong engineering pick (15%). 58m depth—turns cheap night power into hot water tanks." },
        { label: "Green Hydrogen Electrolysis", depth: 112, crowdPct: 8, note: "Deep cut (8%)! 112m depth—converts surplus renewable power into industrial green H2." },
      ],
    },
    farflung: {
      badge: "FARFLUNG STYLE · FAR-FLUNG GRID CONNECTIONS",
      prompt: "Clue: Which grid zone or link fits a cross-border power trade or storage corridor? Far-flung valid picks score higher.",
      options: [
        { label: "Sweden SE3 / HVDC Link", depth: 15, crowdPct: 44, note: "Close neighbor (44%). +15 pts—direct Nordic hydro/wind trade corridor with Finland." },
        { label: "Estlink / Baltic Ring", depth: 35, crowdPct: 26, note: "Regional sea link (26%). +35 pts—connects Finnish generation to Baltic market pricing." },
        { label: "North Sea Offshore Hub", depth: 75, crowdPct: 19, note: "Far-flung hub (19%). +75 pts—links multi-country offshore wind clusters." },
        { label: "Iberian Solar–Nordic Hydro", depth: 140, crowdPct: 11, note: "Long-haul continental reach (11%)! +140 pts—contrasts high-solar south with hydro/wind north." },
      ],
    },
    wonderhop: {
      badge: "WONDERHOP STYLE · CROWD PULSE",
      prompt: "Survey Question: What do most students blame first when winter electricity spot prices spike in Finland?",
      options: [
        { label: "Calm Wind + Cold Snap", depth: 30, crowdPct: 52, note: "Crowd favorite (52%)! Most players guess low wind paired with freezing heating demand." },
        { label: "Interconnector Outages", depth: 45, crowdPct: 22, note: "Second most common (22%). +45 pts for spotting cross-border transfer limits." },
        { label: "Nuclear Maintenance", depth: 55, crowdPct: 16, note: "Solid third (16%). +55 pts—removing baseload forces pricier marginal generation." },
        { label: "Data Center Load Growth", depth: 70, crowdPct: 10, note: "Contrarian pick (10%)! +70 pts—growing compute demand adds steady baseline draw." },
      ],
    },
  };

  let state = {
    currentPage: 0,
    isTurning: false,
    pillar: "All",
    search: "",
    activeGame: "krillion",
    gamePicks: {},
    readIds: [],
    savedIds: [],
    quizAnswers: {},
  };

  let activeBundle = {
    fingrid_snapshot: REFERENCE_FINGRID,
    articles: SAMPLE_ARTICLES,
  };

  // --- Water Ripple FX ---
  const fx = { canvas: null, ctx: null, ripples: [] };

  function resizeFxCanvas() {
    if (!fx.canvas) return;
    fx.canvas.width = window.innerWidth;
    fx.canvas.height = window.innerHeight;
  }

  function spawnWaterRipple(x, y, maxR = 76) {
    if (reducedMotion || !Number.isFinite(x) || !Number.isFinite(y)) return;
    fx.ripples.push({ x, y, r: 4, maxR, alpha: 0.78, speed: 2.3 });
    fx.ripples.push({ x, y, r: 0, maxR: maxR * 0.65, alpha: 0.5, speed: 1.6 });
  }

  function renderRipples() {
    if (!fx.ctx || !fx.canvas) return;
    const ctx = fx.ctx;
    ctx.clearRect(0, 0, fx.canvas.width, fx.canvas.height);

    for (let i = fx.ripples.length - 1; i >= 0; i--) {
      const rp = fx.ripples[i];
      rp.r += rp.speed;
      rp.alpha *= 0.945;
      if (rp.r >= rp.maxR || rp.alpha < 0.02) {
        fx.ripples.splice(i, 1);
        continue;
      }
      ctx.strokeStyle = `rgba(45, 212, 191, ${rp.alpha.toFixed(3)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  function applyActivePageUI(pageIdx) {
    for (let i = 0; i < 3; i++) {
      const pageEl = document.getElementById(`page-${i}`);
      const isCurrent = i === pageIdx;
      pageEl.hidden = !isCurrent;
      pageEl.classList.toggle("active", isCurrent);
    }

    document.querySelectorAll(".glass-link").forEach((btn) => {
      btn.classList.toggle("active", Number(btn.dataset.goPage) === pageIdx);
    });

    document.getElementById("page-issue-label").textContent = `PAGE ${pageIdx + 1} OF 3`;
    document.getElementById("dock-page-pill").textContent = `PAGE ${pageIdx + 1} / 3`;
  }

  function runAnimOnce(el, className, durationMs, done) {
    if (reducedMotion) {
      done();
      return;
    }
    let finished = false;
    const complete = () => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      el.removeEventListener("animationend", onEnd);
      el.classList.remove(className);
      done();
    };
    const onEnd = (ev) => {
      if (ev.target === el) complete();
    };
    const timer = setTimeout(complete, durationMs + 60);
    el.classList.remove("flip-next-out", "flip-next-in", "flip-prev-out", "flip-prev-in");
    void el.offsetWidth;
    el.addEventListener("animationend", onEnd);
    el.classList.add(className);
  }

  function turnToPage(targetIdx) {
    const next = Math.max(0, Math.min(2, Number(targetIdx)));
    if (next === state.currentPage || state.isTurning) return;
    state.isTurning = true;

    const sheet = document.getElementById("broadsheet-sheet");
    const goingForward = next > state.currentPage;
    const outClass = goingForward ? "flip-next-out" : "flip-prev-out";
    const inClass = goingForward ? "flip-next-in" : "flip-prev-in";

    runAnimOnce(sheet, outClass, 250, () => {
      state.currentPage = next;
      applyActivePageUI(next);
      window.scrollTo({ top: 0, behavior: "instant" });
      runAnimOnce(sheet, inClass, 340, () => {
        state.isTurning = false;
      });
    });
  }

  // --- 50.00 Hz Grid Physics ---
  const physics = {
    baseProd: 10420,
    baseCons: 10890,
    freq: 50.0,
    freqVelocity: 0.0,
    targetFreq: 50.0,
    netMW: -470,
    waveHistory: new Array(120).fill(50.0),
    particles: [],
  };

  function initParticles() {
    physics.particles = [];
    for (let i = 0; i < 36; i++) {
      physics.particles.push({ t: Math.random(), lane: i % 3, speedOffset: 0.8 + Math.random() * 0.4 });
    }
  }

  function loadLocalState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.readIds)) state.readIds = parsed.readIds;
      if (Array.isArray(parsed.savedIds)) state.savedIds = parsed.savedIds;
      if (parsed.quizAnswers && typeof parsed.quizAnswers === "object") state.quizAnswers = parsed.quizAnswers;
      if (parsed.gamePicks && typeof parsed.gamePicks === "object") state.gamePicks = parsed.gamePicks;
    } catch (_) {}
  }

  function saveLocalState() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          readIds: state.readIds,
          savedIds: state.savedIds,
          quizAnswers: state.quizAnswers,
          gamePicks: state.gamePicks,
        })
      );
    } catch (_) {}
  }

  function safeUrl(rawUrl) {
    try {
      const parsed = new URL(String(rawUrl));
      if (parsed.protocol === "https:" || parsed.protocol === "http:") return parsed.href;
    } catch (_) {
      return null;
    }
    return null;
  }

  function articleKey(art) {
    return `${art.source || ""}::${(art.title || "").slice(0, 60)}`;
  }

  function formatMW(val) {
    return `${Math.round(Number(val)).toLocaleString("en-US")} MW`;
  }

  function visualClass(pillar) {
    if (pillar === "Renewables") return "visual-renewables";
    if (pillar === "Grid & Storage") return "visual-grid";
    if (pillar === "Nuclear") return "visual-nuclear";
    return "visual-policy";
  }

  function renderTelemetry() {
    const fg = activeBundle.fingrid_snapshot || REFERENCE_FINGRID;
    const isLive = fg.status === "ok" && Number.isFinite(Number(fg.production_mw));
    physics.baseProd = Number(fg.production_mw) || REFERENCE_FINGRID.production_mw;
    physics.baseCons = Number(fg.consumption_mw) || REFERENCE_FINGRID.consumption_mw;
    const net = physics.baseProd - physics.baseCons;

    document.getElementById("metric-prod").textContent = formatMW(physics.baseProd);
    document.getElementById("metric-cons").textContent = formatMW(physics.baseCons);
    document.getElementById("metric-net").textContent = `${net >= 0 ? "+" : ""}${formatMW(net)}`;
    document.getElementById("telemetry-stamp").textContent = isLive ? "FINGRID LIVE TELEMETRY" : "FINGRID REFERENCE GRID";

    const now = new Date();
    document.getElementById("edition-date").textContent = now
      .toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })
      .toUpperCase();

    document.getElementById("a11y-grid-summary").textContent =
      `Finland electricity generation is ${Math.round(physics.baseProd)} megawatts and consumption is ${Math.round(physics.baseCons)} megawatts.`;
  }

  function totalGamePoints() {
    let pts = 0;
    Object.entries(state.gamePicks).forEach(([modeKey, optIdx]) => {
      const g = ENERGY_GAMES[modeKey];
      if (g && g.options[optIdx]) {
        pts += Math.round(g.options[optIdx].depth / 5);
      }
    });
    return pts;
  }

  function updateXPAndProgress() {
    const total = (activeBundle.articles || []).length;
    const readCount = state.readIds.length;
    const quizCorrect = Object.values(state.quizAnswers).filter(Boolean).length;
    const xp = readCount * 10 + quizCorrect * 25 + totalGamePoints();

    document.getElementById("xp-readout").textContent = `${xp} XP`;
    document.getElementById("saved-count").textContent = String(state.savedIds.length);
    document.getElementById("edition-progress-label").textContent = `${readCount} of ${total} stories read`;
  }

  function buildActionRow(art) {
    const key = articleKey(art);
    const isRead = state.readIds.includes(key);
    const isSaved = state.savedIds.includes(key);

    const row = document.createElement("div");
    row.className = "story-actions";

    const readBtn = document.createElement("button");
    readBtn.type = "button";
    readBtn.className = "paper-btn";
    readBtn.setAttribute("aria-pressed", String(isRead));
    readBtn.textContent = isRead ? "Read (+10 XP)" : "Mark Read";
    readBtn.addEventListener("click", (e) => {
      spawnWaterRipple(e.clientX, e.clientY, 70);
      if (state.readIds.includes(key)) state.readIds = state.readIds.filter((id) => id !== key);
      else state.readIds.push(key);
      saveLocalState();
      updateXPAndProgress();
      renderFrontPage();
      renderClippings();
    });

    const saveBtn = document.createElement("button");
    saveBtn.type = "button";
    saveBtn.className = "paper-btn";
    saveBtn.setAttribute("aria-pressed", String(isSaved));
    saveBtn.textContent = isSaved ? "Clipped" : "Clip";
    saveBtn.addEventListener("click", (e) => {
      spawnWaterRipple(e.clientX, e.clientY, 80);
      if (state.savedIds.includes(key)) state.savedIds = state.savedIds.filter((id) => id !== key);
      else state.savedIds.push(key);
      saveLocalState();
      updateXPAndProgress();
      renderFrontPage();
      renderClippings();
    });

    row.append(readBtn, saveBtn);

    const href = safeUrl(art.url);
    if (href) {
      const link = document.createElement("a");
      link.className = "source-link";
      link.href = href;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = "Source";
      row.appendChild(link);
    }

    return row;
  }

  function renderFrontPage() {
    const leadSlot = document.getElementById("lead-story-slot");
    const addSlot = document.getElementById("additional-stories-slot");
    leadSlot.replaceChildren();
    addSlot.replaceChildren();

    const all = activeBundle.articles || [];
    const q = state.search.trim().toLowerCase();
    const filtered = all.filter((art) => {
      if (state.pillar !== "All" && art.pillar !== state.pillar) return false;
      if (q) {
        const hay = `${art.title || ""} ${art.tldr || ""} ${art.why_it_matters || ""} ${art.source || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (filtered.length === 0) {
      const empty = document.createElement("p");
      empty.className = "lead-body";
      empty.textContent = "No dispatches match that filter. Select All or clear your search.";
      leadSlot.appendChild(empty);
      return;
    }

    const lead = filtered[0];
    const visual = document.createElement("div");
    visual.className = `lead-visual ${visualClass(lead.pillar)}`;

    const vk = document.createElement("span");
    vk.className = "visual-kicker";
    vk.textContent = `${lead.pillar || "Energy"} — ${lead.source || "Public RSS"}`;

    const vs = document.createElement("span");
    vs.className = "visual-stat";
    vs.textContent = Number(lead.transition_sentiment) > 0 ? "CLEAN TRANSITION MILESTONE" : "ENERGY MARKET DISPATCH";

    visual.append(vk, vs);

    const h2 = document.createElement("h2");
    h2.className = "lead-headline";
    h2.textContent = lead.title;

    const sub = document.createElement("p");
    sub.className = "lead-subhead";
    sub.textContent = `REPORTED BY ${lead.source || "EUROPEAN ENERGY PRESS"}`;

    const body = document.createElement("p");
    body.className = "lead-body";
    body.textContent = lead.tldr;

    const why = document.createElement("p");
    why.className = "lead-why";
    const strong = document.createElement("strong");
    strong.textContent = "Why it matters: ";
    why.append(strong, document.createTextNode(lead.why_it_matters || ""));

    leadSlot.append(visual, h2, sub, body, why, buildActionRow(lead));

    const rest = filtered.slice(1);
    if (rest.length === 0) {
      const note = document.createElement("p");
      note.className = "side-body";
      note.textContent = "Showing the single matching dispatch in this section. Select All to browse the full edition.";
      addSlot.appendChild(note);
      return;
    }

    rest.forEach((art) => {
      const item = document.createElement("article");
      item.className = "side-story";

      const thumb = document.createElement("div");
      thumb.className = `side-thumb ${visualClass(art.pillar)}`;
      const tk = document.createElement("span");
      tk.className = "visual-kicker";
      tk.textContent = art.pillar || "Energy";
      thumb.appendChild(tk);

      const sh = document.createElement("h3");
      sh.className = "side-headline";
      sh.textContent = art.title;

      const sb = document.createElement("p");
      sb.className = "side-body";
      sb.textContent = art.tldr;

      item.append(thumb, sh, sb, buildActionRow(art));
      addSlot.appendChild(item);
    });
  }

  // --- Render Krillion / FarFlung / Wonderhop Energy Games ---
  function renderEnergyGame() {
    const stage = document.getElementById("game-stage");
    stage.replaceChildren();

    const modeKey = state.activeGame;
    const game = ENERGY_GAMES[modeKey] || ENERGY_GAMES.krillion;
    const pickedIdx = Object.prototype.hasOwnProperty.call(state.gamePicks, modeKey)
      ? state.gamePicks[modeKey]
      : null;

    const metaTop = document.createElement("div");
    metaTop.className = "game-meta-top";

    const badge = document.createElement("span");
    badge.textContent = game.badge;

    const depthReadout = document.createElement("span");
    const currentDepth = pickedIdx !== null ? game.options[pickedIdx].depth : 0;
    depthReadout.textContent = pickedIdx !== null ? `DEPTH: ${currentDepth}M · CROWD: ${game.options[pickedIdx].crowdPct}%` : "PICK AN ANSWER";

    metaTop.append(badge, depthReadout);

    const promptEl = document.createElement("p");
    promptEl.className = "game-prompt";
    promptEl.textContent = game.prompt;

    const choicesGrid = document.createElement("div");
    choicesGrid.className = "game-choices";

    game.options.forEach((opt, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "game-choice-btn";
      if (pickedIdx === idx) btn.classList.add("picked");
      btn.textContent = `${opt.label} (${opt.depth}m · ${opt.crowdPct}%)`;
      btn.addEventListener("click", (e) => {
        spawnWaterRipple(e.clientX, e.clientY, 75);
        state.gamePicks[modeKey] = idx;
        saveLocalState();
        updateXPAndProgress();
        renderEnergyGame();
      });
      choicesGrid.appendChild(btn);
    });

    stage.append(metaTop, promptEl, choicesGrid);

    if (pickedIdx !== null) {
      const chosen = game.options[pickedIdx];
      const earned = Math.round(chosen.depth / 5);
      const resBox = document.createElement("div");
      resBox.className = "game-result-box";
      const strong = document.createElement("strong");
      strong.textContent = `${chosen.label} — ${chosen.depth}m rarity depth (${chosen.crowdPct}% crowd share, +${earned} XP): `;
      resBox.append(strong, document.createTextNode(chosen.note));
      stage.appendChild(resBox);
    }
  }

  function renderClippings() {
    const slot = document.getElementById("clippings-slot");
    slot.replaceChildren();

    const saved = (activeBundle.articles || []).filter((a) => state.savedIds.includes(articleKey(a)));
    if (saved.length === 0) {
      const p = document.createElement("p");
      p.className = "side-body";
      p.textContent = "No clippings saved yet. Click Clip on any Front Page story to save it here.";
      slot.appendChild(p);
      return;
    }

    saved.forEach((art) => {
      const item = document.createElement("article");
      item.className = "side-story";

      const sh = document.createElement("h3");
      sh.className = "side-headline";
      sh.textContent = art.title;

      const sb = document.createElement("p");
      sb.className = "side-body";
      sb.textContent = art.why_it_matters;

      item.append(sh, sb, buildActionRow(art));
      slot.appendChild(item);
    });
  }

  function renderQuiz() {
    const container = document.getElementById("quiz-stream");
    container.replaceChildren();

    const items = (activeBundle.articles || [])
      .filter((a) => a.quiz_question && Array.isArray(a.quiz_options) && a.quiz_options.length === 4)
      .slice(0, 4);

    let correct = 0;
    items.forEach((item) => {
      const qKey = articleKey(item);
      const answered = Object.prototype.hasOwnProperty.call(state.quizAnswers, qKey);
      if (answered && state.quizAnswers[qKey] === true) correct += 1;

      const row = document.createElement("div");
      row.className = "quiz-row";

      const qText = document.createElement("h3");
      qText.className = "quiz-q";
      qText.textContent = item.quiz_question;

      const grid = document.createElement("div");
      grid.className = "quiz-grid";
      const correctIdx = Number(item.quiz_answer_index);

      item.quiz_options.forEach((opt, optIdx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "quiz-btn";
        btn.textContent = opt;
        btn.disabled = answered;

        if (answered) {
          if (optIdx === correctIdx) btn.classList.add("correct");
          else if (state.quizAnswers[qKey] === false) btn.classList.add("wrong");
        }

        btn.addEventListener("click", (e) => {
          spawnWaterRipple(e.clientX, e.clientY, 75);
          state.quizAnswers[qKey] = optIdx === correctIdx;
          saveLocalState();
          updateXPAndProgress();
          renderQuiz();
        });

        grid.appendChild(btn);
      });

      row.append(qText, grid);
      if (answered) {
        const fb = document.createElement("p");
        fb.className = "quiz-feedback";
        fb.textContent = state.quizAnswers[qKey]
          ? `Correct (+25 XP). ${item.why_it_matters || ""}`
          : `Correct answer: ${item.quiz_options[correctIdx]}.`;
        row.appendChild(fb);
      }

      container.appendChild(row);
    });

    document.getElementById("quiz-tally").textContent = `${correct} / ${items.length} CORRECT`;
  }

  function computePhysicsTargets() {
    const wind = Number(document.getElementById("slider-wind").value);
    const dc = Number(document.getElementById("slider-dc").value);
    const bess = Number(document.getElementById("slider-bess").value);
    const ol3 = document.getElementById("toggle-ol3").checked ? -1600 : 0;

    document.getElementById("val-wind").textContent = `${wind >= 0 ? "+" : ""}${wind} MW`;
    document.getElementById("val-dc").textContent = `+${dc} MW`;
    document.getElementById("val-bess").textContent = `+${bess} MW`;

    const simProd = Math.max(0, physics.baseProd + wind + ol3 + bess);
    const simCons = physics.baseCons + dc;
    physics.netMW = simProd - simCons;
    physics.targetFreq = Math.max(49.1, Math.min(50.9, 50.0 + (physics.netMW / 1000) * 0.11));

    const verdictEl = document.getElementById("physics-verdict");
    if (physics.netMW >= 0) {
      verdictEl.textContent =
        "Surplus generation pushes frequency slightly above 50.00 Hz. Interconnectors export excess electricity toward Sweden and Estonia.";
    } else if (physics.netMW > -1600) {
      verdictEl.textContent =
        "Moderate deficit pulls frequency below 50.00 Hz. Nordic hydro reserves and cross-border HVDC links absorb the shortfall.";
    } else {
      verdictEl.textContent =
        "Severe under-frequency event. Fast Frequency Reserve (FFR) batteries and industrial demand shedding must activate within seconds to stabilize the grid.";
    }
  }

  function drawGridCanvas() {
    const canvas = document.getElementById("grid-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    ctx.strokeStyle = "rgba(237, 245, 240, 0.06)";
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 64) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (let y = 0; y < h; y += 46) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }

    const lanes = [
      { yStart: 75, color: "#10B981", label: "WIND / HYDRO" },
      { yStart: 145, color: "#38BDF8", label: "NUCLEAR BASELOAD" },
      { yStart: 215, color: "#2DD4BF", label: "BATTERY FLEX" },
    ];
    const targetX = w - 95;
    const targetY = 145;

    lanes.forEach((lane) => {
      ctx.strokeStyle = `${lane.color}44`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(95, lane.yStart);
      ctx.bezierCurveTo(w * 0.42, lane.yStart, w * 0.58, targetY, targetX, targetY);
      ctx.stroke();

      ctx.fillStyle = lane.color;
      ctx.beginPath();
      ctx.arc(95, lane.yStart, 7, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#9EB8AA";
      ctx.font = "600 11px 'Montserrat', sans-serif";
      ctx.fillText(lane.label, 20, lane.yStart - 13);
    });

    ctx.fillStyle = "#F59E0B";
    ctx.beginPath();
    ctx.arc(targetX, targetY, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#FDE047";
    ctx.font = "600 11px 'Montserrat', sans-serif";
    ctx.fillText("FI LOAD", targetX - 24, targetY - 17);

    const flowRate = Math.max(0.0025, 0.0065 + (physics.netMW / 5000) * 0.004);
    physics.particles.forEach((p) => {
      p.t = (p.t + flowRate * p.speedOffset) % 1;
      const lane = lanes[p.lane];
      const t = p.t;
      const inv = 1 - t;
      const x =
        inv * inv * inv * 95 +
        3 * inv * inv * t * (w * 0.42) +
        3 * inv * t * t * (w * 0.58) +
        t * t * t * targetX;
      const y =
        inv * inv * inv * lane.yStart +
        3 * inv * inv * t * lane.yStart +
        3 * inv * t * t * targetY +
        t * t * t * targetY;

      ctx.fillStyle = lane.color;
      ctx.beginPath();
      ctx.arc(x, y, 3.2, 0, Math.PI * 2);
      ctx.fill();
    });

    const traceTop = 268;
    const traceMid = 312;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(20, traceMid);
    ctx.lineTo(w - 20, traceMid);
    ctx.stroke();
    ctx.setLineDash([]);

    const traceColor =
      physics.freq < 49.75 ? "#F97316" : physics.freq > 50.1 ? "#10B981" : "#38BDF8";
    ctx.strokeStyle = traceColor;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    physics.waveHistory.forEach((fVal, i) => {
      const px = 20 + (i / (physics.waveHistory.length - 1)) * (w - 40);
      const py = traceMid - (fVal - 50.0) * 70;
      const clampedY = Math.max(traceTop, Math.min(h - 14, py));
      if (i === 0) ctx.moveTo(px, clampedY);
      else ctx.lineTo(px, clampedY);
    });
    ctx.stroke();
  }

  function mainLoop() {
    const force = (physics.targetFreq - physics.freq) * 0.045;
    physics.freqVelocity = (physics.freqVelocity + force) * 0.84;
    physics.freq += physics.freqVelocity;

    physics.waveHistory.push(physics.freq);
    if (physics.waveHistory.length > 120) physics.waveHistory.shift();

    const freqStr = `${physics.freq.toFixed(2)} Hz`;
    document.getElementById("hud-freq").textContent = freqStr;
    document.getElementById("metric-freq").textContent = freqStr;
    document.getElementById("dock-freq-pill").textContent = freqStr;
    document.getElementById("hud-net").textContent = `${physics.netMW >= 0 ? "+" : ""}${Math.round(physics.netMW)} MW`;

    const stateLabel =
      physics.freq >= 49.9 && physics.freq <= 50.1
        ? "Nominal"
        : physics.freq < 49.75
        ? "Under-Freq Alert"
        : physics.freq > 50.1
        ? "Export Surplus"
        : "Import Strain";
    document.getElementById("hud-state").textContent = stateLabel;

    drawGridCanvas();
    renderRipples();
    requestAnimationFrame(mainLoop);
  }

  function bindEvents() {
    document.querySelectorAll("[data-go-page]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        spawnWaterRipple(e.clientX, e.clientY, 70);
        turnToPage(btn.dataset.goPage);
      });
    });

    document.querySelectorAll(".sector-pill").forEach((pill) => {
      pill.addEventListener("click", (e) => {
        spawnWaterRipple(e.clientX, e.clientY, 75);
        state.pillar = pill.dataset.pillar;
        document.querySelectorAll(".sector-pill").forEach((p) => {
          const on = p === pill;
          p.classList.toggle("active", on);
          p.setAttribute("aria-selected", String(on));
        });
        renderFrontPage();
      });
    });

    document.querySelectorAll(".game-mode-btn").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        spawnWaterRipple(e.clientX, e.clientY, 65);
        state.activeGame = btn.dataset.game;
        document.querySelectorAll(".game-mode-btn").forEach((b) => {
          const on = b === btn;
          b.classList.toggle("active", on);
          b.setAttribute("aria-selected", String(on));
        });
        renderEnergyGame();
      });
    });

    document.getElementById("search-input").addEventListener("input", (e) => {
      state.search = e.target.value;
      renderFrontPage();
    });

    ["slider-wind", "slider-dc", "slider-bess"].forEach((id) => {
      document.getElementById(id).addEventListener("input", computePhysicsTargets);
    });

    document.getElementById("toggle-ol3").addEventListener("change", (e) => {
      const rect = e.target.getBoundingClientRect();
      spawnWaterRipple(rect.left + 8, rect.top + 8, 70);
      computePhysicsTargets();
    });

    document.getElementById("reset-physics-btn").addEventListener("click", (e) => {
      spawnWaterRipple(e.clientX, e.clientY, 80);
      document.getElementById("slider-wind").value = "0";
      document.getElementById("slider-dc").value = "0";
      document.getElementById("slider-bess").value = "0";
      document.getElementById("toggle-ol3").checked = false;
      computePhysicsTargets();
    });

    document.getElementById("dock-prev-btn").addEventListener("click", (e) => {
      spawnWaterRipple(e.clientX, e.clientY, 75);
      turnToPage((state.currentPage + 2) % 3);
    });

    document.getElementById("dock-next-btn").addEventListener("click", (e) => {
      spawnWaterRipple(e.clientX, e.clientY, 75);
      turnToPage((state.currentPage + 1) % 3);
    });

    document.getElementById("clear-data-btn").addEventListener("click", (e) => {
      spawnWaterRipple(e.clientX, e.clientY, 80);
      localStorage.removeItem(STORAGE_KEY);
      state.readIds = [];
      state.savedIds = [];
      state.quizAnswers = {};
      state.gamePicks = {};
      updateXPAndProgress();
      renderFrontPage();
      renderClippings();
      renderEnergyGame();
      renderQuiz();
    });

    window.addEventListener("resize", resizeFxCanvas, { passive: true });
  }

  async function init() {
    fx.canvas = document.getElementById("fx-canvas");
    fx.ctx = fx.canvas ? fx.canvas.getContext("2d") : null;
    resizeFxCanvas();

    loadLocalState();
    initParticles();
    bindEvents();

    try {
      const resp = await fetch(DATA_URL, { cache: "no-store" });
      if (resp.ok) {
        const json = await resp.json();
        const hasArts = Array.isArray(json.articles) && json.articles.length > 0;
        const fg = json.fingrid_snapshot && json.fingrid_snapshot.status === "ok"
          ? json.fingrid_snapshot
          : REFERENCE_FINGRID;
        activeBundle = {
          fingrid_snapshot: fg,
          articles: hasArts ? json.articles : SAMPLE_ARTICLES,
        };
      }
    } catch (_) {}

    renderTelemetry();
    updateXPAndProgress();
    renderFrontPage();
    renderEnergyGame();
    renderClippings();
    computePhysicsTargets();
    renderQuiz();
    requestAnimationFrame(mainLoop);
  }

  document.addEventListener("DOMContentLoaded", init);
})();
