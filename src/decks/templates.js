// =========================================================================
// LOCI — 4 REUSABLE ANIMATED VISUAL TEMPLATES FOR CUSTOM DECKS
// Templates: 'compare' | 'threshold' | 'cycle' | 'decoder'
// =========================================================================

export const SAMPLE_CERT_TITLE = 'CompTIA Network+ Essentials';
export const SAMPLE_CERT_NOTES = `TCP vs UDP: TCP uses a reliable handshake and confirms packet delivery; UDP streams faster with no delivery check (used for video and voice).
Password Length Limit: Enterprise security policy requires a minimum of 12 characters for standard user passwords.
TCP 3-Way Handshake: Step 1 SYN (client requests connection) -> Step 2 SYN-ACK (server acknowledges) -> Step 3 ACK (connection established).
CIDR Notation 192.168.1.0/24: 192.168.1 is the network prefix, .0 is the host start, /24 means 24 network bits (254 usable hosts).`;

function esc(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function wrapLines(text, maxChars = 28, maxLines = 3) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = '';
  for (const w of words) {
    if ((cur + ' ' + w).trim().length <= maxChars) {
      cur = (cur + ' ' + w).trim();
    } else {
      if (cur) lines.push(cur);
      cur = w;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (cur && lines.length < maxLines) lines.push(cur);
  return lines;
}

// =========================================================================
// LOCAL QUICK-COMPILER (Step 1 fallback before Step 2's Gemini API endpoint)
// Parses pasted study notes into the 4 animated visual templates.
// =========================================================================
export function compileNotesLocally(title, rawText) {
  const deckId = 'custom_' + Date.now().toString(36);
  const chunks = rawText
    .split(/\n+/)
    .map(l => l.replace(/^[\-\*\•\d\.\)\s]+/, '').trim())
    .filter(l => l.length > 14);

  const cards = [];
  const usedChunks = chunks.length ? chunks.slice(0, 8) : [rawText.trim()];

  usedChunks.forEach((line, idx) => {
    const cid = `${deckId}_c${idx + 1}`;
    const num = String(idx + 1).padStart(2, '0');
    const colonIdx = line.indexOf(':');
    const heading = colonIdx > 2 && colonIdx < 48 ? line.slice(0, colonIdx).trim() : `Concept ${idx + 1}`;
    const body = colonIdx > 2 && colonIdx < 48 ? line.slice(colonIdx + 1).trim() : line;

    // 1. Detect Cycle (contains "->" or "Step 1")
    if (/->|→|step\s*1/i.test(body)) {
      const steps = body
        .split(/->|→|;/)
        .map(s => s.replace(/^step\s*\d+[:\.\s]*/i, '').trim())
        .filter(Boolean)
        .slice(0, 5);
      const safeSteps = steps.length >= 3 ? steps : ['Start', 'Process', 'Verify'];
      const shortSteps = safeSteps.map((s, i) => ({
        label: s.split(/\s+/).slice(0, 2).join(' ').replace(/[\(\),]/g, '') || `Step ${i + 1}`,
        detail: s
      }));
      cards.push({
        id: cid,
        template: 'cycle',
        shortLabel: `${num} ${heading.slice(0, 14)}`,
        category: `${title} · Process`,
        title: heading,
        challenge: `Follow the animated sequence for ${heading}. Which stage happens first?`,
        takeaway: `${heading}: ${body}`,
        why: 'Visualizing ordered stages in motion helps you recall the exact sequence under exam pressure.',
        correctAnswer: 'a',
        choices: [
          { id: 'a', label: shortSteps[0].label },
          { id: 'b', label: shortSteps[1].label },
          { id: 'c', label: shortSteps[shortSteps.length - 1].label }
        ],
        config: { steps: shortSteps }
      });
      return;
    }

    // 2. Detect Compare (contains "vs" or ";")
    if (/\bvs\.?\b/i.test(heading) || body.includes(';')) {
      const vsParts = heading.split(/\bvs\.?\b/i).map(s => s.trim()).filter(Boolean);
      const bodyParts = body.split(';').map(s => s.trim()).filter(Boolean);
      const leftTitle = vsParts[0] || 'Option A';
      const rightTitle = vsParts[1] || 'Option B';
      const leftDesc = bodyParts[0] || body;
      const rightDesc = bodyParts[1] || 'Contrasting rule or behavior.';
      cards.push({
        id: cid,
        template: 'compare',
        shortLabel: `${num} ${heading.slice(0, 14)}`,
        category: `${title} · Comparison`,
        title: heading,
        challenge: `Compare ${leftTitle} and ${rightTitle} below. Which one matches: "${leftDesc.slice(0, 68)}${leftDesc.length > 68 ? '…' : ''}"?`,
        takeaway: `${heading} — ${body}`,
        why: 'Exams frequently pair two similar terms side by side to test whether you know the exact difference.',
        correctAnswer: 'left',
        choices: [
          { id: 'left', label: leftTitle },
          { id: 'right', label: rightTitle },
          { id: 'both', label: 'Both behave identically' }
        ],
        config: { leftTitle, leftDesc, rightTitle, rightDesc }
      });
      return;
    }

    // 3. Detect Threshold (contains a prominent number + unit)
    const numMatch = body.match(/(\d+(?:\.\d+)?)\s*(ft|feet|miles|sm|days|hours|min|minutes|characters|bits|%|gb|mb|lb|kg|°|deg|\$)/i)
      || body.match(/\$(\d+(?:,\d+)?)/);
    if (numMatch) {
      const rawNum = parseFloat((numMatch[1] || '10').replace(/,/g, ''));
      const unit = numMatch[2] ? ` ${numMatch[2]}` : (numMatch[0].startsWith('$') ? ' USD' : '');
      const maxVal = Math.max(Math.round(rawNum * 2), rawNum + 10);
      const wrongLow = Math.max(1, Math.round(rawNum * 0.5));
      const wrongHigh = Math.round(rawNum * 1.5);
      cards.push({
        id: cid,
        template: 'threshold',
        shortLabel: `${num} ${heading.slice(0, 14)}`,
        category: `${title} · Limit`,
        title: heading,
        challenge: `Watch the gauge cross the rule boundary for ${heading}. What is the required threshold?`,
        takeaway: `${heading}: ${body}`,
        why: 'Numeric thresholds are among the most frequently tested certification questions.',
        correctAnswer: 'exact',
        choices: [
          { id: 'low', label: `${wrongLow}${unit}` },
          { id: 'exact', label: `${rawNum}${unit}` },
          { id: 'high', label: `${wrongHigh}${unit}` }
        ],
        config: {
          limit: rawNum,
          max: maxVal,
          unit: unit.trim(),
          belowLabel: 'Below threshold',
          aboveLabel: 'Meets / exceeds threshold'
        }
      });
      return;
    }

    // 4. Fallback: Interactive Decoder (splits key phrases/tokens)
    const rawParts = body.split(/,|\/|\s-\s/).map(s => s.trim()).filter(Boolean);
    const tokens = (rawParts.length >= 2 ? rawParts : [heading, body]).slice(0, 5).map((part, i) => {
      const words = part.split(/\s+/);
      const code = words[0].slice(0, 12);
      return {
        code,
        critical: i === rawParts.length - 1 || i === 0,
        headline: words.slice(0, 4).join(' '),
        plain: part
      };
    });

    cards.push({
      id: cid,
      template: 'decoder',
      shortLabel: `${num} ${heading.slice(0, 14)}`,
      category: `${title} · Key Concept`,
      title: heading,
      challenge: `Inspect each segment of ${heading} left-to-right. Which part describes the primary rule?`,
      takeaway: `${heading}: ${body}`,
      why: 'Breaking dense notation or definitions into clickable parts makes them easier to recall on exam day.',
      correctAnswer: '0',
      choices: [
        { id: '0', label: tokens[0].headline },
        { id: '1', label: (tokens[1] && tokens[1].headline) || 'Reference metadata only' },
        { id: '2', label: 'Optional — not tested' }
      ],
      config: { tokens }
    });
  });

  return {
    id: deckId,
    label: title.trim(),
    isCustom: true,
    summaryTitle: `${title.trim()} Complete — ${cards.length} of ${cards.length} Mastered`,
    summarySub: 'You’ve worked through every visual card generated from your study notes.',
    cards
  };
}

// =========================================================================
// TEMPLATE RENDERER DISPATCHER
// =========================================================================
export function mountTemplateCard(card, container, ctx) {
  const st = ctx.getCardState(card.id);
  if (card.template === 'compare') mountCompareTemplate(card, st, container, ctx);
  else if (card.template === 'threshold') mountThresholdTemplate(card, st, container, ctx);
  else if (card.template === 'cycle') mountCycleTemplate(card, st, container, ctx);
  else mountDecoderTemplate(card, st, container, ctx);
}

function wireQuiz(card, st, container, ctx) {
  const fb = container.querySelector('.feedback-note');
  function sync() {
    container.querySelectorAll('.choice-btn').forEach(btn => {
      const val = btn.dataset.ans;
      btn.classList.remove('correct', 'wrong');
      if (st.chosen === val) btn.classList.add(val === card.correctAnswer ? 'correct' : 'wrong');
    });
    if (fb) {
      fb.textContent = st.feedback || '';
      fb.className = 'feedback-note ' + (st.feedbackType || '');
    }
  }

  container.querySelectorAll('.choice-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const ans = btn.dataset.ans;
      st.chosen = ans;
      if (ans === card.correctAnswer) {
        st.feedback = `Correct — ${card.takeaway}`;
        st.feedbackType = 'ok';
        ctx.markSolved(card.id);
      } else {
        st.feedback = 'Not quite — check the animated diagram above and try another choice.';
        st.feedbackType = 'err';
      }
      sync();
    });
  });
  sync();
}

