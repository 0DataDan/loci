export const ARSET_DECK = {
  id: 'arset',
  label: 'NASA ARSET',
  summaryTitle: 'NASA ARSET Starter Complete — 4 of 4 Mastered',
  summarySub: 'You’ve worked through Satellite Orbits, Air Column vs. Ground Sensors, Resolution Trade-Offs, and Infrared Imaging.',
  cards: [
    {
      id: 'orbits',
      shortLabel: '01 Orbits',
      category: 'Satellite Orbits · Earth Observation',
      title: 'Geostationary (GEO) vs. Low Earth Orbit (LEO)',
      challenge: 'Watch how both satellites view Earth. If a wildfire is spreading fast and you need updates every 5–10 minutes, which orbit do you rely on?',
      takeaway: 'GEO satellites hover fixed above one hemisphere to deliver rapid 5–15 minute updates; LEO satellites orbit close to Earth for much sharper detail, but only pass over the same spot once or twice a day.',
      why: 'Emergency responders pair both orbits: GEO tracks how fast a wildfire plume or storm moves in real time, while LEO captures sharp close-up maps of the burn perimeter.'
    },
    {
      id: 'column',
      shortLabel: '02 Air Column',
      category: 'Air Quality · Remote Sensing',
      title: 'Satellite View vs. Ground Air Monitors',
      challenge: 'A wildfire smoke plume is drifting 2 miles high while street-level air is still clear. Why does the satellite report heavy smoke when the neighborhood sensor reads clean?',
      takeaway: 'Satellites measure the entire vertical column of air from space to the ground, while street-level monitors only sample the surface air people actually breathe.',
      why: 'In NASA ARSET air-quality monitoring, satellite Aerosol Optical Depth (AOD) must be combined with vertical profile models and ground stations to know whether smoke is overhead or at nose level.'
    },
    {
      id: 'resolution',
      shortLabel: '03 Resolution',
      category: 'Sensor Design · Trade-Offs',
      title: 'Sharp Detail vs. Revisit Speed',
      challenge: 'Watch the pixel grid shift from sharp (10 m) to coarse (1 km), or drag the slider. What usually happens when a satellite zooms in for much sharper detail?',
      takeaway: 'Zooming in for sharper spatial resolution narrows the satellite’s view, so it takes more days to revisit the exact same spot on Earth.',
      why: 'No single satellite sees everything in ultra-HD every day: coarse 1 km sensors scan the globe daily, while sharp 10–30 m sensors like Sentinel-2 and Landsat revisit every 5–16 days.'
    },
    {
      id: 'bands',
      shortLabel: '04 Infrared',
      category: 'Light & Spectral Bands',
      title: 'True Color vs. False-Color Infrared',
      challenge: 'Switch between True Color and Infrared over this landscape. Why do healthy trees suddenly glow bright magenta in Infrared while burned ground turns dark?',
      takeaway: 'Healthy plant leaves strongly reflect near-infrared light (invisible to human eyes), making lush vegetation pop brightly while burned soil and water absorb it and turn dark.',
      why: 'Earth scientists use near-infrared bands (and indices like NDVI) to spot crop stress, drought, and wildfire burn scars days or weeks before they look obvious in normal photos.'
    }
  ]
};

export function createInitialArsetState() {
  return {
    orbits: { focus: 'both', chosen: null, feedback: '', feedbackType: '' },
    column: { altitude: 'high', chosen: null, feedback: '', feedbackType: '' },
    resolution: { level: 0, chosen: null, feedback: '', feedbackType: '' },
    bands: { mode: 'true', chosen: null, feedback: '', feedbackType: '' }
  };
}

export function mountArsetCard(cardId, container, ctx) {
  if (cardId === 'orbits') mountOrbitsCard(container, ctx);
  else if (cardId === 'column') mountColumnCard(container, ctx);
  else if (cardId === 'resolution') mountResolutionCard(container, ctx);
  else if (cardId === 'bands') mountBandsCard(container, ctx);
}

