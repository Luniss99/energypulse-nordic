/* ==========================================================================
   EnergyPulse Nordic v5 — Earthy Broadsheet + Nature-Energy Physics
   100% Space Grotesk, zero innerHTML on untrusted data, zero PII.
   ========================================================================== */

(function () {
  "use strict";

  const DATA_URL = "data/processed_news.json";
  const STORAGE_KEY = "energypulse_nordic_v5";
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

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

  let state = {
    pillar: "All",
    search: "",
    savedOnly: false,
    paperTone: "moss", // "moss" | "clay"
    readIds: [],
    savedIds: [],
    quizAnswers: {},
  };

  let activeBundle = {
    fingrid_snapshot: { status: "unavailable" },
    articles: SAMPLE_ARTICLES,
  };

  // --- Nature-Energy FX Engine (Water Ripples, Electric Shocks, Wind Gusts) ---
  const fx = { canvas: null, ctx: null, ripples: [], bolts: [], gusts: [] };

  function resizeFxCanvas() {
    if (!fx.canvas) return;
    fx.canvas.width = window.innerWidth;
    fx.canvas.height = window.innerHeight;
  }

  function spawnWaterRipple(x, y, maxR = 76) {
    if (reducedMotion) return;
    fx.ripples.push({ x, y, r: 4, maxR, alpha: 0.72, speed: 2.2 });
    fx.ripples.push({ x, y, r: 0, maxR: maxR * 0.66, alpha: 0.48, speed: 1.6 });
  }

  function spawnElectricShock(x, y, boltsCount = 3) {
    if (reducedMotion) return;
    for (let b = 0; b < boltsCount; b++) {
      const angle = (Math.PI * 2 * b) / boltsCount + (Math.random() - 0.5) * 0.9;
      const length = 65 + Math.random() * 70;
      const segments = 7;
      const points = [{ x, y }];
      for (let i = 1; i <= segments; i++) {
        const t = i / segments;
        const jitter = (1 - Math.abs(t - 0.5) * 1.4) * 24;
        points.push({
          x: x + Math.cos(angle) * length * t + (Math.random() - 0.5) * jitter,
          y: y + Math.sin(angle) * length * t + (Math.random() - 0.5) * jitter,
        });
      }
      fx.bolts.push({
        points,
        life: 1.0,
        color: b % 2 === 0 ? "#0E6B74" : "#CA8A04",
      });
    }
  }

  function spawnWindGust(count = 15) {
    if (reducedMotion) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    for (let i = 0; i < count; i++) {
      fx.gusts.push({
        x: -180 - Math.random() * 240,
        y: Math.random() * h,
        len: 120 + Math.random() * 220,
        speed: 22 + Math.random() * 18,
        waveAmp: 8 + Math.random() * 12,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.24 + Math.random() * 0.26,
        maxX: w + 300,
      });
    }
  }

  function renderFxFrame() {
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
      ctx.strokeStyle = `rgba(14, 107, 116, ${rp.alpha.toFixed(3)})`;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
      ctx.stroke();
    }

    for (let i = fx.bolts.length - 1; i >= 0; i--) {
      const bolt = fx.bolts[i];
      bolt.life -= 0.075;
      if (bolt.life <= 0) {
        fx.bolts.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.strokeStyle = bolt.color;
      ctx.globalAlpha = bolt.life;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      bolt.points.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      });
      ctx.stroke();
      ctx.restore();
    }

    for (let i = fx.gusts.length - 1; i >= 0; i--) {
      const g = fx.gusts[i];
      g.x += g.speed;
      g.phase += 0.14;
      if (g.x > g.maxX) {
        fx.gusts.splice(i, 1);
        continue;
      }
      const grad = ctx.createLinearGradient(g.x - g.len, g.y, g.x, g.y);
      grad.addColorStop(0, "rgba(20, 83, 45, 0)");
      grad.addColorStop(0.6, `rgba(20, 83, 45, ${g.alpha.toFixed(3)})`);
      grad.addColorStop(1, "rgba(20, 83, 45, 0)");

      ctx.strokeStyle = grad;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(g.x - g.len, g.y);
      ctx.quadraticCurveTo(g.x - g.len * 0.5, g.y + Math.sin(g.phase) * g.waveAmp, g.x, g.y);
      ctx.stroke();
    }
  }

  // --- 50.00 Hz Grid Physics ---
  const physics = {
    baseProd: 10000,
    baseCons: 10000,
    freq: 50.0,
    freqVelocity: 0.0,
    targetFreq: 50.0,
    netMW: 0,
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
      if (parsed.paperTone === "clay" || parsed.paperTone === "moss") state.paperTone = parsed.paperTone;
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
          paperTone: state.paperTone,
        })
      );
    } catch (_) {}
  }

  function applyPaperTone() {
    document.body.classList.toggle("tone-clay", state.paperTone === "clay");
    document.getElementById("paper-tone-btn").textContent =
      state.paperTone === "clay" ? "Paper: Clay Press" : "Paper: Moss Press";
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
    const n = Number(val);
    if (!Number.isFinite(n)) return "Awaiting sync";
    return `${Math.round(n).toLocaleString("en-US")} MW`;
  }

  function renderMasthead() {
    const fg = activeBundle.fingrid_snapshot || {};
    const liveOk = fg.status === "ok" && Number.isFinite(Number(fg.production_mw));

    if (liveOk) {
      physics.baseProd = Number(fg.production_mw);
      physics.baseCons = Number(fg.consumption_mw);
      const net = physics.baseProd - physics.baseCons;
      document.getElementById("metric-prod").textContent = formatMW(physics.baseProd);
      document.getElementById("metric-cons").textContent = formatMW(physics.baseCons);
      document.getElementById("metric-net").textContent = `${net >= 0 ? "+" : ""}${formatMW(net)}`;
      document.getElementById("telemetry-stamp").textContent = "FINGRID LIVE TELEMETRY";
      document.getElementById("a11y-grid-summary").textContent =
        `Live Fingrid generation is ${Math.round(physics.baseProd)} megawatts and consumption is ${Math.round(physics.baseCons)} megawatts.`;
    } else {
      document.getElementById("metric-prod").textContent = "Awaiting sync";
      document.getElementById("metric-cons").textContent = "Awaiting sync";
      document.getElementById("metric-net").textContent = "Awaiting sync";
      document.getElementById("telemetry-stamp").textContent = "FINGRID SYNC PENDING";
    }

    const now = new Date();
    document.getElementById("edition-stamp").textContent =
      `HELSINKI EDITION — ${now.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }).toUpperCase()}`;

    const arts = activeBundle.articles || [];
    const countBy = (p) => arts.filter((a) => a.pillar === p).length;
    document.getElementById("count-all").textContent = `${arts.length} stories`;
    document.getElementById("count-renewables").textContent = `${countBy("Renewables")} stories`;
    document.getElementById("count-grid").textContent = `${countBy("Grid & Storage")} stories`;
    document.getElementById("count-nuclear").textContent = `${countBy("Nuclear")} stories`;
    document.getElementById("count-policy").textContent = `${countBy("Policy & Geopolitics")} stories`;
  }

  function updateTrackerMetrics() {
    const total = (activeBundle.articles || []).length;
    const readCount = state.readIds.length;
    const quizCorrect = Object.values(state.quizAnswers).filter(Boolean).length;
    const xp = readCount * 10 + quizCorrect * 25;

    document.getElementById("xp-readout").textContent = `${xp} XP`;
    document.getElementById("saved-count").textContent = String(state.savedIds.length);
    document.getElementById("streak-stamp").textContent = `${readCount} STORIES TRACKED`;

    const pct = total > 0 ? Math.min(100, Math.round((readCount / total) * 100)) : 0;
    document.getElementById("edition-progress-bar").style.width = `${pct}%`;
    document.getElementById("edition-progress-label").textContent =
      `Edition Progress: ${readCount} of ${total} dispatches read (${pct}%)`;

    const rank =
      xp < 30 ? "Junior Correspondent" : xp < 80 ? "Grid Reporter" : xp < 140 ? "Energy Editor" : "Nordic Chief Analyst";
    document.getElementById("edition-rank-label").textContent = `Rank: ${rank}`;
  }

  function kickerClass(pillar) {
    if (pillar === "Renewables") return "kicker-renewables";
    if (pillar === "Grid & Storage") return "kicker-grid";
    if (pillar === "Nuclear") return "kicker-nuclear";
    return "kicker-policy";
  }

  function triggerWindStreamTransition() {
    spawnWindGust(14);
    const stream = document.getElementById("articles-stream");
    stream.classList.remove("wind-shift");
    void stream.offsetWidth;
    stream.classList.add("wind-shift");
  }

  function renderArticles() {
    const stream = document.getElementById("articles-stream");
    stream.replaceChildren();

    const all = activeBundle.articles || [];
    const q = state.search.trim().toLowerCase();

    const filtered = all.filter((art) => {
      if (state.savedOnly && !state.savedIds.includes(articleKey(art))) return false;
      if (state.pillar !== "All" && art.pillar !== state.pillar) return false;
      if (q) {
        const hay = `${art.title || ""} ${art.tldr || ""} ${art.why_it_matters || ""} ${art.source || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    document.getElementById("feed-status").textContent = state.savedOnly
      ? `Showing ${filtered.length} clipped stories`
      : `Showing ${filtered.length} of ${all.length} daily dispatches`;

    if (filtered.length === 0) {
      const msg = document.createElement("p");
      msg.className = "section-desc";
      msg.textContent = state.savedOnly
        ? "No clippings saved yet. Click Clip Story on any dispatch to keep it in your folder."
        : "No dispatches match that filter. Select Front Page or clear your search.";
      stream.appendChild(msg);
      return;
    }

    filtered.forEach((art, idx) => {
      const key = articleKey(art);
      const isRead = state.readIds.includes(key);
      const isSaved = state.savedIds.includes(key);

      const block = document.createElement("article");
      block.className = idx === 0 && !state.savedOnly && state.pillar === "All" && !q ? "dispatch lead-story" : "dispatch";

      const kicker = document.createElement("div");
      kicker.className = "dispatch-kicker";

      const leftKicker = document.createElement("span");
      leftKicker.className = kickerClass(art.pillar);
      leftKicker.textContent = `${art.pillar || "Energy"} — ${art.source || "Public RSS"}`;
      kicker.appendChild(leftKicker);

      if (isRead) {
        const stamp = document.createElement("span");
        stamp.className = "ink-stamp";
        stamp.textContent = "READ";
        kicker.appendChild(stamp);
      }

      const h3 = document.createElement("h3");
      h3.className = "dispatch-title";
      h3.textContent = art.title || "Untitled Energy Dispatch";

      const tldr = document.createElement("p");
      tldr.className = "dispatch-tldr";
      tldr.textContent = art.tldr || "";

      const impact = document.createElement("p");
      impact.className = "dispatch-impact";
      const label = document.createElement("strong");
      label.textContent = "Why it matters: ";
      impact.append(label, document.createTextNode(art.why_it_matters || ""));

      const actions = document.createElement("div");
      actions.className = "dispatch-actions";

      const readBtn = document.createElement("button");
      readBtn.type = "button";
      readBtn.className = "ink-btn";
      readBtn.setAttribute("aria-pressed", String(isRead));
      readBtn.textContent = isRead ? "Stamped Read" : "Stamp Read (+10 XP)";
      readBtn.addEventListener("click", (e) => {
        spawnElectricShock(e.clientX, e.clientY, 3);
        if (state.readIds.includes(key)) {
          state.readIds = state.readIds.filter((id) => id !== key);
        } else {
          state.readIds.push(key);
        }
        saveLocalState();
        updateTrackerMetrics();
        renderArticles();
      });

      const saveBtn = document.createElement("button");
      saveBtn.type = "button";
      saveBtn.className = "ink-btn";
      saveBtn.setAttribute("aria-pressed", String(isSaved));
      saveBtn.textContent = isSaved ? "Clipped" : "Clip Story";
      saveBtn.addEventListener("mouseenter", (e) => spawnWaterRipple(e.clientX, e.clientY, 55));
      saveBtn.addEventListener("click", (e) => {
        spawnWaterRipple(e.clientX, e.clientY, 85);
        if (state.savedIds.includes(key)) {
          state.savedIds = state.savedIds.filter((id) => id !== key);
        } else {
          state.savedIds.push(key);
        }
        saveLocalState();
        updateTrackerMetrics();
        renderArticles();
      });

      actions.append(readBtn, saveBtn);

      const href = safeUrl(art.url);
      if (href) {
        const link = document.createElement("a");
        link.className = "source-link";
        link.href = href;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = "Read full newspaper article";
        actions.appendChild(link);
      }

      const topGroup = document.createElement("div");
      topGroup.append(kicker, h3, tldr, impact);
      block.append(topGroup, actions);
      stream.appendChild(block);
    });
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
        "Severe under-frequency event. Fast Frequency Reserve (FFR) batteries and industrial demand shedding must activate within seconds to stabilize the synchronous grid.";
    }
  }

  function drawGridCanvas() {
    const canvas = document.getElementById("grid-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;

    ctx.clearRect(0, 0, w, h);

    ctx.strokeStyle = "rgba(238, 244, 238, 0.07)";
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 64) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (let y = 0; y < h; y += 50) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }

    const lanes = [
      { yStart: 85, color: "#34D399", label: "WIND / HYDRO" },
      { yStart: 165, color: "#60A5FA", label: "NUCLEAR BASELOAD" },
      { yStart: 245, color: "#2DD4BF", label: "BATTERY FLEX" },
    ];
    const targetX = w - 95;
    const targetY = 165;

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

      ctx.fillStyle = "#A7C4B5";
      ctx.font = "700 11px 'Space Grotesk', sans-serif";
      ctx.fillText(lane.label, 20, lane.yStart - 14);
    });

    ctx.fillStyle = "#F59E0B";
    ctx.beginPath();
    ctx.arc(targetX, targetY, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#FDE047";
    ctx.font = "700 11px 'Space Grotesk', sans-serif";
    ctx.fillText("FI LOAD", targetX - 24, targetY - 18);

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

    const traceTop = 300;
    const traceMid = 345;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(20, traceMid);
    ctx.lineTo(w - 20, traceMid);
    ctx.stroke();
    ctx.setLineDash([]);

    const traceColor =
      physics.freq < 49.75 ? "#F97316" : physics.freq > 50.1 ? "#34D399" : "#38BDF8";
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
    renderFxFrame();
    requestAnimationFrame(mainLoop);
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

        btn.addEventListener("mouseenter", (e) => {
          if (!answered) spawnWaterRipple(e.clientX, e.clientY, 50);
        });

        btn.addEventListener("click", (e) => {
          spawnElectricShock(e.clientX, e.clientY, 4);
          state.quizAnswers[qKey] = optIdx === correctIdx;
          saveLocalState();
          updateTrackerMetrics();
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

  function bindEvents() {
    document.querySelectorAll('[data-fx="ripple"]').forEach((el) => {
      el.addEventListener("mouseenter", (e) => spawnWaterRipple(e.clientX, e.clientY, 62));
    });

    document.querySelectorAll('[data-fx="wind"]').forEach((el) => {
      el.addEventListener("click", () => spawnWindGust(12));
    });

    document.querySelectorAll(".sector-tile").forEach((tile) => {
      tile.addEventListener("click", (e) => {
        spawnWaterRipple(e.clientX, e.clientY, 90);
        state.pillar = tile.dataset.pillar;
        state.savedOnly = false;
        document.getElementById("saved-filter-btn").setAttribute("aria-pressed", "false");
        document.querySelectorAll(".sector-tile").forEach((t) => {
          const on = t === tile;
          t.classList.toggle("active", on);
          t.setAttribute("aria-selected", String(on));
        });
        renderArticles();
        triggerWindStreamTransition();
      });
    });

    document.getElementById("search-input").addEventListener("input", (e) => {
      state.search = e.target.value;
      renderArticles();
    });

    document.getElementById("paper-tone-btn").addEventListener("click", (e) => {
      spawnWaterRipple(e.clientX, e.clientY, 85);
      state.paperTone = state.paperTone === "moss" ? "clay" : "moss";
      saveLocalState();
      applyPaperTone();
    });

    document.getElementById("saved-filter-btn").addEventListener("click", (e) => {
      spawnWaterRipple(e.clientX, e.clientY, 80);
      state.savedOnly = !state.savedOnly;
      e.currentTarget.setAttribute("aria-pressed", String(state.savedOnly));
      document.getElementById("front-page").scrollIntoView({ behavior: "smooth" });
      renderArticles();
      triggerWindStreamTransition();
    });

    ["slider-wind", "slider-dc", "slider-bess"].forEach((id) => {
      document.getElementById(id).addEventListener("input", computePhysicsTargets);
    });

    document.getElementById("toggle-ol3").addEventListener("change", (e) => {
      const rect = e.target.getBoundingClientRect();
      spawnElectricShock(rect.left + 8, rect.top + 8, 5);
      computePhysicsTargets();
    });

    document.getElementById("reset-physics-btn").addEventListener("click", (e) => {
      spawnWaterRipple(e.clientX, e.clientY, 88);
      document.getElementById("slider-wind").value = "0";
      document.getElementById("slider-dc").value = "0";
      document.getElementById("slider-bess").value = "0";
      document.getElementById("toggle-ol3").checked = false;
      computePhysicsTargets();
    });

    document.getElementById("dock-shock-btn").addEventListener("click", (e) => {
      spawnElectricShock(e.clientX, e.clientY, 6);
      document.getElementById("slider-wind").value = "-2400";
      computePhysicsTargets();
      document.getElementById("grid-physics").scrollIntoView({ behavior: "smooth" });
    });

    document.getElementById("dock-wind-btn").addEventListener("click", () => {
      spawnWindGust(22);
    });

    document.getElementById("dock-top-btn").addEventListener("click", () => {
      spawnWindGust(12);
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    document.getElementById("clear-data-btn").addEventListener("click", (e) => {
      spawnWaterRipple(e.clientX, e.clientY, 85);
      localStorage.removeItem(STORAGE_KEY);
      state.readIds = [];
      state.savedIds = [];
      state.quizAnswers = {};
      state.paperTone = "moss";
      applyPaperTone();
      updateTrackerMetrics();
      renderArticles();
      renderQuiz();
    });

    window.addEventListener("resize", resizeFxCanvas, { passive: true });
  }

  async function init() {
    fx.canvas = document.getElementById("fx-canvas");
    fx.ctx = fx.canvas ? fx.canvas.getContext("2d") : null;
    resizeFxCanvas();

    loadLocalState();
    applyPaperTone();
    initParticles();
    bindEvents();

    try {
      const resp = await fetch(DATA_URL, { cache: "no-store" });
      if (resp.ok) {
        const json = await resp.json();
        const hasArts = Array.isArray(json.articles) && json.articles.length > 0;
        activeBundle = {
          fingrid_snapshot: json.fingrid_snapshot || { status: "unavailable" },
          articles: hasArts ? json.articles : SAMPLE_ARTICLES,
        };
      }
    } catch (_) {}

    renderMasthead();
    updateTrackerMetrics();
    renderArticles();
    computePhysicsTargets();
    renderQuiz();
    requestAnimationFrame(mainLoop);
  }

  document.addEventListener("DOMContentLoaded", init);
})();