function quizHtml(card, fallbackLabel) {
  const label = card.quizPrompt || fallbackLabel;
  return `
    <div class="quiz-section">
      <div class="quiz-row">
        <span class="quiz-label">${esc(label)}</span>
        ${card.choices.map(c => `<button type="button" class="choice-btn" data-ans="${esc(c.id)}">${esc(c.label)}</button>`).join('')}
      </div>
      <span class="feedback-note"></span>
    </div>
  `;
}

// -------------------------------------------------------------------------
// TEMPLATE 1: SIDE-BY-SIDE COMPARE
// -------------------------------------------------------------------------
function mountCompareTemplate(card, st, container, ctx) {
  const cfg = card.config;
  if (!st.side) st.side = 'left';
  const lLines = wrapLines(cfg.leftDesc, 30, 4);
  const rLines = wrapLines(cfg.rightDesc, 30, 4);

  container.innerHTML = `
    <div class="segmented-row cols-2">
      <button type="button" class="seg-btn" data-side="left">${esc(cfg.leftTitle)}</button>
      <button type="button" class="seg-btn" data-side="right">${esc(cfg.rightTitle)}</button>
    </div>

    <div class="diagram-well">
      <button type="button" class="replay-btn tpl-toggle">${ctx.PAUSE_ICON}<span>Pause</span></button>
      <svg viewBox="0 0 660 220" role="img" aria-label="Side-by-side comparison diagram">
        <g id="cmp-left" style="cursor:pointer;">
          <rect x="22" y="22" width="296" height="176" rx="10" fill="#EEF3FC" stroke="#1D4ED8" stroke-width="2" />
          <text x="170" y="52" text-anchor="middle" fill="#1D4ED8" font-family="Newsreader, Georgia, serif" font-size="16" font-weight="600">${esc(cfg.leftTitle)}</text>
          ${lLines.map((ln, i) => `<text x="170" y="${84 + i * 20}" text-anchor="middle" fill="#171715" font-family="Public Sans, sans-serif" font-size="11">${esc(ln)}</text>`).join('')}
          <circle id="cmp-pulse-l" cx="170" cy="172" r="8" fill="none" stroke="#1D4ED8" stroke-width="1.8" />
          <circle cx="170" cy="172" r="4" fill="#1D4ED8" />
        </g>

        <g id="cmp-right" style="cursor:pointer;">
          <rect x="342" y="22" width="296" height="176" rx="10" fill="#FAEEF3" stroke="#B4235B" stroke-width="2" />
          <text x="490" y="52" text-anchor="middle" fill="#B4235B" font-family="Newsreader, Georgia, serif" font-size="16" font-weight="600">${esc(cfg.rightTitle)}</text>
          ${rLines.map((ln, i) => `<text x="490" y="${84 + i * 20}" text-anchor="middle" fill="#171715" font-family="Public Sans, sans-serif" font-size="11">${esc(ln)}</text>`).join('')}
          <circle id="cmp-pulse-r" cx="490" cy="172" r="8" fill="none" stroke="#B4235B" stroke-width="1.8" />
          <circle cx="490" cy="172" r="4" fill="#B4235B" />
        </g>
      </svg>

      <div id="cmp-hud" class="canvas-hud"></div>
    </div>

    ${quizHtml(card, 'Select the matching option:')}
  `;

  const toggleBtn = container.querySelector('.tpl-toggle');
  const leftG = container.querySelector('#cmp-left');
  const rightG = container.querySelector('#cmp-right');
  const pL = container.querySelector('#cmp-pulse-l');
  const pR = container.querySelector('#cmp-pulse-r');
  const hud = container.querySelector('#cmp-hud');

  function syncSide() {
    const isLeft = st.side === 'left';
    container.querySelectorAll('.seg-btn').forEach(b => b.classList.toggle('active', b.dataset.side === st.side));
    leftG.style.opacity = isLeft ? '1' : '0.52';
    rightG.style.opacity = isLeft ? '0.52' : '1';
    hud.innerHTML = isLeft
      ? `<span class="canvas-hud-primary">${esc(cfg.leftTitle)}</span><span class="canvas-hud-sub">${esc(cfg.leftDesc)}</span>`
      : `<span class="canvas-hud-primary">${esc(cfg.rightTitle)}</span><span class="canvas-hud-sub">${esc(cfg.rightDesc)}</span>`;
  }

  const loop = ctx.createLoopAnimation(3200, 400, t => {
    const isLeft = st.side === 'left';
    const r = (6 + t * 18).toFixed(1);
    const op = (1 - t).toFixed(2);
    pL.setAttribute('r', isLeft ? r : '6');
    pL.setAttribute('opacity', isLeft ? op : '0');
    pR.setAttribute('r', !isLeft ? r : '6');
    pR.setAttribute('opacity', !isLeft ? op : '0');
  }, toggleBtn);

  container.querySelectorAll('.seg-btn').forEach(b => b.addEventListener('click', () => { st.side = b.dataset.side; syncSide(); }));
  leftG.addEventListener('click', () => { st.side = 'left'; syncSide(); });
  rightG.addEventListener('click', () => { st.side = 'right'; syncSide(); });
  toggleBtn.addEventListener('click', () => loop.toggle());

  syncSide();
  wireQuiz(card, st, container, ctx);
}