// =========================================================================
// ARSET 01: GEOSTATIONARY (GEO) VS. LOW EARTH ORBIT (LEO)
// =========================================================================
function mountOrbitsCard(container, ctx) {
  const st = ctx.cardState.orbits;

  container.innerHTML = `
    <div class="segmented-row cols-2" style="grid-template-columns:repeat(3, minmax(0, 1fr));">
      <button type="button" class="seg-btn" data-focus="both">Compare Both</button>
      <button type="button" class="seg-btn" data-focus="geo">Focus: GEO (Fixed)</button>
      <button type="button" class="seg-btn" data-focus="leo">Focus: LEO (Close)</button>
    </div>

    <div class="diagram-well">
      <button id="arset-orbits-toggle" type="button" class="replay-btn">${ctx.PAUSE_ICON}<span>Pause</span></button>
      <svg viewBox="0 0 660 240" role="img" aria-label="Side-by-side comparison of Geostationary and Low Earth Orbit satellites">
        <!-- Left Panel: GEO -->
        <g id="orb-geo-panel" style="cursor:pointer;">
          <rect x="20" y="18" width="298" height="204" rx="8" fill="#FFFFFF" stroke="#DDD8CC" stroke-width="1.2" />
          <text x="169" y="38" text-anchor="middle" fill="#171715" font-family="Public Sans, sans-serif" font-size="10.5" font-weight="700">GEOSTATIONARY (GEO)</text>
          <text x="169" y="51" text-anchor="middle" fill="#5B5852" font-family="Courier Prime, monospace" font-size="9">35,786 km high · Fixed over 1 region</text>

          <!-- Wide Scan Cone -->
          <polygon id="geo-cone" points="169,76 74,178 264,178" fill="#EEF3FC" fill-opacity="0.72" />
          <line x1="169" y1="76" x2="74" y2="178" stroke="#1D4ED8" stroke-width="1.2" stroke-dasharray="4 3" />
          <line x1="169" y1="76" x2="264" y2="178" stroke="#1D4ED8" stroke-width="1.2" stroke-dasharray="4 3" />

          <!-- Earth Horizon Curve -->
          <path d="M 48 214 A 155 155 0 0 1 290 214 Z" fill="#EAF3EE" stroke="#1E6B45" stroke-width="1.5" />
          <text x="169" y="205" text-anchor="middle" fill="#1E6B45" font-family="Public Sans, sans-serif" font-size="9" font-weight="700">EARTH HEMISPHERE</text>

          <!-- Wildfire Hotspot -->
          <circle id="geo-fire-pulse" cx="169" cy="170" r="8" fill="none" stroke="#B4235B" stroke-width="1.6" />
          <circle cx="169" cy="170" r="4.5" fill="#B4235B" />
          <text x="169" y="157" text-anchor="middle" fill="#B4235B" font-family="Public Sans, sans-serif" font-size="8.5" font-weight="700">Wildfire</text>

          <!-- GEO Satellite (Fixed) -->
          <g transform="translate(169, 76)">
            <rect x="-18" y="-4" width="12" height="8" rx="1" fill="#EEF3FC" stroke="#1D4ED8" stroke-width="1.2" />
            <rect x="6" y="-4" width="12" height="8" rx="1" fill="#EEF3FC" stroke="#1D4ED8" stroke-width="1.2" />
            <rect x="-6" y="-6" width="12" height="12" rx="2" fill="#171715" />
          </g>
          <text id="geo-frame-txt" x="298" y="80" text-anchor="end" fill="#1D4ED8" font-family="Courier Prime, monospace" font-size="9.5" font-weight="700">Update: 5m</text>
        </g>

        <!-- Right Panel: LEO -->
        <g id="orb-leo-panel" style="cursor:pointer;">
          <rect x="342" y="18" width="298" height="204" rx="8" fill="#FFFFFF" stroke="#DDD8CC" stroke-width="1.2" />
          <text x="491" y="38" text-anchor="middle" fill="#171715" font-family="Public Sans, sans-serif" font-size="10.5" font-weight="700">LOW EARTH ORBIT (LEO)</text>
          <text x="491" y="51" text-anchor="middle" fill="#5B5852" font-family="Courier Prime, monospace" font-size="9">~700 km high · Sweeps pole-to-pole</text>

          <!-- Earth Globe -->
          <circle cx="491" cy="138" r="46" fill="#EAF3EE" stroke="#1E6B45" stroke-width="1.5" />
          <path d="M 468 124 Q 486 112 505 128 Q 515 144 495 156 Q 474 150 468 124 Z" fill="#D5E8DC" />

          <!-- Narrow Swath Strip -->
          <line id="leo-swath" x1="491" y1="68" x2="491" y2="112" stroke="#B4235B" stroke-width="5" stroke-opacity="0.32" stroke-linecap="round" />

          <!-- Polar Orbit Ring -->
          <ellipse cx="491" cy="138" rx="28" ry="66" fill="none" stroke="#1D4ED8" stroke-width="1.5" stroke-dasharray="5 4" />

          <!-- Moving LEO Satellite -->
          <g id="leo-sat" transform="translate(491, 72)">
            <rect x="-12" y="-3" width="8" height="6" rx="1" fill="#FAEEF3" stroke="#B4235B" stroke-width="1.2" />
            <rect x="4" y="-3" width="8" height="6" rx="1" fill="#FAEEF3" stroke="#B4235B" stroke-width="1.2" />
            <rect x="-4.5" y="-4.5" width="9" height="9" rx="1.5" fill="#171715" />
          </g>
          <text x="620" y="210" text-anchor="end" fill="#5B5852" font-family="Courier Prime, monospace" font-size="9" font-weight="700">1–2 passes / day</text>
        </g>
      </svg>

      <div id="orb-hud" class="canvas-hud"></div>
    </div>

    <div class="quiz-section">
      <div class="quiz-row">
        <span class="quiz-label">Best orbit for 5–10 minute wildfire updates:</span>
        <button type="button" class="choice-btn" data-ans="geo">Geostationary (GEO)</button>
        <button type="button" class="choice-btn" data-ans="leo">Low Earth Orbit (LEO)</button>
        <button type="button" class="choice-btn" data-ans="both">Both update every 5 min</button>
      </div>
      <span id="arset-orbits-fb" class="feedback-note"></span>
    </div>
  `;

  const toggleBtn = document.getElementById('arset-orbits-toggle');
  const geoPanel = document.getElementById('orb-geo-panel');
  const leoPanel = document.getElementById('orb-leo-panel');
  const geoCone = document.getElementById('geo-cone');
  const geoFirePulse = document.getElementById('geo-fire-pulse');
  const geoFrameTxt = document.getElementById('geo-frame-txt');
  const leoSat = document.getElementById('leo-sat');
  const leoSwath = document.getElementById('leo-swath');

  const HUD_COPY = {
    both: ['GEO = rapid continuous watch', 'LEO = sharp close-up strips once or twice a day'],
    geo: ['Geostationary (GEO) · Stays parked over one spot', 'Ideal for tracking fast-moving wildfires, hurricanes, and smoke plumes every 5–15 min.'],
    leo: ['Low Earth Orbit (LEO) · Flies close to Earth', 'Captures crisp, high-resolution detail, but must wait for its next pass over the same location.']
  };

  function updateFocusUI() {
    container.querySelectorAll('.seg-btn').forEach(b => b.classList.toggle('active', b.dataset.focus === st.focus));
    geoPanel.style.opacity = st.focus === 'leo' ? '0.52' : '1';
    leoPanel.style.opacity = st.focus === 'geo' ? '0.52' : '1';
    const [p, s] = HUD_COPY[st.focus];
    document.getElementById('orb-hud').innerHTML = `<span class="canvas-hud-primary">${p}</span><span class="canvas-hud-sub">${s}</span>`;
  }

  const loop = ctx.createLoopAnimation(4000, 400, t => {
    // GEO rapid snapshot pulses (4 snapshots per cycle)
    const snap = (t * 4) % 1;
    geoCone.setAttribute('fill-opacity', (0.35 + (1 - snap) * 0.45).toFixed(2));
    geoFirePulse.setAttribute('r', (5 + snap * 15).toFixed(1));
    geoFirePulse.setAttribute('opacity', (1 - snap).toFixed(2));
    const mins = [5, 10, 15, 20][Math.floor(t * 4) % 4];
    geoFrameTxt.textContent = `+${mins} min scan`;

    // LEO polar orbit sweep
    const angle = t * Math.PI * 2 - Math.PI / 2;
    const lx = 491 + Math.cos(angle) * 28;
    const ly = 138 + Math.sin(angle) * 66;
    leoSat.setAttribute('transform', `translate(${lx.toFixed(1)}, ${ly.toFixed(1)})`);
    const vx = 491 + Math.cos(angle) * 18;
    const vy = 138 + Math.sin(angle) * 44;
    leoSwath.setAttribute('x1', lx.toFixed(1));
    leoSwath.setAttribute('y1', ly.toFixed(1));
    leoSwath.setAttribute('x2', vx.toFixed(1));
    leoSwath.setAttribute('y2', vy.toFixed(1));
  }, toggleBtn);

  function syncQuiz() {
    container.querySelectorAll('.choice-btn').forEach(btn => {
      const val = btn.dataset.ans;
      btn.classList.remove('correct', 'wrong');
      if (st.chosen === val) btn.classList.add(val === 'geo' ? 'correct' : 'wrong');
    });
    const fb = document.getElementById('arset-orbits-fb');
    fb.textContent = st.feedback;
    fb.className = 'feedback-note ' + st.feedbackType;
  }

  container.querySelectorAll('.seg-btn').forEach(btn => {
    btn.addEventListener('click', () => { st.focus = btn.dataset.focus; updateFocusUI(); });
  });
  geoPanel.addEventListener('click', () => { st.focus = 'geo'; updateFocusUI(); });
  leoPanel.addEventListener('click', () => { st.focus = 'leo'; updateFocusUI(); });
  toggleBtn.addEventListener('click', () => loop.toggle());

  container.querySelectorAll('.choice-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const ans = btn.dataset.ans;
      st.chosen = ans;
      if (ans === 'geo') {
        st.feedback = 'Correct — Geostationary (GEO) satellites stay fixed over one hemisphere to deliver rapid 5–15 minute updates.';
        st.feedbackType = 'ok';
        ctx.markSolved('orbits');
      } else {
        st.feedback = 'Not quite. LEO satellites only pass over a spot once or twice a day; GEO watches continuously.';
        st.feedbackType = 'err';
      }
      syncQuiz();
    });
  });

  updateFocusUI();
  syncQuiz();
}

