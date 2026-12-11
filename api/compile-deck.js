// Vercel Serverless Function — Compiles raw study notes into LOCI visual concept cards
// Requires GEMINI_API_KEY in Vercel Environment Variables.

const MODELS = ['gemini-3.1-flash-lite', 'gemini-3.5-flash-lite', 'gemini-3.6-flash', 'gemini-3.8-flash'];

const SYSTEM_PROMPT = `You are the curriculum compiler for LOCI, a visual certification exam-prep app.
Your job is to read messy raw study notes, course transcripts, or study guides and distill them into UP TO the requested target number of high-value, testable visual concept cards spanning the ENTIRE provided section. NEVER pad, stretch, or repeat concepts just to hit a target number—if the text only contains 2 or 3 genuinely distinct rules, return only those 2 or 3 cards.

CRITICAL RULES:
1. IGNORE conversational filler, transitions, and rhetorical questions (e.g., "As you start working with AI...", "So what are those differences?", "Welcome to module 1"). Extract ONLY real, testable concepts, rules, distinctions, frameworks, limits, and workflows.
2. Choose the BEST visual template for each concept:
   - "compare": Use for two contrasting concepts, terms, or rules (e.g., "AI vs. Machine Learning", "Supervised vs. Unsupervised", "TCP vs. UDP"). Provide concise leftTitle, leftDesc (<= 110 chars), rightTitle, rightDesc (<= 110 chars).
   - "cycle": Use for an ordered process, pipeline, or workflow of 3 to 5 stages (e.g., "Prompt Iteration", "ML Training Loop"). Provide steps: [{ label (1-2 words), detail (<= 90 chars) }].
   - "threshold": Use ONLY when the notes contain a real numeric limit, rule, or cutoff (e.g., "12 characters", "400 ft", "70%"). Provide limit (number), max (number, ~2x limit), unit (short string), belowLabel, aboveLabel.
   - "decoder": Use ONLY for structured acronyms, frameworks, formulas, or multi-part concepts (e.g., "PARTS Prompt Framework", "RAG Architecture"). NEVER split normal prose sentences into random words. Each token must be a real term/acronym (code <= 12 chars), headline (<= 40 chars), plain (<= 130 chars), critical (boolean). IMPORTANT: If a decoder card represents an acronym (e.g., ACT, PARTS, SMART), you MUST include a token for EVERY letter of the acronym.
3. Write a genuine exam-style question (challenge) and a concise quizPrompt (<= 75 chars).
4. Provide exactly 3 choices with ids "a", "b", "c". Vary which id is correctAnswer ("a", "b", or "c") across the deck—do NOT always make "a" correct. Make wrong choices plausible, not silly.
5. Keep shortLabel concise (e.g., "01 AI vs ML", "02 Prompting") so it fits cleanly in a navigation pill.
6. Return ONLY valid JSON matching the requested schema—no markdown fences, no commentary.`;

function extractJsonObject(text) {
  const s = String(text || '').trim();
  const start = s.indexOf('{');
  const end = s.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) {
    throw new Error('Response did not contain valid JSON.');
  }
  return JSON.parse(s.slice(start, end + 1));
}