// -------------------------------------------------------------------------
// TEMPLATE 2: THRESHOLD / SLIDER GAUGE
// -------------------------------------------------------------------------
function mountThresholdTemplate(card, st, container, ctx) {
  const cfg = card.config;
  const maxVal = cfg.max || Math.max(cfg.limit * 2, 10);
  const limitX = 40 + (580 * (cfg.limit / maxVal));

  container.innerHTML = `
    <div class="diagram-well" data-no-swipe="true">
      <button type="button" class="replay-btn tpl-toggle">${ctx.PAUSE_ICON}<span>Pause</span></button>
      <svg viewBox="0 0 660 200" role="img" aria-label="Animated numeric threshold gauge">
        <text x="40" y="36" fill="#5B5852" font-family="Public Sans, sans-serif" font-size="10" font-weight="700">RULE THRESHOLD GAUGE</text>

        <!-- Background Track -->
        <rect x="40" y="74" width="580" height="32" rx="8" fill="#FFFFFF" stroke="#DDD8CC" stroke-width="1.4" />
        <rect id="thr-fill" x="40" y="74" width="100" height="32" rx="8" fill="#1D4ED8" fill-opacity="0.78" />

        <!-- Threshold Divider -->
        <line x1="${limitX.toFixed(1)}" y1="54" x2="${limitX.toFixed(1)}" y2="128" stroke="#171715" stroke-width="2.2" stroke-dasharray="5 3" />
        <text x="${limitX.toFixed(1)}" y="146" text-anchor="middle" fill="#171715" font-family="Courier Prime, monospace" font-size="11" font-weight="700">
          Rule Limit
        </text>

        <!-- Moving Indicator Pin -->
        <g id="thr-pin" transform="translate(40, 74)">
          <circle cx="0" cy="16" r="10" fill="#FFFFFF" stroke="#171715" stroke-width="2" />
          <text id="thr-val-txt" x="0" y="-10" text-anchor="middle" fill="#171715" font-family="Courier Prime, monospace" font-size="12" font-weight="700">0</text>
        </g>

        <text x="40" y="178" fill="#5B5852" font-family="Courier Prime, monospace" font-size="10">0 ${esc(cfg.unit)}</text>
        <text x="620" y="178" text-anchor="end" fill="#5B5852" font-family="Courier Prime, monospace" font-size="10">${maxVal} ${esc(cfg.unit)}</text>
      </svg>

      <div id="thr-hud" class="canvas-hud"></div>
    </div>

    <div class="slider-grid" style="grid-template-columns:1fr;" data-no-swipe="true">
      <label class="slider-field">
        <span class="slider-label-row">
          <span>Test Value</span>
          <strong id="thr-slider-lbl" class="mono">0 ${esc(cfg.unit)}</strong>
        </span>
        <input id="thr-slider" type="range" min="0" max="${maxVal}" step="1" value="0" />
      </label>
    </div>

    ${quizHtml(card, 'What is the required rule threshold?')}
  `;

  const toggleBtn = container.querySelector('.tpl-toggle');
  const fillEl = container.querySelector('#thr-fill');
  const pinEl = container.querySelector('#thr-pin');
  const valTxt = container.querySelector('#thr-val-txt');
  const slider = container.querySelector('#thr-slider');
  const sliderLbl = container.querySelector('#thr-slider-lbl');
  const hud = container.querySelector('#thr-hud');

  function renderVal(v) {
    const frac = Math.max(0, Math.min(1, v / maxVal));
    const w = 580 * frac;
    const crossed = v >= cfg.limit;
    fillEl.setAttribute('width', w.toFixed(1));
    fillEl.setAttribute('fill', crossed ? '#1E6B45' : '#1D4ED8');
    pinEl.setAttribute('transform', `translate(${(40 + w).toFixed(1)}, 74)`);
    valTxt.textContent = `${Math.round(v)} ${cfg.unit}`.trim();
    slider.value = String(Math.round(v));
    sliderLbl.textContent = `${Math.round(v)} ${cfg.unit}`.trim();
    hud.innerHTML = crossed
      ? `<span class="canvas-hud-primary" style="color:var(--pine-green);">${esc(cfg.aboveLabel || 'Threshold reached')}</span><span class="canvas-hud-sub">Currently at ${Math.round(v)} ${esc(cfg.unit)}</span>`
      : `<span class="canvas-hud-primary">${esc(cfg.belowLabel || 'Below threshold')}</span><span class="canvas-hud-sub">Currently at ${Math.round(v)} ${esc(cfg.unit)}</span>`;
  }

  const loop = ctx.createLoopAnimation(3600, 1200, t => {
    const p = t < 0.6 ? ctx.easeInOut(t / 0.6) : ctx.easeInOut(1 - (t - 0.6) / 0.4);
    renderVal(p * maxVal);
  }, toggleBtn);

  slider.addEventListener('input', () => { loop.pause(); renderVal(Number(slider.value)); });
  toggleBtn.addEventListener('click', () => loop.toggle());
  wireQuiz(card, st, container, ctx);
}

