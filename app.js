/* ==========================================================================
   EnergyPulse Nordic v4 — Nature-Clean Energy Physics Engine
   FX: Hydro Water Ripples (hover/toggle), Electric Shock Arcs (high-voltage
   clicks), Wind Rushing Gusts (sector/nav transitions) + 50 Hz Grid Inertia.
   Security: Strictly DOM textContent, validated https URLs, zero PII.
   ========================================================================== */

(function () {
  "use strict";

  const DATA_URL = "data/processed_news.json";
  const STORAGE_KEY = "energypulse_nordic_v4";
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
    readIds: [],
    savedIds: [],
    quizAnswers: {},
  };

  let activeBundle = {
    fingrid_snapshot: { status: "unavailable" },
    articles: SAMPLE_ARTICLES,
  };

  // =========================================================================
  // 1. NATURE-ENERGY FX ENGINE (Water Ripples, Electric Shocks, Wind Gusts)
  // =========================================================================
  const fx = {
    canvas: null,
    ctx: null,
    ripples: [],
    bolts: [],
    gusts: [],
  };

  function resizeFxCanvas() {
    if (!fx.canvas) return;
    fx.canvas.width = window.innerWidth;
    fx.canvas.height = window.innerHeight;
  }

  function spawnWaterRipple(x, y, maxR = 78) {
    if (reducedMotion) return;
    // Double concentric hydro ring for authentic water-surface refraction
    fx.ripples.push({ x, y, r: 4, maxR, alpha: 0.72, speed: 2.3 });
    fx.ripples.push({ x, y, r: 0, maxR: maxR * 0.68, alpha: 0.48, speed: 1.65 });
  }

  function spawnElectricShock(x, y, boltsCount = 3) {
    if (reducedMotion) return;
    for (let b = 0; b < boltsCount; b++) {
      const angle = (Math.PI * 2 * b) / boltsCount + (Math.random() - 0.5) * 0.9;
      const length = 65 + Math.random() * 75;
      const segments = 7;
      const points = [{ x, y }];
      for (let i = 1; i <= segments; i++) {
        const t = i / segments;
        const jitter = (1 - Math.abs(t - 0.5) * 1.4) * 24;
        const px = x + Math.cos(angle) * length * t + (Math.random() - 0.5) * jitter;
        const py = y + Math.sin(angle) * length * t + (Math.random() - 0.5) * jitter;
        points.push({ x: px, y: py });
      }
      fx.bolts.push({
        points,
        life: 1.0,
        color: b % 2 === 0 ? "#00F0FF" : "#FDE047",
      });
    }
  }

  function spawnWindGust(count = 16) {
    if (reducedMotion) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    for (let i = 0; i < count; i++) {
      fx.gusts.push({
        x: -180 - Math.random() * 260,
        y: Math.random() * h,
        len: 120 + Math.random() * 220,
        speed: 22 + Math.random() * 20,
        waveAmp: 8 + Math.random() * 14,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.22 + Math.random() * 0.3,
        maxX: w + 320,
      });
    }
  }

  function renderFxFrame() {
    if (fx.ctx && fx.canvas) {
      const ctx = fx.ctx;
      ctx.clearRect(0, 0, fx.canvas.width, fx.canvas.height);

      // Draw Water Ripples
      for (let i = fx.ripples.length - 1; i >= 0; i--) {
        const rp = fx.ripples[i];
        rp.r += rp.speed;
        rp.alpha *= 0.95;
        if (rp.r >= rp.maxR || rp.alpha < 0.02) {
          fx.ripples.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = `rgba(0, 214, 180, ${rp.alpha.toFixed(3)})`;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Draw Electric Shock Bolts
      for (let i = fx.bolts.length - 1; i >= 0; i--) {
        const bolt = fx.bolts[i];
        bolt.life -= 0.07;
        if (bolt.life <= 0) {
          fx.bolts.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.strokeStyle = bolt.color;
        ctx.globalAlpha = bolt.life;
        ctx.lineWidth = 2.2;
        ctx.shadowColor = bolt.color;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        bolt.points.forEach((pt, idx) => {
          if (idx === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        });
        ctx.stroke();
        ctx.restore();
      }

      // Draw Rushing Wind Streamlines
      for (let i = fx.gusts.length - 1; i >= 0; i--) {
        const g = fx.gusts[i];
        g.x += g.speed;
        g.phase += 0.14;
        if (g.x > g.maxX) {
          fx.gusts.splice(i, 1);
          continue;
        }
        const grad = ctx.createLinearGradient(g.x - g.len, g.y, g.x, g.y);
        grad.addColorStop(0, "rgba(56, 189, 248, 0)");
        grad.addColorStop(0.6, `rgba(186, 248, 242, ${g.alpha.toFixed(3)})`);
        grad.addColorStop(1, "rgba(56, 189, 248, 0)");

        ctx.strokeStyle = grad;
        ctx.lineWidth = 2;
        ctx.beginPath();
        const midX = g.x - g.len * 0.5;
        const midY = g.y + Math.sin(g.phase) * g.waveAmp;
        ctx.moveTo(g.x - g.len, g.y);
        ctx.quadraticCurveTo(midX, midY, g.x, g.y);
        ctx.stroke();
      }
    }
  }

  // =========================================================================
  // 2. 50.00 Hz NORDIC GRID INERTIA SIMULATOR
  // =========================================================================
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
      physics.particles.push({
        t: Math.random(),
        lane: i % 3,
        speedOffset: 0.8 + Math.random() * 0.4,
      });
    }
  }

  function loadLocalState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.readIds)) state.readIds = parsed.readIds;
      if (Array.isArray(parsed.savedIds)) state.savedIds = parsed.savedIds;
      if (parsed.quizAnswers && typeof parsed.quizAnswers === "object") {
        state.quizAnswers = parsed.quizAnswers;
      }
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
        })
      );
    } catch (_) {}
  }

  function safeUrl(rawUrl) {
    try {
      const parsed = new URL(String(rawUrl));
      if (parsed.protocol === "https:" || parsed.protocol === "http:") {
        return parsed.href;
      }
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

  function renderHeroAndCounts() {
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
    document.getElementById("edition-stamp").textContent = now
      .toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
      .toUpperCase();

    const arts = activeBundle.articles || [];
    const countBy = (p) => arts.filter((a) => a.pillar === p).length;
    document.getElementById("count-all").textContent = `${arts.length} stories`;
    document.getElementById("count-renewables").textContent = `${countBy("Renewables")} stories`;
    document.getElementById("count-grid").textContent = `${countBy("Grid & Storage")} stories`;
    document.getElementById("count-nuclear").textContent = `${countBy("Nuclear")} stories`;
    document.getElementById("count-policy").textContent = `${countBy("Policy & Geopolitics")} stories`;
  }

  function updateXP() {
    const quizCorrect = Object.values(state.quizAnswers).filter(Boolean).length;
    const xp = state.readIds.length * 10 + quizCorrect * 25;
    document.getElementById("xp-readout").textContent = `${xp} XP`;
    document.getElementById("saved-count").textContent = String(state.savedIds.length);
  }

  function pillarColorClass(pillar) {
    if (pillar === "Renewables") return "color-renewables";
    if (pillar === "Grid & Storage") return "color-grid";
    if (pillar === "Nuclear") return "color-nuclear";
    return "color-policy";
  }

  function triggerWindStreamTransition() {
    spawnWindGust(14);
    const stream = document.getElementById("articles-stream");
    stream.classList.remove("wind-shift");
    void stream.offsetWidth; // restart CSS wind glide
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
      ? `Showing ${filtered.length} saved stories`
      : `Showing ${filtered.length} of ${all.length} energy briefings`;

    if (filtered.length === 0) {
      const msg = document.createElement("p");
      msg.className = "section-desc";
      msg.textContent = state.savedOnly
        ? "No saved stories yet. Bookmark any briefing below to keep it in your reading list."
        : "No briefings match that filter right now. Select Full Grid or clear your search.";
      stream.appendChild(msg);
      return;
    }

    filtered.forEach((art) => {
      const key = articleKey(art);
      const isRead = state.readIds.includes(key);
      const isSaved = state.savedIds.includes(key);

      const row = document.createElement("article");
      row.className = "story-row";

      const metaCol = document.createElement("div");
      metaCol.className = "story-meta-col";

      const secLabel = document.createElement("span");
      secLabel.className = `story-sector-label ${pillarColorClass(art.pillar)}`;
      secLabel.textContent = art.pillar || "Energy";

      const src = document.createElement("span");
      src.className = "story-source";
      src.textContent = art.source || "Public RSS";

      const sentVal = Number(art.transition_sentiment) || 0;
      const sent = document.createElement("span");
      sent.className = "story-sentiment";
      sent.textContent =
        sentVal > 0 ? `Milestone (+${sentVal})` : sentVal < 0 ? `Bottleneck (${sentVal})` : "Neutral (0)";

      metaCol.append(secLabel, src, sent);

      const bodyCol = document.createElement("div");

      const h3 = document.createElement("h3");
      h3.className = "story-title";
      h3.textContent = art.title || "Untitled Energy Briefing";

      const tldr = document.createElement("p");
      tldr.className = "story-summary";
      tldr.textContent = art.tldr || "";

      const impact = document.createElement("p");
      impact.className = "story-impact";
      const label = document.createElement("strong");
      label.textContent = "Why it matters: ";
      impact.append(label, document.createTextNode(art.why_it_matters || ""));

      const actions = document.createElement("div");
      actions.className = "story-actions";

      const readBtn = document.createElement("button");
      readBtn.type = "button";
      readBtn.className = "glass-action-btn";
      readBtn.setAttribute("aria-pressed", String(isRead));
      readBtn.textContent = isRead ? "Read (+10 XP)" : "Mark Read (+10 XP)";
      readBtn.addEventListener("click", (e) => {
        spawnElectricShock(e.clientX, e.clientY, 3);
        if (state.readIds.includes(key)) {
          state.readIds = state.readIds.filter((id) => id !== key);
        } else {
          state.readIds.push(key);
        }
        saveLocalState();
        updateXP();
        renderArticles();
      });

      const saveBtn = document.createElement("button");
      saveBtn.type = "button";
      saveBtn.className = "glass-action-btn";
      saveBtn.setAttribute("aria-pressed", String(isSaved));
      saveBtn.textContent = isSaved ? "Saved" : "Bookmark";
      saveBtn.addEventListener("mouseenter", (e) => spawnWaterRipple(e.clientX, e.clientY, 55));
      saveBtn.addEventListener("click", (e) => {
        spawnWaterRipple(e.clientX, e.clientY, 85);
        if (state.savedIds.includes(key)) {
          state.savedIds = state.savedIds.filter((id) => id !== key);
        } else {
          state.savedIds.push(key);
        }
        saveLocalState();
        updateXP();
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
        link.textContent = "Open primary article";
        actions.appendChild(link);
      }

      bodyCol.append(h3, tldr, impact, actions);
      row.append(metaCol, bodyCol);
      stream.appendChild(row);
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

    ctx.strokeStyle = "rgba(238, 246, 247, 0.06)";
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += 50) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    const lanes = [
      { yStart: 85, color: "#10B981", label: "WIND / HYDRO" },
      { yStart: 165, color: "#4F6BFF", label: "NUCLEAR BASELOAD" },
      { yStart: 245, color: "#00D6B4", label: "BATTERY FLEX" },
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

      ctx.fillStyle = "#93B0B8";
      ctx.font = "600 11px 'JetBrains Mono', monospace";
      ctx.fillText(lane.label, 20, lane.yStart - 14);
    });

    ctx.fillStyle = "#F59E0B";
    ctx.beginPath();
    ctx.arc(targetX, targetY, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#FDE047";
    ctx.font = "600 11px 'JetBrains Mono', monospace";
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
      physics.freq < 49.75 ? "#EA580C" : physics.freq > 50.1 ? "#10B981" : "#00F0FF";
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
    const stiffness = 0.045;
    const damping = 0.84;
    const force = (physics.targetFreq - physics.freq) * stiffness;
    physics.freqVelocity = (physics.freqVelocity + force) * damping;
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
          updateXP();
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
    // Water ripple on hover for all ripple-tagged controls
    document.querySelectorAll('[data-fx="ripple"]').forEach((el) => {
      el.addEventListener("mouseenter", (e) => spawnWaterRipple(e.clientX, e.clientY, 64));
    });

    // Wind rush on navigation links
    document.querySelectorAll('[data-fx="wind"]').forEach((el) => {
      el.addEventListener("click", () => spawnWindGust(12));
    });

    // Sector tiles: hover = water ripple, click = wind gust transition
    document.querySelectorAll(".sector-tile").forEach((tile) => {
      tile.addEventListener("click", (e) => {
        spawnWaterRipple(e.clientX, e.clientY, 95);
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

    document.getElementById("saved-filter-btn").addEventListener("click", (e) => {
      spawnWaterRipple(e.clientX, e.clientY, 80);
      state.savedOnly = !state.savedOnly;
      e.currentTarget.setAttribute("aria-pressed", String(state.savedOnly));
      document.getElementById("briefings").scrollIntoView({ behavior: "smooth" });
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
      spawnWaterRipple(e.clientX, e.clientY, 90);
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
      updateXP();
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

    renderHeroAndCounts();
    updateXP();
    renderArticles();
    computePhysicsTargets();
    renderQuiz();
    requestAnimationFrame(mainLoop);
  }

  document.addEventListener("DOMContentLoaded", init);
})();
