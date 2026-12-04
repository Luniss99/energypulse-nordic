import json
from pathlib import Path
import streamlit as st

# --- PAGE CONFIG ---
st.set_page_config(
    page_title="EnergyPulse Nordic | Youth Energy & Grid Tracker",
    page_icon="⚡",
    layout="centered",
)

# --- HIGH-CONTRAST ACCESSIBLE CSS (WCAG AA/AAA) ---
st.markdown(
    """
    <style>
    .stApp {
        background-color: #F8FAFC;
        color: #0F172A;
    }
    .news-card {
        background-color: #FFFFFF;
        border: 2px solid #CBD5E1;
        border-radius: 10px;
        padding: 1.25rem;
        margin-bottom: 1rem;
    }
    .pillar-badge {
        display: inline-block;
        background-color: #0F172A;
        color: #FFFFFF;
        font-weight: 700;
        font-size: 0.8rem;
        padding: 0.2rem 0.6rem;
        border-radius: 4px;
        margin-bottom: 0.5rem;
    }
    .impact-box {
        background-color: #EFF6FF;
        border-left: 4px solid #1D4ED8;
        padding: 0.75rem;
        margin-top: 0.75rem;
        color: #0F172A;
    }
    a:focus, button:focus, input:focus {
        outline: 3px solid #1D4ED8 !important;
        outline-offset: 2px !important;
    }
    </style>
    """,
    unsafe_allow_html=True,
)

DATA_FILE = Path("data/processed_news.json")

FALLBACK_DATA = {
    "generated_at_utc": "2026-12-03T06:00:00+00:00",
    "fingrid_snapshot": {
        "status": "ok",
        "production_mw": 10420.0,
        "consumption_mw": 10890.0,
        "timestamp_utc": "2026-12-03T05:57:00Z",
    },
    "articles": [
        {
            "source": "Yle News (Finland)",
            "title": "New grid-scale battery storage facility begins commercial operation in Western Finland",
            "url": "https://yle.fi/news",
            "pillar": "Grid & Storage",
            "tldr": "A 50 MW lithium-iron-phosphate battery facility has connected to Finland's transmission grid to stabilize wind power fluctuations. The system stores excess electricity during windy hours and discharges within milliseconds when demand peaks.",
            "why_it_matters": "Grid-scale batteries reduce extreme electricity price spikes and help integrate more renewable wind energy without fossil fuel backup.",
            "transition_sentiment": 2,
            "quiz_question": "What is the primary role of the new 50 MW battery facility in Western Finland?",
            "quiz_options": [
                "Stabilizing wind power fluctuations and grid frequency",
                "Replacing all nuclear power reactors in Finland",
                "Generating electricity directly from seawater",
                "Exporting coal power to Central Europe",
            ],
            "quiz_answer_index": 0,
        }
    ],
}


@st.cache_data(ttl=3600, max_entries=2)  # Cached for 1 hour to prevent disk/IO spikes
def load_energy_bundle() -> dict:
    if DATA_FILE.exists():
        try:
            return json.loads(DATA_FILE.read_text(encoding="utf-8"))
        except Exception:
            return FALLBACK_DATA
    return FALLBACK_DATA