// =========================================================================
// ARSET 02: SATELLITE VERTICAL COLUMN VS. GROUND AIR MONITOR
// =========================================================================
function mountColumnCard(container, ctx) {
  const st = ctx.cardState.column;

  container.innerHTML = `
    <div class="segmented-row cols-2">
      <button type="button" class="seg-btn" data-alt="high">Smoke Plume 2 Miles High</button>
      <button type="button" class="seg-btn" data-alt="low">Smoke Sinking to Street Level</button>
    </div>

    <div class="diagram-well">
      <button id="arset-col-toggle" type="button" class="replay-btn">${ctx.PAUSE_ICON}<span>Pause</span></button>
      <svg viewBox="0 0 660 242" role="img" aria-label="Vertical cross-section comparing a satellite air-column scan to a street-level air quality monitor">
        <!-- Vertical Satellite Column Beam -->
        <rect x="250" y="48" width="160" height="156" fill="#EEF3FC" fill-opacity="0.7" stroke="#1D4ED8" stroke-width="1.3" stroke-dasharray="5 4" />
        <text x="330" y="66" text-anchor="middle" fill="#1D4ED8" font-family="Public Sans, sans-serif" font-size="9.5" font-weight="700">FULL VERTICAL AIR COLUMN</text>

        <!-- Satellite at Top -->
        <g transform="translate(330, 32)">
          <rect x="-22" y="-4" width="14" height="8" rx="1" fill="#EEF3FC" stroke="#1D4ED8" stroke-width="1.2" />
          <rect x="8" y="-4" width="14" height="8" rx="1" fill="#EEF3FC" stroke="#1D4ED8" stroke-width="1.2" />
          <rect x="-7" y="-6" width="14" height="12" rx="2" fill="#171715" />
        </g>

        <!-- Animated Scan Pulse traveling down the column -->
        <line id="col-scan-bar" x1="252" y1="54" x2="408" y2="54" stroke="#1D4ED8" stroke-width="2.4" stroke-opacity="0.65" />

        <!-- Drifting Smoke Plume Layer (moves vertically with mode) -->
        <g id="col-smoke" transform="translate(0, 0)">
          <rect x="112" y="96" width="436" height="24" rx="12" fill="#B4235B" fill-opacity="0.18" stroke="#B4235B" stroke-width="1.2" stroke-dasharray="4 3" />
          <rect x="165" y="102" width="110" height="11" rx="5.5" fill="#B4235B" fill-opacity="0.32" />
          <rect x="310" y="101" width="150" height="12" rx="6" fill="#B4235B" fill-opacity="0.32" />
          <text id="col-smoke-lbl" x="122" y="90" fill="#B4235B" font-family="Public Sans, sans-serif" font-size="9.5" font-weight="700">WILDFIRE SMOKE LAYER (2 MILES UP)</text>
        </g>

        <!-- Satellite Reading Callout (Left) -->
        <g transform="translate(26, 78)">
          <rect x="0" y="0" width="186" height="50" rx="7" fill="#FFFFFF" stroke="#1D4ED8" stroke-width="1.3" />
          <text x="12" y="19" fill="#5B5852" font-family="Public Sans, sans-serif" font-size="8.5" font-weight="700">SATELLITE READING (AOD)</text>
          <text x="12" y="37" fill="#1D4ED8" font-family="Courier Prime, monospace" font-size="11.5" font-weight="700">HIGH SMOKE IN COLUMN</text>
        </g>

        <!-- Ground Monitor Reading Callout (Right) -->
        <g transform="translate(448, 134)">
          <rect id="col-gnd-box" x="0" y="0" width="188" height="50" rx="7" fill="#FFFFFF" stroke="#1E6B45" stroke-width="1.3" />
          <text x="12" y="19" fill="#5B5852" font-family="Public Sans, sans-serif" font-size="8.5" font-weight="700">STREET-LEVEL MONITOR</text>
          <text id="col-gnd-txt" x="12" y="37" fill="#1E6B45" font-family="Courier Prime, monospace" font-size="11.5" font-weight="700">SURFACE AIR: CLEAN</text>
        </g>

        <!-- Ground Line + City Silhouettes + Ground Sensor -->
        <line x1="20" y1="204" x2="640" y2="204" stroke="#171715" stroke-width="1.6" />
        <rect x="275" y="182" width="18" height="22" fill="#EAE6DC" stroke="#5B5852" stroke-width="1.1" />
        <rect x="298" y="172" width="22" height="32" fill="#EAE6DC" stroke="#5B5852" stroke-width="1.1" />
        <rect x="326" y="186" width="18" height="18" fill="#EAE6DC" stroke="#5B5852" stroke-width="1.1" />

        <!-- Ground Sensor Icon -->
        <g transform="translate(382, 204)">
          <rect x="-5" y="-18" width="10" height="18" rx="1.5" fill="#FFFFFF" stroke="#171715" stroke-width="1.4" />
          <circle id="col-gnd-dot" cx="0" cy="-22" r="4" fill="#1E6B45" />
          <text x="0" y="15" text-anchor="middle" fill="#5B5852" font-family="Public Sans, sans-serif" font-size="9" font-weight="600">Ground Sensor</text>
        </g>
        <text x="160" y="219" text-anchor="middle" fill="#5B5852" font-family="Public Sans, sans-serif" font-size="9">Ground Level (Breathing Zone)</text>
      </svg>

      <div id="col-hud" class="canvas-hud"></div>
    </div>

    <div class="quiz-section">
      <div class="quiz-row">
        <span class="quiz-label">Why do the satellite and ground monitor disagree?</span>
        <button type="button" class="choice-btn" data-ans="column">Satellites measure the whole air column</button>
        <button type="button" class="choice-btn" data-ans="blind">Ground sensors can’t detect smoke</button>
        <button type="button" class="choice-btn" data-ans="night">Satellites only measure at night</button>
      </div>
      <span id="arset-col-fb" class="feedback-note"></span>
    </div>
  `;

  const toggleBtn = document.getElementById('arset-col-toggle');
  const scanBar = document.getElementById('col-scan-bar');
  const smokeGroup = document.getElementById('col-smoke');
  const smokeLbl = document.getElementById('col-smoke-lbl');
  const gndBox = document.getElementById('col-gnd-box');
  const gndTxt = document.getElementById('col-gnd-txt');
  const gndDot = document.getElementById('col-gnd-dot');

  function updateAltUI() {
    const isHigh = st.altitude === 'high';
    container.querySelectorAll('.seg-btn').forEach(b => b.classList.toggle('active', b.dataset.alt === st.altitude));
    smokeLbl.textContent = isHigh ? 'WILDFIRE SMOKE LAYER (2 MILES UP)' : 'WILDFIRE SMOKE AT STREET LEVEL';
    gndBox.setAttribute('stroke', isHigh ? '#1E6B45' : '#B4235B');
    gndTxt.setAttribute('fill', isHigh ? '#1E6B45' : '#B4235B');
    gndTxt.textContent = isHigh ? 'SURFACE AIR: CLEAN' : 'SURFACE AIR: SMOKY';
    gndDot.setAttribute('fill', isHigh ? '#1E6B45' : '#B4235B');

    document.getElementById('col-hud').innerHTML = isHigh
      ? '<span class="canvas-hud-primary">Smoke aloft: Satellite sees it, ground monitor stays clean</span><span class="canvas-hud-sub">The vertical beam passes through the overhead plume.</span>'
      : '<span class="canvas-hud-primary">Smoke at street level: Both sensors agree</span><span class="canvas-hud-sub">Now the smoke sits inside the breathing zone as well as the column.</span>';
  }

  const loop = ctx.createLoopAnimation(3200, 400, t => {
    const yScan = 52 + t * 148;
    scanBar.setAttribute('y1', yScan.toFixed(1));
    scanBar.setAttribute('y2', yScan.toFixed(1));
    const driftX = Math.sin(t * Math.PI * 2) * 14;
    const baseY = st.altitude === 'high' ? 0 : 76;
    smokeGroup.setAttribute('transform', `translate(${driftX.toFixed(1)}, ${baseY})`);
  }, toggleBtn);

  function syncQuiz() {
    container.querySelectorAll('.choice-btn').forEach(btn => {
      const val = btn.dataset.ans;
      btn.classList.remove('correct', 'wrong');
      if (st.chosen === val) btn.classList.add(val === 'column' ? 'correct' : 'wrong');
    });
    const fb = document.getElementById('arset-col-fb');
    fb.textContent = st.feedback;
    fb.className = 'feedback-note ' + st.feedbackType;
  }

  container.querySelectorAll('.seg-btn').forEach(btn => {
    btn.addEventListener('click', () => { st.altitude = btn.dataset.alt; updateAltUI(); });
  });
  toggleBtn.addEventListener('click', () => loop.toggle());

  container.querySelectorAll('.choice-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const ans = btn.dataset.ans;
      st.chosen = ans;
      if (ans === 'column') {
        st.feedback = 'Correct — satellites look down through the entire vertical column, catching smoke plumes floating miles above the street.';
        st.feedbackType = 'ok';
        ctx.markSolved('column');
      } else {
        st.feedback = 'Not quite. Ground sensors detect smoke accurately once it reaches street level—satellites just see the whole vertical column.';
        st.feedbackType = 'err';
      }
      syncQuiz();
    });
  });

  updateAltUI();
  syncQuiz();
}

