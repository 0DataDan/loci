# LOCI · Visual Exam Prep Engine

**Live App:** [loci-vert-beta.vercel.app](https://loci-vert-beta.vercel.app/)

LOCI turns dense technical study guides, exam outlines, and course transcripts into **interactive, animated visual concept cards**. Instead of plain-text flashcards, every concept is mapped to an animated SVG diagram with interactive controls, spoiler-free knowledge checks, and both **Study Mode** and **Shuffled Test Mode**.

---

## Key Features

- **Custom Visual Deck Compiler (`+ New Deck`):** Paste any certification notes or transcript. LOCI’s serverless compiler extracts testable concepts and maps each one to one of four reusable animated SVG templates:
  1. **Compare** — Side-by-side animated contrast of two rules or concepts.
  2. **Threshold** — Interactive gauge & slider crossing a numeric limit.
  3. **Cycle** — Step-by-step animated workflow or pipeline.
  4. **Decoder** — Clickable token-by-token breakdown of acronyms, codes, or frameworks.
- **Scale-Safe Compilation:** Includes Auto-scaled card depth (preventing padding on short notes), client-side paragraph chunking for long study guides (up to ~96k chars), deduplication, and multi-model Gemini fallback.
- **Pre-Loaded Showcase Decks:**
  - **FAA Part 107 Remote Pilot Exam** — 13 hand-crafted interactive cards spanning all 5 official FAA knowledge areas (Regulations, Airspace, Weather/METARs, Loading & Performance, Operations).
  - **NASA ARSET Earth Observation** — 4 visual cards covering GEO vs. LEO orbits, air quality monitoring, spatial resolution, and infrared bands.
- **Study Mode & Shuffled Test Mode:** Explore diagrams freely in Study Mode, or switch to Test Mode for a randomized exam run with an end-of-session score breakdown.

---

## Security & Privacy Architecture

- **Zero Server Storage:** No database, no accounts, and no tracking cookies. Custom decks and progress stay strictly in the browser's `localStorage` and can be deleted anytime from the Deck Library.
- **XSS Protection:** All AI-generated and user-supplied deck fields are HTML-escaped prior to DOM rendering.
- **API Abuse Protection:** `/api/compile-deck` enforces IP-based rate limiting, production `Origin`/`Referer` validation, and a 100 KB payload cap.
- **HTTP Security Headers:** Deployed with a strict `Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, and `HSTS` via `vercel.json`.

---

## Tech Stack

- **Frontend:** Vanilla ES6+, Vite, custom animated SVG engine (`requestAnimationFrame` with Pause/Play), CSS design tokens (printed flight-manual aesthetic).
- **Backend:** Vercel Serverless Function (`api/compile-deck.js`) calling the Google Gemini API (`gemini-3.1-flash-lite` with automatic fallback chain).

---

## Local Development

```bash
npm install
npm run dev
```

To test the `+ New Deck` AI compiler locally, run with Vercel CLI and set `GEMINI_API_KEY` in a local `.env` file (never committed):

```bash
vercel dev
```

## License

MIT