// -------------------------------------------------------------------------
// TEMPLATE 3: STEP-BY-STEP CYCLE
// -------------------------------------------------------------------------
function mountCycleTemplate(card, st, container, ctx) {
  const steps = card.config.steps || [];
  const count = Math.max(2, steps.length);
  const xs = steps.map((_, i) => 70 + (520 * i) / (count - 1));

  container.innerHTML = `
    <div class="diagram-well">
      <button type="button" class="replay-btn tpl-toggle">${ctx.PAUSE_ICON}<span>Pause</span></button>
      <svg viewBox="0 0 660 190" role="img" aria-label="Animated step-by-step sequence">
        <line x1="70" y1="92" x2="590" y2="92" stroke="#1D4ED8" stroke-width="2.2" stroke-dasharray="6 4" />
        ${steps.map((s, i) => `
          <g class="cyc-node" data-idx="${i}" style="cursor:pointer;">
            <circle cx="${xs[i].toFixed(1)}" cy="92" r="22" fill="#FFFFFF" stroke="#1D4ED8" stroke-width="2" />
            <text x="${xs[i].toFixed(1)}" y="96" text-anchor="middle" fill="#171715" font-family="Courier Prime, monospace" font-size="12" font-weight="700">0${i + 1}</text>
            <text x="${xs[i].toFixed(1)}" y="136" text-anchor="middle" fill="#171715" font-family="Public Sans, sans-serif" font-size="10.5" font-weight="700">${esc(s.label)}</text>
          </g>
        `).join('')}
        <circle id="cyc-beacon" cx="70" cy="92" r="10" fill="#B4235B" stroke="#FFFFFF" stroke-width="2.2" />
      </svg>

      <div id="cyc-hud" class="canvas-hud"></div>
    </div>

    <div class="leg-stepper" style="grid-template-columns:repeat(${count}, minmax(0, 1fr));">
      ${steps.map((s, i) => `
        <button type="button" class="leg-step" data-idx="${i}">
          <span class="leg-step-num mono">0${i + 1}</span>
          <span class="leg-step-name">${esc(s.label)}</span>
        </button>
      `).join('')}
    </div>

    ${quizHtml(card, 'Select the correct stage:')}
  `;

  const toggleBtn = container.querySelector('.tpl-toggle');
  const beacon = container.querySelector('#cyc-beacon');
  const hud = container.querySelector('#cyc-hud');
  const stepBtns = container.querySelectorAll('.leg-step');

  function showStep(idx, frac = 0) {
    const nextIdx = Math.min(count - 1, idx + 1);
    const x = xs[idx] + (xs[nextIdx] - xs[idx]) * frac;
    beacon.setAttribute('cx', x.toFixed(1));
    stepBtns.forEach((b, i) => b.classList.toggle('is-active', i === idx));
    const s = steps[idx];
    hud.innerHTML = `<span class="canvas-hud-primary">Step ${idx + 1}: ${esc(s.label)}</span><span class="canvas-hud-sub">${esc(s.detail)}</span>`;
  }

  const loop = ctx.createLoopAnimation(4800, 900, t => {
    const scaled = t * (count - 1);
    const idx = Math.min(count - 1, Math.floor(scaled));
    const frac = idx < count - 1 ? scaled - idx : 0;
    showStep(idx, frac);
  }, toggleBtn);

  stepBtns.forEach(b => b.addEventListener('click', () => { loop.pause(); showStep(Number(b.dataset.idx), 0); }));
  container.querySelectorAll('.cyc-node').forEach(n => n.addEventListener('click', () => { loop.pause(); showStep(Number(n.dataset.idx), 0); }));
  toggleBtn.addEventListener('click', () => loop.toggle());
  wireQuiz(card, st, container, ctx);
}