function sanitizeDeck(raw, fallbackTitle) {
  const deckId = 'custom_' + Date.now().toString(36);
  const title = (raw.title || fallbackTitle || 'Custom Study Deck').trim().slice(0, 60);
  const rawCards = Array.isArray(raw.cards) ? raw.cards : [];

  const cards = rawCards.slice(0, 16).map((c, idx) => {
    const cid = `${deckId}_c${idx + 1}`;
    const num = String(idx + 1).padStart(2, '0');
    const tpl = ['compare', 'threshold', 'cycle', 'decoder'].includes(c.template) ? c.template : 'compare';

    const choices = Array.isArray(c.choices) && c.choices.length >= 2
      ? c.choices.slice(0, 4).map((ch, i) => ({
          id: String(ch.id || ['a', 'b', 'c', 'd'][i]),
          label: String(ch.label || `Option ${i + 1}`).trim()
        }))
      : [
          { id: 'a', label: 'Option A' },
          { id: 'b', label: 'Option B' },
          { id: 'c', label: 'Option C' }
        ];

    const validIds = new Set(choices.map(ch => ch.id));
    const correctAnswer = validIds.has(String(c.correctAnswer)) ? String(c.correctAnswer) : choices[0].id;

    let config = c.config || {};
    if (tpl === 'compare') {
      config = {
        leftTitle: String(config.leftTitle || 'Concept A').slice(0, 32),
        leftDesc: String(config.leftDesc || '').slice(0, 140),
        rightTitle: String(config.rightTitle || 'Concept B').slice(0, 32),
        rightDesc: String(config.rightDesc || '').slice(0, 140)
      };
    } else if (tpl === 'threshold') {
      const limit = Number(config.limit) || 10;
      const max = Number(config.max) > limit ? Number(config.max) : Math.max(limit * 2, limit + 10);
      config = {
        limit,
        max,
        unit: String(config.unit || '').slice(0, 16),
        belowLabel: String(config.belowLabel || 'Below threshold').slice(0, 48),
        aboveLabel: String(config.aboveLabel || 'Meets threshold').slice(0, 48)
      };
    } else if (tpl === 'cycle') {
      const steps = Array.isArray(config.steps) && config.steps.length >= 2
        ? config.steps.slice(0, 5).map((s, i) => ({
            label: String(s.label || `Step ${i + 1}`).slice(0, 18),
            detail: String(s.detail || '').slice(0, 110)
          }))
        : [
            { label: 'Step 1', detail: 'Initial stage' },
            { label: 'Step 2', detail: 'Core action' },
            { label: 'Step 3', detail: 'Final result' }
          ];
      config = { steps };
    } else {
      const tokens = Array.isArray(config.tokens) && config.tokens.length >= 2
        ? config.tokens.slice(0, 6).map((t, i) => ({
            code: String(t.code || `Part ${i + 1}`).slice(0, 14),
            critical: Boolean(t.critical),
            headline: String(t.headline || `Part ${i + 1}`).slice(0, 48),
            plain: String(t.plain || '').slice(0, 160)
          }))
        : [
            { code: 'Core', critical: true, headline: 'Key Concept', plain: String(c.takeaway || '') }
          ];
      config = { tokens };
    }

    const rawShort = String(c.shortLabel || c.title || `Concept ${idx + 1}`).replace(/^\d+\s*/, '').trim();
    const cleanShort = rawShort.length <= 20 ? rawShort : rawShort.slice(0, 20).replace(/\s+\S*$/, '').trim();

    return {
      id: cid,
      template: tpl,
      shortLabel: `${num} ${cleanShort}`,
      category: String(c.category || title).slice(0, 42),
      title: String(c.title || `Concept ${idx + 1}`).slice(0, 72),
      challenge: String(c.challenge || 'Inspect the diagram below and choose the best answer.').slice(0, 220),
      quizPrompt: String(c.quizPrompt || 'Choose the best answer:').slice(0, 90),
      takeaway: String(c.takeaway || '').slice(0, 260),
      why: String(c.why || 'Understanding this concept helps you apply the rule accurately on exam day.').slice(0, 260),
      correctAnswer,
      choices,
      config
    };
  });

  return {
    id: deckId,
    label: title,
    isCustom: true,
    summaryTitle: `${title} Complete — ${cards.length} of ${cards.length} Mastered`,
    summarySub: 'You’ve worked through every visual concept compiled from your study notes.',
    cards
  };
}


// In-memory per-instance rate limiter & origin guard
const RATE_SHORT = new Map(); // max 12 req / 60s per IP
const RATE_LONG = new Map();  // max 45 req / 1h per IP
const MAX_BODY_CHARS = 100000;

function getClientIp(req) {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) return fwd.split(',')[0].trim();
  return req.socket?.remoteAddress || 'unknown';
}

function checkBucket(map, ip, maxReqs, windowMs) {
  const now = Date.now();
  const recent = (map.get(ip) || []).filter(ts => now - ts < windowMs);
  if (recent.length >= maxReqs) {
    map.set(ip, recent);
    return false;
  }
  recent.push(now);
  map.set(ip, recent);
  if (map.size > 1000) {
    const oldestKey = map.keys().next().value;
    map.delete(oldestKey);
  }
  return true;
}

function checkRateLimit(req) {
  const ip = getClientIp(req);
  const okShort = checkBucket(RATE_SHORT, ip, 12, 60 * 1000);
  const okLong = checkBucket(RATE_LONG, ip, 45, 60 * 60 * 1000);
  return okShort && okLong;
}