// =========================================================================
// ARSET 03: SPATIAL VS. TEMPORAL RESOLUTION TRADE-OFF
// =========================================================================
function mountResolutionCard(container, ctx) {
  const st = ctx.cardState.resolution;

  // 8x5 base terrain palette (F = forest, C = crop, R = river, S = soil)
  const MAP_FINE = [
    'FFCCRCCC',
    'FFFRCCCC',
    'CCCRCCSS',
    'CCRRSSSS',
    'CRRSSSSS'
  ];
  const PALETTE = { F: '#2E6F4E', C: '#8EB67E', R: '#1D4ED8', S: '#D8CDB8' };

  const LEVELS = [
    {
      name: 'Sharp Detail (10 m · Sentinel-2)',
      revisitLabel: 'Every 5–10 days',
      revisitPct: 26,
      detailPct: 95,
      swath: 'Narrow view (~290 km)',
      gridCols: 8,
      gridRows: 5
    },
    {
      name: 'Medium Detail (30 m · Landsat)',
      revisitLabel: 'Every 8–16 days',
      revisitPct: 48,
      detailPct: 62,
      swath: 'Medium view (~185 km)',
      gridCols: 4,
      gridRows: 3
    },
    {
      name: 'Coarse Detail (1 km · MODIS)',
      revisitLabel: 'Daily (every 1 day)',
      revisitPct: 96,
      detailPct: 22,
      swath: 'Wide view (~2,330 km)',
      gridCols: 2,
      gridRows: 2
    }
  ];

  container.innerHTML = `
    <div class="diagram-well" data-no-swipe="true">
      <button id="arset-res-toggle" type="button" class="replay-btn">${ctx.PAUSE_ICON}<span>Pause</span></button>
      <svg id="arset-res-svg" viewBox="0 0 660 222" role="img" aria-label="Interactive pixel-resolution grid and revisit speed trade-off">
        <text x="24" y="24" fill="#171715" font-family="Public Sans, sans-serif" font-size="10.5" font-weight="700">SATELLITE VIEW OF A FARM &amp; RIVER</text>
        <g id="res-grid-group"></g>
        <rect x="24" y="34" width="304" height="168" rx="4" fill="none" stroke="#171715" stroke-width="1.5" />

        <!-- Right-side Trade-Off Meters -->
        <g transform="translate(358, 34)">
          <rect x="0" y="0" width="278" height="168" rx="8" fill="#FFFFFF" stroke="#DDD8CC" stroke-width="1.2" />

          <text x="16" y="26" fill="#5B5852" font-family="Public Sans, sans-serif" font-size="9" font-weight="700">SPATIAL SHARPNESS (DETAIL)</text>
          <rect x="16" y="34" width="246" height="12" rx="4" fill="#F4F1EA" />
          <rect id="res-detail-bar" x="16" y="34" width="220" height="12" rx="4" fill="#1D4ED8" />

          <text x="16" y="78" fill="#5B5852" font-family="Public Sans, sans-serif" font-size="9" font-weight="700">REVISIT SPEED (HOW OFTEN IT PASSES)</text>
          <rect x="16" y="86" width="246" height="12" rx="4" fill="#F4F1EA" />
          <rect id="res-revisit-bar" x="16" y="86" width="60" height="12" rx="4" fill="#B4235B" />
          <text id="res-revisit-txt" x="16" y="114" fill="#171715" font-family="Courier Prime, monospace" font-size="11" font-weight="700">Every 5–10 days</text>

          <line x1="16" y1="128" x2="262" y2="128" stroke="#DDD8CC" stroke-width="1" />
          <text x="16" y="146" fill="#5B5852" font-family="Public Sans, sans-serif" font-size="9" font-weight="700">COVERAGE WIDTH</text>
          <text id="res-swath-txt" x="16" y="160" fill="#171715" font-family="Courier Prime, monospace" font-size="10.5" font-weight="700">Narrow view (~290 km)</text>
        </g>
      </svg>

      <div id="res-hud" class="canvas-hud"></div>
    </div>

    <div class="slider-grid" style="grid-template-columns:1fr;" data-no-swipe="true">
      <label class="slider-field">
        <span class="slider-label-row">
          <span>Pixel Size Trade-Off (Drag to Compare)</span>
          <strong id="res-slider-lbl" class="mono">10 m (Sharp)</strong>
        </span>
        <input id="res-slider" type="range" min="0" max="2" step="1" value="0" />
      </label>
    </div>

    <div class="quiz-section">
      <div class="quiz-row">
        <span class="quiz-label">When a satellite zooms in for much sharper detail, it usually:</span>
        <button type="button" class="choice-btn" data-ans="slower">Revisits the same spot less often</button>
        <button type="button" class="choice-btn" data-ans="hourly">Sees the whole planet every hour</button>
        <button type="button" class="choice-btn" data-ans="oceans">Stops working over water</button>
      </div>
      <span id="arset-res-fb" class="feedback-note"></span>
    </div>
  `;

  const toggleBtn = document.getElementById('arset-res-toggle');
  const gridGroup = document.getElementById('res-grid-group');
  const detailBar = document.getElementById('res-detail-bar');
  const revisitBar = document.getElementById('res-revisit-bar');
  const revisitTxt = document.getElementById('res-revisit-txt');
  const swathTxt = document.getElementById('res-swath-txt');
  const slider = document.getElementById('res-slider');
  const sliderLbl = document.getElementById('res-slider-lbl');

  function renderLevel(lvl) {
    const info = LEVELS[lvl];
    slider.value = String(lvl);
    sliderLbl.textContent = info.name;
    detailBar.setAttribute('width', String(Math.round(246 * (info.detailPct / 100))));
    revisitBar.setAttribute('width', String(Math.round(246 * (info.revisitPct / 100))));
    revisitTxt.textContent = info.revisitLabel;
    swathTxt.textContent = info.swath;

    const cw = 304 / info.gridCols;
    const ch = 168 / info.gridRows;
    let cells = '';
    for (let r = 0; r < info.gridRows; r++) {
      for (let c = 0; c < info.gridCols; c++) {
        const sr = Math.min(4, Math.floor((r + 0.5) * (5 / info.gridRows)));
        const sc = Math.min(7, Math.floor((c + 0.5) * (8 / info.gridCols)));
        const code = MAP_FINE[sr][sc];
        cells += `<rect x="${(24 + c * cw).toFixed(1)}" y="${(34 + r * ch).toFixed(1)}" width="${cw.toFixed(1)}" height="${ch.toFixed(1)}" fill="${PALETTE[code]}" stroke="#FFFFFF" stroke-width="${lvl === 0 ? 0.8 : 1.5}" />`;
      }
    }
    gridGroup.innerHTML = cells;

    document.getElementById('res-hud').innerHTML = `
      <span class="canvas-hud-primary">${info.name}</span>
      <span class="canvas-hud-sub">Revisit: ${info.revisitLabel} · ${info.swath}</span>
    `;
  }

  const loop = ctx.createLoopAnimation(4800, 600, t => {
    const lvl = t < 0.34 ? 0 : t < 0.67 ? 1 : 2;
    st.level = lvl;
    renderLevel(lvl);
  }, toggleBtn);

  slider.addEventListener('input', () => {
    loop.pause();
    st.level = Number(slider.value);
    renderLevel(st.level);
  });

  toggleBtn.addEventListener('click', () => loop.toggle());

  function syncQuiz() {
    container.querySelectorAll('.choice-btn').forEach(btn => {
      const val = btn.dataset.ans;
      btn.classList.remove('correct', 'wrong');
      if (st.chosen === val) btn.classList.add(val === 'slower' ? 'correct' : 'wrong');
    });
    const fb = document.getElementById('arset-res-fb');
    fb.textContent = st.feedback;
    fb.className = 'feedback-note ' + st.feedbackType;
  }

  container.querySelectorAll('.choice-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const ans = btn.dataset.ans;
      st.chosen = ans;
      if (ans === 'slower') {
        st.feedback = 'Correct — sharper spatial resolution narrows the camera’s view, so it takes more days to revisit the exact same spot.';
        st.feedbackType = 'ok';
        ctx.markSolved('resolution');
      } else {
        st.feedback = 'Not quite. Watch the two bars move in opposite directions as pixel detail gets sharper.';
        st.feedbackType = 'err';
      }
      syncQuiz();
    });
  });

  renderLevel(st.level);
  syncQuiz();
}