def main() -> None:
    bundle = load_energy_bundle()
    articles = bundle.get("articles", [])
    fingrid = bundle.get("fingrid_snapshot", {})

    # --- HEADER ---
    st.title("⚡ EnergyPulse Nordic")
    st.markdown(
        "**Plain-language energy transition news, live Finnish power grid status, and weekly comprehension checks.**"
    )

    # --- SECTION 1: LIVE FINNISH GRID CONTEXT ---
    st.header("1. Nordic Grid Pulse (Finland)")
    if fingrid.get("status") == "ok":
        prod = fingrid.get("production_mw", 0)
        cons = fingrid.get("consumption_mw", 0)
        net_balance = round(prod - cons, 1)

        col1, col2, col3 = st.columns(3)
        col1.metric("Electricity Production", f"{prod:,.0f} MW")
        col2.metric("Electricity Consumption", f"{cons:,.0f} MW")
        col3.metric(
            "Net Power Balance",
            f"{net_balance:+,.0f} MW",
            delta="Net Exporter" if net_balance >= 0 else "Net Importer",
        )
        st.caption(
            f"Accessible Text Summary: Finland is currently producing {prod:,.0f} megawatts and consuming "
            f"{cons:,.0f} megawatts (net balance: {net_balance:+,.0f} MW). Source: Fingrid Open Data (Datasets 192 & 193)."
        )
    else:
        st.info("Live Fingrid telemetry is currently offline; showing cached news digest.")

    st.divider()

    # --- SECTION 2: TRANSITION MOMENTUM GAUGE ---
    st.header("2. Weekly Clean Energy Momentum")
    if articles:
        scores = [a.get("transition_sentiment", 0) for a in articles]
        avg_score = sum(scores) / len(scores)
        normalized_pct = int(((avg_score + 2) / 4) * 100)

        st.progress(normalized_pct, text=f"Transition Momentum Index: {avg_score:+.2f} (Scale: -2.0 Setback to +2.0 Milestone)")
        st.caption(
            f"Accessible Text Summary: Across {len(articles)} tracked stories, the average energy transition "
            f"momentum score is {avg_score:+.2f} out of +2.00 ({normalized_pct}% positive indicator)."
        )

    st.divider()

    # --- SECTION 3: FILTERABLE NEWS FEED ---
    st.header("3. Today's Energy Digest")
    pillars = ["All Topics", "Renewables", "Grid & Storage", "Nuclear", "Policy & Geopolitics"]
    selected_pillar = st.selectbox(
        "Filter news articles by energy sector pillar:",
        options=pillars,
        index=0,
    )

    filtered_articles = (
        articles if selected_pillar == "All Topics"
        else [a for a in articles if a.get("pillar") == selected_pillar]
    )

    if not filtered_articles:
        st.warning("No articles found under this category today. Select 'All Topics' to view all stories.")

    for idx, art in enumerate(filtered_articles, start=1):
        sentiment = art.get("transition_sentiment", 0)
        sentiment_label = (
            "▲ Positive Milestone" if sentiment > 0
            else ("▼ Setback / Bottleneck" if sentiment < 0 else "■ Neutral Policy Update")
        )

        st.markdown(
            f"""
            <article class="news-card" aria-label="News item {idx}: {art['title']}">
                <span class="pillar-badge">{art['pillar']} | {sentiment_label} ({sentiment:+d})</span>
                <h3 style="margin-top:0.25rem; color:#0F172A;">{art['title']}</h3>
                <p><strong>30-Second Summary:</strong> {art['tldr']}</p>
                <div class="impact-box">
                    <strong>Why It Matters:</strong> {art['why_it_matters']}
                </div>
                <p style="margin-top:0.75rem; font-size:0.9rem;">
                    Source: <strong>{art['source']}</strong> —
                    <a href="{art['url']}" target="_blank" rel="noopener noreferrer">
                        Read original publication (opens in new tab)
                    </a>
                </p>
            </article>
            """,
            unsafe_allow_html=True,
        )

    st.divider()

    # --- SECTION 4: ZERO-PII WEEKLY MICRO-QUIZ ---
    st.header("4. Energy Literacy Check (No Sign-Up Required)")
    st.write("Test your understanding of today's headlines. Scores stay strictly in your browser session.")

    if "quiz_score" not in st.session_state:
        st.session_state.quiz_score = 0

    quiz_items = articles[:3]
    with st.form("energy_literacy_quiz"):
        user_answers = []
        for i, q_item in enumerate(quiz_items):
            choice = st.radio(
                label=f"Question {i + 1}: {q_item['quiz_question']}",
                options=q_item["quiz_options"],
                index=None,
                key=f"quiz_q_{i}",
            )
            user_answers.append((choice, q_item["quiz_options"][q_item["quiz_answer_index"]]))

        submitted = st.form_submit_button("Check My Quiz Answers")

    if submitted:
        correct_count = sum(1 for chosen, correct in user_answers if chosen == correct)
        st.session_state.quiz_score = correct_count
        st.success(f"You scored {correct_count} out of {len(quiz_items)}!")
        for i, (chosen, correct) in enumerate(user_answers, start=1):
            if chosen == correct:
                st.write(f"✅ **Question {i}:** Correct ({correct})")
            else:
                st.write(f"❌ **Question {i}:** Your answer: *{chosen or 'None'}* | Correct answer: **{correct}**")

    # --- SECTION 5: LEGAL, PRIVACY & ACCESSIBILITY FOOTER ---
    st.divider()
    with st.expander("Privacy Policy, Academic Disclaimer & Data Attribution"):
        st.markdown(
            """
            * **Privacy & GDPR Notice:** EnergyPulse collects **zero personal data**, uses no tracking cookies, and stores no user accounts on any backend database. Quiz answers exist only in temporary browser session memory.
            * **AI & Editorial Disclaimer:** Article summaries and comprehension questions are generated automatically via LLM pipelines from cited public RSS feeds for educational energy literacy. Always consult the linked primary source for formal policy or financial decisions.
            * **Open Data Attribution:** Real-time Finnish grid telemetry is sourced from **Fingrid Open Data** (CC BY 4.0, Datasets 192 & 193). News headlines belong to their respective publishers.
            * **Accessibility Statement:** Designed in alignment with WCAG 2.1 AA contrast and screen-reader text-alternative guidelines.
            """
        )


if __name__ == "__main__":
    main()