function isAllowedOrigin(req) {
  const host = (req.headers.host || '').toLowerCase();
  const origin = req.headers.origin || '';
  const referer = req.headers.referer || '';
  const sourceUrl = origin || referer;

  if (!sourceUrl) {
    // Allow local dev tools without Origin; require Origin/Referer in production
    return process.env.VERCEL_ENV !== 'production';
  }
  try {
    const parsed = new URL(sourceUrl);
    const srcHost = parsed.host.toLowerCase();
    if (srcHost === host) return true;
    if (srcHost.startsWith('localhost:') || srcHost.startsWith('127.0.0.1:')) return true;
    if (srcHost.endsWith('.vercel.app') && srcHost.includes('loci')) return true;
    const extra = (process.env.ALLOWED_ORIGINS || '')
      .split(',')
      .map(s => s.trim().toLowerCase())
      .filter(Boolean);
    return extra.includes(srcHost);
  } catch {
    return false;
  }
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  if (!isAllowedOrigin(req)) {
    return res.status(403).json({ error: 'Forbidden origin.' });
  }

  if (!checkRateLimit(req)) {
    res.setHeader('Retry-After', '60');
    return res.status(429).json({ error: 'Rate limit reached. Please wait a minute before generating more cards.' });
  }

  const contentLength = Number(req.headers['content-length'] || 0);
  if (contentLength > MAX_BODY_CHARS) {
    return res.status(413).json({ error: 'Request payload is too large. Please paste smaller sections.' });
  }


  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    return res.status(503).json({
      error: 'AI compiler is not configured yet. Add GEMINI_API_KEY in Vercel Environment Variables and redeploy.'
    });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const title = String(body.title || '').trim();
    const notes = String(body.notes || '').trim();

    if (!title || notes.length < 30) {
      return res.status(400).json({ error: 'Please provide a deck title and at least a paragraph of study notes.' });
    }

    const targetCount = Math.max(1, Math.min(16, Number(body.targetCount) || 8));
    const sectionIndex = Number(body.sectionIndex) || 1;
    const totalSections = Number(body.totalSections) || 1;
    const existingTitles = Array.isArray(body.existingTitles)
      ? body.existingTitles.map(t => String(t).trim()).filter(Boolean).slice(0, 24)
      : [];
    const trimmedNotes = notes.slice(0, 28000);
    const sectionNote = totalSections > 1
      ? `\nSection: ${sectionIndex} of ${totalSections} (extract only NEW concepts from this section).`
      : '';
    const avoidNote = existingTitles.length
      ? `\nAlready covered in earlier sections (DO NOT repeat these): ${existingTitles.join('; ')}.`
      : '';

    const userPrompt = `Deck Title: ${title}
Target Card Count: Generate up to ${targetCount} distinct cards (fewer if the notes are brief—never pad or repeat).${sectionNote}${avoidNote}

Study Notes / Transcript:
"""
${trimmedNotes}
"""

Return a JSON object with this exact shape:
{
  "title": "${title}",
  "cards": [
    {
      "template": "compare" | "cycle" | "threshold" | "decoder",
      "shortLabel": "short 2-3 word label",
      "category": "Topic · Subtopic",
      "title": "Clear Concept Title",
      "challenge": "Engaging visual exam question referencing the diagram below",
      "quizPrompt": "Short prompt right next to the answer buttons",
      "takeaway": "One crisp, memorable sentence stating the key exam rule",
      "why": "One sentence explaining why this matters in practice",
      "correctAnswer": "a" | "b" | "c",
      "choices": [
        { "id": "a", "label": "Concise choice" },
        { "id": "b", "label": "Concise choice" },
        { "id": "c", "label": "Concise choice" }
      ],
      "config": {
        // If template === "compare": { "leftTitle", "leftDesc", "rightTitle", "rightDesc" }
        // If template === "cycle": { "steps": [{ "label", "detail" }] } (3-5 steps)
        // If template === "threshold": { "limit": number, "max": number, "unit": string, "belowLabel": string, "aboveLabel": string }
        // If template === "decoder": { "tokens": [{ "code", "critical": boolean, "headline", "plain" }] } (3-5 real terms)
      }
    }
  ]
}`;

    let rawText = null;
    const errors = [];

    for (const model of MODELS) {
      try {
        const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
        const upstream = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': apiKey
          },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
            contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
            generationConfig: {
              responseMimeType: 'application/json'
            }
          }),
          signal: AbortSignal.timeout(25000)
        });

        if (upstream.ok) {
          const data = await upstream.json();
          rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || null;
          if (rawText) break;
          errors.push(`${model}: empty response`);
        } else {
          const errBody = await upstream.json().catch(() => ({}));
          const msg = errBody?.error?.message || `HTTP ${upstream.status}`;
          errors.push(`${model}: ${msg}`);
        }
      } catch (e) {
        errors.push(`${model}: ${e.message}`);
      }
    }

    if (!rawText) {
      return res.status(502).json({ error: `AI compiler error — ${errors.join(' | ')}` });
    }

    const parsed = extractJsonObject(rawText);
    const deck = sanitizeDeck(parsed, title);

    if (!deck.cards.length) {
      return res.status(422).json({ error: 'Could not find enough testable concepts in those notes. Try pasting more content.' });
    }

    return res.status(200).json({ deck });
  } catch (err) {
    console.error('compile-deck failed:', err);
    return res.status(500).json({ error: `Failed to compile notes: ${err.message}` });
  }
}
