# ⚡ EnergyPulse Nordic

A youth-focused energy transition news tracker and live Finnish power grid dashboard designed to make daily energy reporting accessible, trackable, and grounded in physical grid reality.

## Key Features
- **Live Nordic Grid Pulse:** Integrates real-time Finnish electricity production and consumption from **Fingrid Open Data** (Datasets 192 & 193).
- **Automated Daily AI Digest:** Pulls RSS feeds from major European and Finnish outlets (*The Guardian*, *Euractiv*, *Yle News*) via GitHub Actions and translates jargon into 30-second plain-language summaries and "Why It Matters" cards.
- **Transition Momentum Index & Micro-Quiz:** Aggregates daily clean-energy sentiment and generates a zero-signup 3-question comprehension check.
- **Built-In Compliance:** WCAG 2.1 AA high-contrast styling, screen-reader text alternatives, GDPR zero-PII architecture, and strict API rate/cost caps (see `SECURITY.md` and `PRIVACY.md`).

## Quick Deployment (5 Minutes)
1. Upload the contents of this folder to a new GitHub repository (`energypulse-nordic`).
2. In your GitHub repo, go to **Settings → Secrets and variables → Actions** and add:
   - `GEMINI_API_KEY` (from Google AI Studio)
   - `FINGRID_API_KEY` (free developer key from `data.fingrid.fi`)
3. Open the **Actions** tab, select **Daily Energy News Ingestion**, and click **Run workflow**.
4. Deploy `app.py` for free on **Streamlit Community Cloud** (`share.streamlit.io`).

## Local Run
```bash
pip install -r requirements.txt
streamlit run app.py
```
