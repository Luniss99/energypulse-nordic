# Security & Cost-Control Policy

EnergyPulse Nordic is architected with defense-in-depth and zero-runaway-cost guardrails:

1. **Zero Client-Side API Calls:** Visitors to the Streamlit web app only read the static pre-generated JSON cache (`data/processed_news.json`) cached in memory (`@st.cache_data(ttl=3600)`). Public traffic cannot trigger LLM or external API charges.
2. **Strict Rate & Volume Caps:** `src/pipeline.py` enforces `MAX_ARTICLES_PER_RUN = 12`, `REQUEST_TIMEOUT_SEC = 10`, and `RATE_LIMIT_SLEEP_SEC = 4.5` between LLM requests.
3. **CI/CD Timeout Guard:** The GitHub Actions workflow enforces `timeout-minutes: 5` to prevent hung jobs or infinite loops.
4. **Secret Isolation:** `GEMINI_API_KEY` and `FINGRID_API_KEY` are stored strictly in GitHub Actions Secrets and never committed to source control or exposed to the browser.