// =========================================================================
// ARSET 04: TRUE COLOR VS. FALSE-COLOR INFRARED
// =========================================================================
function mountBandsCard(container, ctx) {
  const st = ctx.cardState.bands;

  container.innerHTML = `
    <div class="segmented-row cols-2">
      <button type="button" class="seg-btn" data-mode="true">True Color (Human Eyes)</button>
      <button type="button" class="seg-btn" data-mode="nir">False-Color Infrared (NIR)</button>
    </div>

    <div class="diagram-well">
      <button id="arset-band-toggle" type="button" class="replay-btn">${ctx.PAUSE_ICON}<span>Pause</span></button>
      <svg viewBox="0 0 660 226" role="img" aria-label="Comparison of True Color and False-Color Infrared satellite views over a forest, burn scar, and river">
        <!-- Landscape Plate -->
        <rect x="24" y="20" width="612" height="186" rx="10" fill="#FFFFFF" stroke="#DDD8CC" stroke-width="1.2" />

        <!-- Healthy Forest Zone (Left) -->
        <path id="band-forest" d="M 32 28 L 320 28 L 280 198 L 32 198 Z" fill="#467A5A" />
        <text x="160" y="54" text-anchor="middle" fill="#FFFFFF" font-family="Public Sans, sans-serif" font-size="11" font-weight="700">HEALTHY FOREST</text>
        <text id="band-forest-sub" x="160" y="70" text-anchor="middle" fill="#FFFFFF" fill-opacity="0.88" font-family="Courier Prime, monospace" font-size="9.5">Looks green to human eyes</text>

        <!-- Burn Scar Zone (Center-Right) -->
        <path id="band-burn" d="M 320 28 L 510 28 L 465 198 L 280 198 Z" fill="#7D6E5D" />
        <text x="398" y="54" text-anchor="middle" fill="#FFFFFF" font-family="Public Sans, sans-serif" font-size="11" font-weight="700">BURN SCAR</text>
        <text id="band-burn-sub" x="398" y="70" text-anchor="middle" fill="#FFFFFF" fill-opacity="0.88" font-family="Courier Prime, monospace" font-size="9.5">Blends in as dusty brown</text>

        <!-- River Zone (Far Right) -->
        <path id="band-river" d="M 510 28 L 628 28 L 628 198 L 465 198 Z" fill="#4B6E91" />
        <text x="560" y="54" text-anchor="middle" fill="#FFFFFF" font-family="Public Sans, sans-serif" font-size="11" font-weight="700">RIVER</text>
        <text id="band-river-sub" x="560" y="70" text-anchor="middle" fill="#FFFFFF" fill-opacity="0.88" font-family="Courier Prime, monospace" font-size="9.5">Blue-gray</text>

        <!-- Animated Reflection Pulses over Healthy Forest -->
        <g id="band-pulses">
          <circle id="bp-1" cx="155" cy="134" r="14" fill="none" stroke="#FFFFFF" stroke-width="2" />
          <circle id="bp-2" cx="155" cy="134" r="28" fill="none" stroke="#FFFFFF" stroke-width="1.4" />
          <rect x="74" y="162" width="164" height="22" rx="11" fill="rgba(255,255,255,0.92)" />
          <text id="band-pulse-lbl" x="156" y="176.5" text-anchor="middle" fill="#171715" font-family="Public Sans, sans-serif" font-size="9.5" font-weight="700">Moderate visible light</text>
        </g>

        <!-- Absorption indicator over Burn Scar -->
        <g>
          <rect x="320" y="162" width="150" height="22" rx="11" fill="rgba(255,255,255,0.9)" />
          <text id="band-burn-pill" x="395" y="176.5" text-anchor="middle" fill="#171715" font-family="Public Sans, sans-serif" font-size="9.5" font-weight="700">Hard to separate</text>
        </g>
      </svg>

      <div id="band-hud" class="canvas-hud"></div>
    </div>

    <div class="quiz-section">
      <div class="quiz-row">
        <span class="quiz-label">Why do healthy trees glow bright in Infrared?</span>
        <button type="button" class="choice-btn" data-ans="reflect">Healthy leaves reflect infrared light strongly</button>
        <button type="button" class="choice-btn" data-ans="heat">Trees generate heat like a stove</button>
        <button type="button" class="choice-btn" data-ans="water">Infrared only shows water</button>
      </div>
      <span id="arset-band-fb" class="feedback-note"></span>
    </div>
  `;

  const toggleBtn = document.getElementById('arset-band-toggle');
  const forestEl = document.getElementById('band-forest');
  const burnEl = document.getElementById('band-burn');
  const riverEl = document.getElementById('band-river');
  const forestSub = document.getElementById('band-forest-sub');
  const burnSub = document.getElementById('band-burn-sub');
  const riverSub = document.getElementById('band-river-sub');
  const pulseLbl = document.getElementById('band-pulse-lbl');
  const burnPill = document.getElementById('band-burn-pill');
  const bp1 = document.getElementById('bp-1');
  const bp2 = document.getElementById('bp-2');

  function updateBandUI() {
    const isNir = st.mode === 'nir';
    container.querySelectorAll('.seg-btn').forEach(b => b.classList.toggle('active', b.dataset.mode === st.mode));

    forestEl.setAttribute('fill', isNir ? '#B4235B' : '#467A5A');
    burnEl.setAttribute('fill', isNir ? '#2A2826' : '#7D6E5D');
    riverEl.setAttribute('fill', isNir ? '#171715' : '#4B6E91');

    forestSub.textContent = isNir ? 'Strong NIR reflection' : 'Looks green to human eyes';
    burnSub.textContent = isNir ? 'Absorbs NIR → turns dark' : 'Blends in as dusty brown';
    riverSub.textContent = isNir ? 'Absorbs NIR → black' : 'Blue-gray';
    pulseLbl.textContent = isNir ? 'Strong infrared bounce!' : 'Moderate visible light';
    burnPill.textContent = isNir ? 'Burn boundary pops clearly' : 'Hard to separate';

    document.getElementById('band-hud').innerHTML = isNir
      ? '<span class="canvas-hud-primary">False-Color Infrared (NIR)</span><span class="canvas-hud-sub">Healthy leaves bounce back near-infrared light strongly, separating living forest from burn scars instantly.</span>'
      : '<span class="canvas-hud-primary">True Color (Red · Green · Blue)</span><span class="canvas-hud-sub">Shows what human eyes see—useful for context, but subtle vegetation damage blends together.</span>';
  }

  const loop = ctx.createLoopAnimation(2600, 300, t => {
    const isNir = st.mode === 'nir';
    const maxR = isNir ? 44 : 22;
    const p1 = t;
    const p2 = (t + 0.5) % 1;
    bp1.setAttribute('r', (8 + p1 * maxR).toFixed(1));
    bp1.setAttribute('opacity', ((1 - p1) * (isNir ? 0.95 : 0.45)).toFixed(2));
    bp2.setAttribute('r', (8 + p2 * maxR).toFixed(1));
    bp2.setAttribute('opacity', ((1 - p2) * (isNir ? 0.95 : 0.45)).toFixed(2));
  }, toggleBtn);

  function syncQuiz() {
    container.querySelectorAll('.choice-btn').forEach(btn => {
      const val = btn.dataset.ans;
      btn.classList.remove('correct', 'wrong');
      if (st.chosen === val) btn.classList.add(val === 'reflect' ? 'correct' : 'wrong');
    });
    const fb = document.getElementById('arset-band-fb');
    fb.textContent = st.feedback;
    fb.className = 'feedback-note ' + st.feedbackType;
  }

  container.querySelectorAll('.seg-btn').forEach(btn => {
    btn.addEventListener('click', () => { st.mode = btn.dataset.mode; updateBandUI(); });
  });
  toggleBtn.addEventListener('click', () => loop.toggle());

  container.querySelectorAll('.choice-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const ans = btn.dataset.ans;
      st.chosen = ans;
      if (ans === 'reflect') {
        st.mode = 'nir';
        st.feedback = 'Correct — healthy leaf cells strongly reflect near-infrared light, making living vegetation pop out against burned soil and water.';
        st.feedbackType = 'ok';
        ctx.markSolved('bands');
      } else {
        st.feedback = 'Not quite. Switch to Infrared and notice how living leaves bounce back strong near-infrared light while burned ground and water absorb it.';
        st.feedbackType = 'err';
      }
      updateBandUI();
      syncQuiz();
    });
  });

  updateBandUI();
  syncQuiz();
}
