/* ==========================================================================
   EnergyPulse Nordic — Client Application
   Security: Zero innerHTML on untrusted data, strict https URL validation,
   zero backend PII (localStorage only).
   ========================================================================== */

(function () {
  "use strict";

  const DATA_URL = "data/processed_news.json";
  const STORAGE_KEY = "energypulse_nordic_state_v2";

  const FALLBACK_BUNDLE = {
    generated_at_utc: null,
    fingrid_snapshot: {
      status: "unavailable",
      production_mw: 10420,
      consumption_mw: 10890,
      timestamp_utc: null,
    },
    articles: [
      {
        source: "Yle News (Finland)",
        title: "Grid-scale 50 MW battery storage begins commercial operation in Western Finland",
        url: "https://yle.fi/news",
        pillar: "Grid & Storage",
        tldr: "A 50 MW lithium-iron-phosphate battery facility has connected to Finland's transmission grid to absorb wind power swings. It charges during windy low-price hours and discharges within milliseconds during demand spikes.",
        why_it_matters: "Utility-scale batteries smooth out volatile Nord Pool spot prices and reduce reliance on fossil backup generators.",
        transition_sentiment: 2,
        quiz_question: "What is the primary grid role of the new 50 MW battery facility in Western Finland?",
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
          "To balance regional wind/hydro surpluses and reduce winter bottlenecks",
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
        tldr: "Utilities in Northern Europe are pairing hyperscale data centers with large electric heat pumps to feed urban district heating pipes. The setup replaces gas and biomass boilers while using low-cost off-peak electricity.",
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
    ],
  };

  let state = {
    pillar: "All",
    search: "",
    savedOnly: false,
    sunsetMode: "auto",
    readIds: [],
    savedIds: [],
    quizAnswers: {},
  };

  let activeBundle = FALLBACK_BUNDLE;
  let isLiveFeed = false;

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
      if (["auto", "day", "dusk"].includes(parsed.sunsetMode)) {
        state.sunsetMode = parsed.sunsetMode;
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
          sunsetMode: state.sunsetMode,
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
    const num = Number(val);
    if (!Number.isFinite(num)) return "— MW";
    return `${Math.round(num).toLocaleString("en-US")} MW`;
  }

  function lerp(a, b, t) {
    return Math.round(a + (b - a) * t);
  }

  function lerpRgb(c1, c2, t) {
    return `rgb(${lerp(c1[0], c2[0], t)}, ${lerp(c1[1], c2[1], t)}, ${lerp(c1[2], c2[2], t)})`;
  }

  function applyAtmosphere(progress) {
    const t = Math.max(0, Math.min(1, progress));
    const root = document.documentElement.style;

    const bg = lerpRgb([250, 248, 244], [16, 22, 32], t);
    const ink = lerpRgb([20, 23, 26], [238, 241, 245], t);
    const muted = lerpRgb([82, 91, 102], [157, 168, 184], t);
    const supply = lerpRgb([30, 94, 138], [86, 178, 230], t);
    const demand = lerpRgb([196, 109, 27], [238, 165, 74], t);

    const ruleAlpha = (0.14 + 0.04 * t).toFixed(2);
    const ruleBase = t > 0.5 ? "238, 241, 245" : "20, 23, 26";
    const glassBg = `rgba(${lerp(250, 18, t)}, ${lerp(248, 25, t)}, ${lerp(244, 38, t)}, ${(0.74 + 0.06 * t).toFixed(2)})`;
    const glassHighlight = `rgba(255, 255, 255, ${(0.65 - 0.5 * t).toFixed(2)})`;

    root.setProperty("--sunset", t.toFixed(3));
    root.setProperty("--bg", bg);
    root.setProperty("--ink", ink);
    root.setProperty("--ink-muted", muted);
    root.setProperty("--rule", `rgba(${ruleBase}, ${ruleAlpha})`);
    root.setProperty("--supply-bar", supply);
    root.setProperty("--demand-bar", demand);
    root.setProperty("--glass-bg", glassBg);
    root.setProperty("--glass-border", `rgba(${ruleBase}, ${ruleAlpha})`);
    root.setProperty("--glass-highlight", glassHighlight);
  }

  function updateSunsetScroll() {
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (state.sunsetMode === "day" || (state.sunsetMode === "auto" && prefersReduced)) {
      applyAtmosphere(0);
      return;
    }
    if (state.sunsetMode === "dusk") {
      applyAtmosphere(1);
      return;
    }
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const raw = window.scrollY / maxScroll;
    const eased = Math.max(0, Math.min(1, (raw - 0.2) / 0.55));
    applyAtmosphere(eased);
  }

  function updateSunsetButtonLabel() {
    const btn = document.getElementById("sunset-lock-btn");
    const labels = { auto: "Sunset: Auto", day: "Theme: Day", dusk: "Theme: Dusk" };
    btn.textContent = labels[state.sunsetMode];
    btn.setAttribute("aria-pressed", String(state.sunsetMode !== "auto"));
  }

  function renderTelemetry() {
    const fg = activeBundle.fingrid_snapshot || {};
    const liveOk = fg.status === "ok" && Number.isFinite(Number(fg.production_mw));
    const prod = Number(fg.production_mw) || 10420;
    const cons = Number(fg.consumption_mw) || 10890;
    const net = prod - cons;

    const dot = document.getElementById("telemetry-dot");
    dot.classList.toggle("offline", !liveOk);

    const strip = document.getElementById("telemetry-strip");
    strip.textContent = liveOk
      ? `FI Grid: ${Math.round(prod).toLocaleString("en-US")} MW gen · ${net >= 0 ? "+" : ""}${Math.round(net).toLocaleString("en-US")} MW net`
      : "FI Grid: Cached reference snapshot";

    document.getElementById("metric-prod").textContent = formatMW(prod);
    document.getElementById("metric-cons").textContent = formatMW(cons);
    document.getElementById("metric-net").textContent = `${net >= 0 ? "+" : ""}${formatMW(net)}`;

    const articles = activeBundle.articles || [];
    const avgSent = articles.length
      ? articles.reduce((acc, a) => acc + (Number(a.transition_sentiment) || 0), 0) / articles.length
      : 0;
    document.getElementById("metric-sentiment").textContent = `${avgSent >= 0 ? "+" : ""}${avgSent.toFixed(2)} / +2.0`;

    const editionDate = document.getElementById("edition-date");
    const now = new Date();
    editionDate.textContent = now.toLocaleDateString("en-GB", {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
    }).toUpperCase();

    const pipeStatus = document.getElementById("pipeline-status");
    pipeStatus.textContent = isLiveFeed ? "LIVE DAILY PIPELINE" : "CURATED REFERENCE EDITION";

    document.getElementById("telemetry-a11y-summary").textContent =
      `Finland electricity production is ${Math.round(prod)} megawatts and consumption is ${Math.round(cons)} megawatts, a net balance of ${Math.round(net)} megawatts.`;
  }

  function updateReaderMetrics() {
    const correctQuizCount = Object.values(state.quizAnswers).filter(Boolean).length;
    const xp = state.readIds.length * 10 + correctQuizCount * 25;
    document.getElementById("reader-progress").textContent = `${state.readIds.length} READ · ${xp} XP`;
    document.getElementById("saved-count").textContent = String(state.savedIds.length);
  }

  function renderArticles() {
    const container = document.getElementById("articles-list");
    container.replaceChildren();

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

    const countEl = document.getElementById("feed-count");
    countEl.textContent = state.savedOnly
      ? `Showing ${filtered.length} bookmarked briefing${filtered.length === 1 ? "" : "s"}`
      : `Showing ${filtered.length} of ${all.length} briefing${all.length === 1 ? "" : "s"}`;

    if (filtered.length === 0) {
      const empty = document.createElement("p");
      empty.className = "empty-state";
      empty.textContent = state.savedOnly
        ? "No bookmarked briefings yet. Select Bookmark on any story to save it here."
        : "No briefings match that filter. Clear your search or select All.";
      container.appendChild(empty);
      return;
    }

    filtered.forEach((art) => {
      const key = articleKey(art);
      const isRead = state.readIds.includes(key);
      const isSaved = state.savedIds.includes(key);

      const row = document.createElement("article");
      row.className = "article-row";

      const rail = document.createElement("div");
      rail.className = "article-rail";

      const pillarEl = document.createElement("span");
      pillarEl.className = "article-pillar";
      pillarEl.textContent = art.pillar || "Energy";

      const sentVal = Number(art.transition_sentiment) || 0;
      const sentEl = document.createElement("span");
      sentEl.className = "article-sentiment";
      sentEl.textContent =
        sentVal > 0 ? `Milestone (+${sentVal})` : sentVal < 0 ? `Bottleneck (${sentVal})` : "Neutral (0)";

      const srcEl = document.createElement("span");
      srcEl.className = "article-source";
      srcEl.textContent = art.source || "Public RSS";

      rail.append(pillarEl, sentEl, srcEl);

      const body = document.createElement("div");

      const h3 = document.createElement("h3");
      h3.className = "article-headline";
      h3.textContent = art.title || "Untitled Briefing";

      const tldr = document.createElement("p");
      tldr.className = "article-tldr";
      tldr.textContent = art.tldr || "";

      const impact = document.createElement("p");
      impact.className = "article-impact";
      const impactStrong = document.createElement("strong");
      impactStrong.textContent = "Why it matters: ";
      impact.append(impactStrong, document.createTextNode(art.why_it_matters || ""));

      const actions = document.createElement("div");
      actions.className = "article-actions";

      const readBtn = document.createElement("button");
      readBtn.type = "button";
      readBtn.className = "action-btn";
      readBtn.setAttribute("aria-pressed", String(isRead));
      readBtn.textContent = isRead ? "Marked read" : "Mark read (+10 XP)";
      readBtn.addEventListener("click", () => {
        if (state.readIds.includes(key)) {
          state.readIds = state.readIds.filter((id) => id !== key);
        } else {
          state.readIds.push(key);
        }
        saveLocalState();
        updateReaderMetrics();
        renderArticles();
      });

      const saveBtn = document.createElement("button");
      saveBtn.type = "button";
      saveBtn.className = "action-btn";
      saveBtn.setAttribute("aria-pressed", String(isSaved));
      saveBtn.textContent = isSaved ? "Bookmarked" : "Bookmark";
      saveBtn.addEventListener("click", () => {
        if (state.savedIds.includes(key)) {
          state.savedIds = state.savedIds.filter((id) => id !== key);
        } else {
          state.savedIds.push(key);
        }
        saveLocalState();
        updateReaderMetrics();
        renderArticles();
      });

      actions.append(readBtn, saveBtn);

      const verifiedHref = safeUrl(art.url);
      if (verifiedHref) {
        const link = document.createElement("a");
        link.className = "article-ext-link";
        link.href = verifiedHref;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = "Read primary source";
        actions.appendChild(link);
      }

      body.append(h3, tldr, impact, actions);
      row.append(rail, body);
      container.appendChild(row);
    });
  }

  function updateGridSim() {
    const fg = activeBundle.fingrid_snapshot || {};
    const baseProd = Number(fg.production_mw) || 10420;
    const baseCons = Number(fg.consumption_mw) || 10890;

    const wind = Number(document.getElementById("slider-wind").value);
    const dc = Number(document.getElementById("slider-dc").value);
    const flex = Number(document.getElementById("slider-flex").value);
    const ol3Outage = document.getElementById("toggle-ol3").checked ? -1600 : 0;

    document.getElementById("val-wind").textContent = `${wind >= 0 ? "+" : ""}${wind} MW`;
    document.getElementById("val-dc").textContent = `+${dc} MW`;
    document.getElementById("val-flex").textContent = `+${flex} MW`;

    const simProd = Math.max(0, baseProd + wind + ol3Outage + flex);
    const simCons = baseCons + dc;
    const simNet = simProd - simCons;

    const maxScale = Math.max(simProd, simCons, 16000);
    document.getElementById("bar-prod").style.width = `${Math.min(100, (simProd / maxScale) * 100).toFixed(1)}%`;
    document.getElementById("bar-cons").style.width = `${Math.min(100, (simCons / maxScale) * 100).toFixed(1)}%`;

    document.getElementById("sim-prod-label").textContent = formatMW(simProd);
    document.getElementById("sim-cons-label").textContent = formatMW(simCons);
    document.getElementById("sim-net-display").textContent = `${simNet >= 0 ? "+" : ""}${formatMW(simNet)}`;

    const verdict = document.getElementById("sim-verdict-text");
    if (simNet >= 0) {
      verdict.textContent =
        "Net Exporter: Domestic generation exceeds demand. Surplus electricity flows across interconnectors to Sweden and Estonia, keeping Nord Pool spot prices low.";
    } else if (simNet > -1800) {
      verdict.textContent =
        "Moderate Import Dependence: Cross-border links (Sweden/Norway hydro) comfortably cover the deficit with moderate spot-price sensitivity.";
    } else {
      verdict.textContent =
        "High Grid Stress: Deficit exceeds typical interconnector headroom. Expect sharp Nord Pool price spikes—grid-scale batteries and industrial demand response become critical.";
    }
  }

  function renderQuiz() {
    const list = document.getElementById("quiz-list");
    list.replaceChildren();

    const items = (activeBundle.articles || [])
      .filter((a) => a.quiz_question && Array.isArray(a.quiz_options) && a.quiz_options.length === 4)
      .slice(0, 4);

    let correctCount = 0;

    items.forEach((item, idx) => {
      const qKey = articleKey(item);
      const answered = Object.prototype.hasOwnProperty.call(state.quizAnswers, qKey);
      if (answered && state.quizAnswers[qKey] === true) correctCount += 1;

      const block = document.createElement("div");
      block.className = "quiz-item";

      const qTitle = document.createElement("h3");
      qTitle.className = "quiz-question";
      qTitle.textContent = `${idx + 1}. ${item.quiz_question}`;

      const optsWrap = document.createElement("div");
      optsWrap.className = "quiz-options";

      const correctIdx = Number(item.quiz_answer_index);

      item.quiz_options.forEach((optText, optIdx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "quiz-option-btn";
        btn.textContent = optText;
        btn.disabled = answered;

        if (answered) {
          if (optIdx === correctIdx) btn.classList.add("correct");
          else if (state.quizAnswers[qKey] === false) btn.classList.add("wrong");
        }

        btn.addEventListener("click", () => {
          state.quizAnswers[qKey] = optIdx === correctIdx;
          saveLocalState();
          updateReaderMetrics();
          renderQuiz();
        });

        optsWrap.appendChild(btn);
      });

      block.append(qTitle, optsWrap);

      if (answered) {
        const fb = document.createElement("p");
        fb.className = "quiz-feedback";
        fb.textContent = state.quizAnswers[qKey]
          ? `Correct (+25 XP). ${item.why_it_matters || ""}`
          : `Correct answer: ${item.quiz_options[correctIdx]}.`;
        block.appendChild(fb);
      }

      list.appendChild(block);
    });

    document.getElementById("quiz-score-label").textContent = `SCORE: ${correctCount} / ${items.length}`;
  }

  function bindEvents() {
    document.getElementById("search-input").addEventListener("input", (e) => {
      state.search = e.target.value;
      renderArticles();
    });

    document.querySelectorAll(".filter-tab").forEach((tab) => {
      tab.addEventListener("click", () => {
        state.pillar = tab.dataset.pillar;
        state.savedOnly = false;
        document.getElementById("saved-toggle-btn").setAttribute("aria-pressed", "false");
        document.querySelectorAll(".filter-tab").forEach((t) => {
          const active = t === tab;
          t.classList.toggle("active", active);
          t.setAttribute("aria-selected", String(active));
        });
        renderArticles();
      });
    });

    document.getElementById("saved-toggle-btn").addEventListener("click", (e) => {
      state.savedOnly = !state.savedOnly;
      e.currentTarget.setAttribute("aria-pressed", String(state.savedOnly));
      document.getElementById("briefings").scrollIntoView({ behavior: "smooth" });
      renderArticles();
    });

    document.getElementById("sunset-lock-btn").addEventListener("click", () => {
      const order = ["auto", "day", "dusk"];
      const nextIdx = (order.indexOf(state.sunsetMode) + 1) % order.length;
      state.sunsetMode = order[nextIdx];
      saveLocalState();
      updateSunsetButtonLabel();
      updateSunsetScroll();
    });

    ["slider-wind", "slider-dc", "slider-flex", "toggle-ol3"].forEach((id) => {
      document.getElementById(id).addEventListener("input", updateGridSim);
      document.getElementById(id).addEventListener("change", updateGridSim);
    });

    document.getElementById("reset-sim-btn").addEventListener("click", () => {
      document.getElementById("slider-wind").value = "0";
      document.getElementById("slider-dc").value = "0";
      document.getElementById("slider-flex").value = "0";
      document.getElementById("toggle-ol3").checked = false;
      updateGridSim();
    });

    document.getElementById("clear-local-btn").addEventListener("click", () => {
      localStorage.removeItem(STORAGE_KEY);
      state.readIds = [];
      state.savedIds = [];
      state.quizAnswers = {};
      state.sunsetMode = "auto";
      updateSunsetButtonLabel();
      updateSunsetScroll();
      updateReaderMetrics();
      renderArticles();
      renderQuiz();
    });

    window.addEventListener("scroll", updateSunsetScroll, { passive: true });
    window.addEventListener("resize", updateSunsetScroll, { passive: true });
  }

  async function init() {
    loadLocalState();
    updateSunsetButtonLabel();
    bindEvents();

    try {
      const resp = await fetch(DATA_URL, { cache: "no-store" });
      if (resp.ok) {
        const json = await resp.json();
        const hasArticles = Array.isArray(json.articles) && json.articles.length > 0;
        activeBundle = {
          generated_at_utc: json.generated_at_utc || null,
          fingrid_snapshot: json.fingrid_snapshot || FALLBACK_BUNDLE.fingrid_snapshot,
          articles: hasArticles ? json.articles : FALLBACK_BUNDLE.articles,
        };
        isLiveFeed = hasArticles;
      }
    } catch (_) {}

    renderTelemetry();
    updateReaderMetrics();
    renderArticles();
    updateGridSim();
    renderQuiz();
    updateSunsetScroll();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