// -------------------------------------------------------------------------
// TEMPLATE 4: INTERACTIVE DECODER
// -------------------------------------------------------------------------
function mountDecoderTemplate(card, st, container, ctx) {
  const tokens = card.config.tokens || [];
  if (typeof st.tokIdx !== 'number') st.tokIdx = 0;

  container.innerHTML = `
    <div id="dec-strip" class="teletype-strip" role="group" aria-label="Clickable concept tokens"></div>
    <div id="dec-readout" class="editorial-readout"></div>
    ${quizHtml(card, 'Which part matches the primary rule?')}
  `;

  const strip = container.querySelector('#dec-strip');
  const readout = container.querySelector('#dec-readout');

  function renderTok() {
    strip.innerHTML = tokens.map((tok, i) =>
      `<button type="button" class="metar-token${i === st.tokIdx ? ' active' : ''}" data-idx="${i}">${esc(tok.code)}</button>`
    ).join('');

    strip.querySelectorAll('.metar-token').forEach(b => {
      b.addEventListener('click', () => { st.tokIdx = Number(b.dataset.idx); renderTok(); });
    });

    const tok = tokens[st.tokIdx] || tokens[0];
    readout.className = 'editorial-readout' + (tok.critical ? '' : ' is-reference');
    readout.innerHTML = `
      <div class="focus-card-top">
        <span class="priority-pill ${tok.critical ? 'critical' : 'reference'}">${tok.critical ? 'Key Rule' : 'Detail'}</span>
        <span class="mono" style="font-size:0.74rem;color:var(--ink-secondary);">${st.tokIdx + 1} of ${tokens.length}</span>
      </div>
      <div class="data-mono" style="font-size:0.9rem;font-weight:700;color:var(--chart-blue);">${esc(tok.code)}</div>
      <h3 class="focus-headline">${esc(tok.headline)}</h3>
      <p class="focus-desc">${esc(tok.plain)}</p>
      <div class="metar-step-row">
        <button id="dec-prev" type="button" class="btn btn-subtle" ${st.tokIdx === 0 ? 'disabled' : ''}>← Prev</button>
        <button id="dec-next" type="button" class="btn btn-subtle" ${st.tokIdx === tokens.length - 1 ? 'disabled' : ''}>Next →</button>
      </div>
    `;
    readout.querySelector('#dec-prev').addEventListener('click', () => { if (st.tokIdx > 0) { st.tokIdx -= 1; renderTok(); } });
    readout.querySelector('#dec-next').addEventListener('click', () => { if (st.tokIdx < tokens.length - 1) { st.tokIdx += 1; renderTok(); } });
  }

  renderTok();
  wireQuiz(card, st, container, ctx);
}
