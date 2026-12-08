export const PART107_EXTRA_CARDS = [
  {
    id: 'loadfactor',
    shortLabel: '09 Load Factor',
    category: 'Loading & Performance',
    title: 'Banked Turns & Load Factor (G-Force)',
    challenge: 'Watch how a steeper bank angle multiplies the drone’s effective weight. In a level 60° banked turn, what happens to the load factor?',
    takeaway: 'A level 60° banked turn doubles the load factor to 2.0 G — making a 4 lb drone effectively weigh 8 lb and raising its stall speed.',
    why: 'In any level turn, your aircraft must generate extra lift to counter both gravity and centrifugal force. Steep banks drain batteries faster and can push fixed-wing drones into an accelerated stall.'
  },
  {
    id: 'density',
    shortLabel: '10 Thin Air',
    category: 'Weather & Performance',
    title: 'Density Altitude (Hot, High & Humid)',
    challenge: 'Compare the air molecules and climb rate between cool sea-level air and a hot mountain afternoon. Which combination creates the poorest climb performance?',
    takeaway: 'Hot temperatures, high elevation, and high humidity thin the air (high density altitude), giving propellers fewer air molecules to push against and reducing lift.',
    why: 'On a hot, humid summer afternoon at high elevation, your drone behaves as if it were flying much higher in the sky — taking more power to hover and climbing more sluggishly.'
  },
  {
    id: 'clouds',
    shortLabel: '11 Cloud Box',
    category: 'Visibility & Clouds · Regulations',
    title: 'Cloud Clearance Buffer (500 / 2,000 ft)',
    challenge: 'Watch the drone maneuver beneath and beside the cloud bank. How far horizontally must you stay away from clouds under Part 107?',
    takeaway: 'Part 107 requires staying at least 500 ft below clouds and at least 2,000 ft horizontally away from clouds, with 3 statute miles of visibility.',
    why: 'Manned aircraft flying on instruments can emerge from the side or bottom of a cloud without warning. The 500 ft vertical and 2,000 ft horizontal buffers give you time to see and avoid them.'
  },
  {
    id: 'accident',
    shortLabel: '12 Reporting',
    category: 'Accident Rules · Regulations',
    title: 'FAA Accident Reporting ($500 / 10 Days)',
    challenge: 'Compare the two crash scenarios below. When is a Remote Pilot required to report property damage to the FAA?',
    takeaway: 'Report to the FAA within 10 calendar days if a crash causes serious injury/loss of consciousness, OR over $500 in damage to property other than the drone itself.',
    why: 'Destroying your own $1,500 drone in an empty field does not require an FAA report — the $500 threshold applies strictly to other people’s property (repair cost or fair market value).'
  }
];

export const PART107_EXTRA_ANSWERS = {
  loadfactor: '2g',
  density: 'hhh',
  clouds: '2000',
  accident: '500_10'
};

export const PART107_EXTRA_IDS = new Set(PART107_EXTRA_CARDS.map(c => c.id));

export function createInitialPart107ExtraState() {
  return {
    loadfactor: { bank: 0, chosen: null, feedback: '', feedbackType: '' },
    density: { mode: 'cool', chosen: null, feedback: '', feedbackType: '' },
    clouds: { chosen: null, feedback: '', feedbackType: '' },
    accident: { scenario: 'drone', chosen: null, feedback: '', feedbackType: '' }
  };
}

export function mountPart107ExtraCard(cardId, container, ctx) {
  if (cardId === 'loadfactor') mountLoadFactorCard(container, ctx);
  else if (cardId === 'density') mountDensityCard(container, ctx);
  else if (cardId === 'clouds') mountCloudsCard(container, ctx);
  else if (cardId === 'accident') mountAccidentCard(container, ctx);
}

// =========================================================================
// CARD 09: BANKED TURNS & LOAD FACTOR
// =========================================================================
function mountLoadFactorCard(container, ctx) {
  const st = ctx.cardState.loadfactor;
  const BASE_WEIGHT = 4; // 4 lb drone

  container.innerHTML = `
    <div class="diagram-well" data-no-swipe="true">
      <button id="lf-toggle-btn" type="button" class="replay-btn">${ctx.PAUSE_ICON}<span>Pause</span></button>
      <svg viewBox="0 0 660 228" role="img" aria-label="Animated banked turn showing load factor and effective weight">
        <!-- Left Side: Rear View of Banking Aircraft -->
        <g transform="translate(185, 114)">
          <!-- Horizon Reference Line -->
          <line x1="-130" y1="0" x2="130" y2="0" stroke="#DDD8CC" stroke-width="1.2" stroke-dasharray="5 4" />
          <text x="-126" y="-8" fill="#5B5852" font-family="Courier Prime, monospace" font-size="9">0° LEVEL</text>

          <!-- Bank Angle Arc -->
          <path d="M 88 0 A 88 88 0 0 1 44 76" fill="none" stroke="#1D4ED8" stroke-width="1.4" stroke-dasharray="3 3" opacity="0.6" />
          <text id="lf-deg-txt" x="0" y="-66" text-anchor="middle" fill="#1D4ED8" font-family="Courier Prime, monospace" font-size="13" font-weight="700">0° BANK</text>

          <!-- Downward Effective Weight Arrow (grows with G-load) -->
          <line id="lf-g-line" x1="0" y1="12" x2="0" y2="48" stroke="#B4235B" stroke-width="3" stroke-linecap="round" />
          <polygon id="lf-g-head" points="0,56 -6,45 6,45" fill="#B4235B" />

          <!-- Rotating Drone / Fixed-Wing Silhouette -->
          <g id="lf-craft" transform="rotate(0)">
            <line x1="-88" y1="0" x2="88" y2="0" stroke="#171715" stroke-width="4" stroke-linecap="round" />
            <circle cx="-62" cy="-7" r="7" fill="#EEF3FC" stroke="#1D4ED8" stroke-width="1.6" />
            <circle cx="62" cy="-7" r="7" fill="#EEF3FC" stroke="#1D4ED8" stroke-width="1.6" />
            <rect x="-14" y="-9" width="28" height="18" rx="5" fill="#171715" />
            <circle cx="0" cy="0" r="3.5" fill="#FFFFFF" />
          </g>
        </g>

        <!-- Right Side: Load Factor & Effective Weight Readout -->
        <g transform="translate(366, 28)">
          <rect x="0" y="0" width="268" height="170" rx="8" fill="#FFFFFF" stroke="#DDD8CC" stroke-width="1.2" />

          <text x="16" y="26" fill="#5B5852" font-family="Public Sans, sans-serif" font-size="9" font-weight="700">LOAD FACTOR (G-FORCE)</text>
          <text id="lf-g-val" x="252" y="28" text-anchor="end" fill="#1D4ED8" font-family="Courier Prime, monospace" font-size="14" font-weight="700">1.00 G</text>
          <rect x="16" y="38" width="236" height="12" rx="4" fill="#F4F1EA" />
          <rect id="lf-g-bar" x="16" y="38" width="118" height="12" rx="4" fill="#1D4ED8" />

          <line x1="16" y1="70" x2="252" y2="70" stroke="#EAE6DC" stroke-width="1" />

          <text x="16" y="92" fill="#5B5852" font-family="Public Sans, sans-serif" font-size="9" font-weight="700">EFFECTIVE WEIGHT (4 LB DRONE)</text>
          <text id="lf-wt-val" x="16" y="118" fill="#171715" font-family="Courier Prime, monospace" font-size="18" font-weight="700">4.0 lb</text>

          <text x="16" y="144" fill="#5B5852" font-family="Public Sans, sans-serif" font-size="9" font-weight="700">STALL SPEED EFFECT</text>
          <text id="lf-stall-txt" x="16" y="159" fill="#5B5852" font-family="Public Sans, sans-serif" font-size="10" font-weight="600">Normal level flight</text>
        </g>
      </svg>

      <div id="lf-hud" class="canvas-hud"></div>
    </div>

    <div class="slider-grid" style="grid-template-columns:1fr;" data-no-swipe="true">
      <label class="slider-field">
        <span class="slider-label-row">
          <span>Bank Angle (Drag to Test Turn)</span>
          <strong id="lf-slider-lbl" class="mono">0°</strong>
        </span>
        <input id="lf-slider" type="range" min="0" max="60" step="5" value="0" />
      </label>
    </div>

    <div class="quiz-section">
      <div class="quiz-row">
        <span class="quiz-label">In a level 60° banked turn, the load factor becomes:</span>
        <button type="button" class="choice-btn mono" data-ans="1.2g">1.2 G</button>
        <button type="button" class="choice-btn mono" data-ans="2g">2.0 G (Doubles)</button>
        <button type="button" class="choice-btn mono" data-ans="4g">4.0 G (Quadruples)</button>
      </div>
      <span id="lf-feedback" class="feedback-note"></span>
    </div>
  `;

  const toggleBtn = document.getElementById('lf-toggle-btn');
  const craftEl = document.getElementById('lf-craft');
  const degTxt = document.getElementById('lf-deg-txt');
  const gLine = document.getElementById('lf-g-line');
  const gHead = document.getElementById('lf-g-head');
  const gVal = document.getElementById('lf-g-val');
  const gBar = document.getElementById('lf-g-bar');
  const wtVal = document.getElementById('lf-wt-val');
  const stallTxt = document.getElementById('lf-stall-txt');
  const slider = document.getElementById('lf-slider');
  const sliderLbl = document.getElementById('lf-slider-lbl');
  const hud = document.getElementById('lf-hud');

  function renderBank(deg) {
    const rad = (deg * Math.PI) / 180;
    const g = 1 / Math.cos(rad);
    const effWt = BASE_WEIGHT * g;
    const arrowLen = 30 + (g - 1) * 44;

    craftEl.setAttribute('transform', `rotate(${deg.toFixed(1)})`);
    degTxt.textContent = `${Math.round(deg)}° BANK`;
    gLine.setAttribute('y2', (12 + arrowLen).toFixed(1));
    const tipY = 12 + arrowLen + 8;
    gHead.setAttribute('points', `0,${tipY.toFixed(1)} -6,${(tipY - 11).toFixed(1)} 6,${(tipY - 11).toFixed(1)}`);

    gVal.textContent = `${g.toFixed(2)} G`;
    gBar.setAttribute('width', String(Math.round(236 * Math.min(1, g / 2.2))));
    wtVal.textContent = `${effWt.toFixed(1)} lb`;
    stallTxt.textContent = deg < 25 ? 'Normal level flight' : deg < 50 ? 'Moderate extra lift needed' : 'Heavy load — stall speed rises sharply';

    slider.value = String(Math.round(deg));
    sliderLbl.textContent = `${Math.round(deg)}°`;
    hud.innerHTML = `<span class="canvas-hud-primary">Bank ${Math.round(deg)}° → ${g.toFixed(2)} G</span><span class="canvas-hud-sub">A 4 lb drone effectively feels like ${effWt.toFixed(1)} lb in this turn.</span>`;
  }

  const loop = ctx.createLoopAnimation(3800, 1400, t => {
    const p = t < 0.55 ? ctx.easeInOut(t / 0.55) : ctx.easeInOut(1 - (t - 0.55) / 0.45);
    const deg = p * 60;
    st.bank = Math.round(deg);
    renderBank(deg);
  }, toggleBtn);

  slider.addEventListener('input', () => {
    loop.pause();
    st.bank = Number(slider.value);
    renderBank(st.bank);
  });

  toggleBtn.addEventListener('click', () => loop.toggle());

  function syncQuiz() {
    container.querySelectorAll('.choice-btn').forEach(btn => {
      const val = btn.dataset.ans;
      btn.classList.remove('correct', 'wrong');
      if (st.chosen === val) btn.classList.add(val === '2g' ? 'correct' : 'wrong');
    });
    const fb = document.getElementById('lf-feedback');
    fb.textContent = st.feedback;
    fb.className = 'feedback-note ' + st.feedbackType;
  }

  container.querySelectorAll('.choice-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const ans = btn.dataset.ans;
      st.chosen = ans;
      if (ans === '2g') {
        st.feedback = 'Correct — at a 60° bank angle, load factor doubles to 2.0 G (making the aircraft feel twice as heavy).';
        st.feedbackType = 'ok';
        ctx.markSolved('loadfactor');
      } else {
        st.feedback = 'Not quite. Drag the bank slider to 60° and watch the G-force meter double from 1.0 G to 2.0 G.';
        st.feedbackType = 'err';
      }
      syncQuiz();
    });
  });

  syncQuiz();
}

// =========================================================================
// CARD 10: DENSITY ALTITUDE (HOT, HIGH & HUMID)
// =========================================================================
function mountDensityCard(container, ctx) {
  const st = ctx.cardState.density;

  // Deterministic air molecule coordinates
  const DENSE_DOTS = [
    [60,64],[95,78],[132,60],[168,84],[206,66],[244,80],[276,62],
    [72,108],[112,118],[150,104],[188,122],[226,106],[262,118],
    [58,150],[96,162],[136,148],[174,164],[214,146],[252,160],[284,148],
    [82,188],[124,182],[164,190],[204,184],[246,188]
  ];
  const THIN_DOTS = [
    [74,72],[158,68],[248,84],
    [114,124],[214,118],
    [78,168],[172,162],[264,174]
  ];

  container.innerHTML = `
    <div class="segmented-row cols-2">
      <button type="button" class="seg-btn" data-mode="cool">Cool · Dry · Sea Level</button>
      <button type="button" class="seg-btn" data-mode="hot">Hot · High · Humid</button>
    </div>

    <div class="diagram-well">
      <button id="da-toggle-btn" type="button" class="replay-btn">${ctx.PAUSE_ICON}<span>Pause</span></button>
      <svg viewBox="0 0 660 226" role="img" aria-label="Air molecule density and drone climb rate comparison">
        <!-- Left Box: Air Molecule Chamber -->
        <rect x="22" y="20" width="296" height="186" rx="8" fill="#FFFFFF" stroke="#DDD8CC" stroke-width="1.2" />
        <text id="da-air-title" x="170" y="42" text-anchor="middle" fill="#171715" font-family="Public Sans, sans-serif" font-size="10.5" font-weight="700">DENSE AIR MOLECULES</text>
        <g id="da-molecules"></g>

        <!-- Right Box: Drone Climb Performance -->
        <rect x="342" y="20" width="296" height="186" rx="8" fill="#FFFFFF" stroke="#DDD8CC" stroke-width="1.2" />
        <text x="490" y="42" text-anchor="middle" fill="#171715" font-family="Public Sans, sans-serif" font-size="10.5" font-weight="700">CLIMB &amp; LIFT PERFORMANCE</text>

        <line x1="366" y1="184" x2="614" y2="184" stroke="#171715" stroke-width="1.5" />
        <line x1="366" y1="76" x2="614" y2="76" stroke="#E6E2D8" stroke-width="1" stroke-dasharray="4 3" />
        <text x="612" y="71" text-anchor="end" fill="#5B5852" font-family="Courier Prime, monospace" font-size="9">Target Climb</text>

        <!-- Climbing Drone -->
        <g id="da-drone" transform="translate(490, 166)">
          <circle cx="0" cy="0" r="14" fill="#EEF3FC" stroke="#1D4ED8" stroke-width="1.6" />
          <line x1="-10" y1="0" x2="10" y2="0" stroke="#171715" stroke-width="2" stroke-linecap="round" />
          <rect x="-4" y="-3" width="8" height="6" rx="1.5" fill="#171715" />
        </g>
        <text id="da-climb-lbl" x="490" y="200" text-anchor="middle" fill="#1D4ED8" font-family="Courier Prime, monospace" font-size="10" font-weight="700">Strong lift · Crisp climb</text>
      </svg>

      <div id="da-hud" class="canvas-hud"></div>
    </div>

    <div class="quiz-section">
      <div class="quiz-row">
        <span class="quiz-label">Which conditions create the highest density altitude (poorest lift)?</span>
        <button type="button" class="choice-btn" data-ans="hhh">Hot, high, and humid</button>
        <button type="button" class="choice-btn" data-ans="cds">Cold, dry, and sea level</button>
        <button type="button" class="choice-btn" data-ans="cwh">Cool, windy, and sea level</button>
      </div>
      <span id="da-feedback" class="feedback-note"></span>
    </div>
  `;

  const toggleBtn = document.getElementById('da-toggle-btn');
  const molGroup = document.getElementById('da-molecules');
  const airTitle = document.getElementById('da-air-title');
  const droneEl = document.getElementById('da-drone');
  const climbLbl = document.getElementById('da-climb-lbl');
  const hud = document.getElementById('da-hud');

  function updateModeUI() {
    const isHot = st.mode === 'hot';
    container.querySelectorAll('.seg-btn').forEach(b => b.classList.toggle('active', b.dataset.mode === st.mode));
    airTitle.textContent = isHot ? 'THIN AIR (FEWER MOLECULES)' : 'DENSE AIR (PACKED MOLECULES)';
    const pts = isHot ? THIN_DOTS : DENSE_DOTS;
    const col = isHot ? '#B4235B' : '#1D4ED8';
    molGroup.innerHTML = pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.5" fill="${col}" fill-opacity="0.72" />`).join('');
    climbLbl.textContent = isHot ? 'Weak lift · Sluggish climb' : 'Strong lift · Crisp climb';
    climbLbl.setAttribute('fill', col);
    hud.innerHTML = isHot
      ? '<span class="canvas-hud-primary">Hot · High · Humid = High Density Altitude</span><span class="canvas-hud-sub">Thin air gives propellers far less bite, reducing climb rate and battery efficiency.</span>'
      : '<span class="canvas-hud-primary">Cool · Dry · Sea Level = Dense Air</span><span class="canvas-hud-sub">Packed air molecules give rotors strong lift and quick, responsive climbs.</span>';
  }

  const loop = ctx.createLoopAnimation(3200, 1000, t => {
    const isHot = st.mode === 'hot';
    const p = ctx.easeInOut(t);
    const maxLift = isHot ? 44 : 92;
    const y = 166 - maxLift * p;
    droneEl.setAttribute('transform', `translate(490, ${y.toFixed(1)})`);
    const jitter = Math.sin(t * Math.PI * 4) * (isHot ? 6 : 2);
    molGroup.setAttribute('transform', `translate(${jitter.toFixed(1)}, 0)`);
  }, toggleBtn);

  container.querySelectorAll('.seg-btn').forEach(btn => {
    btn.addEventListener('click', () => { st.mode = btn.dataset.mode; updateModeUI(); });
  });
  toggleBtn.addEventListener('click', () => loop.toggle());

  function syncQuiz() {
    container.querySelectorAll('.choice-btn').forEach(btn => {
      const val = btn.dataset.ans;
      btn.classList.remove('correct', 'wrong');
      if (st.chosen === val) btn.classList.add(val === 'hhh' ? 'correct' : 'wrong');
    });
    const fb = document.getElementById('da-feedback');
    fb.textContent = st.feedback;
    fb.className = 'feedback-note ' + st.feedbackType;
  }

  container.querySelectorAll('.choice-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const ans = btn.dataset.ans;
      st.chosen = ans;
      if (ans === 'hhh') {
        st.mode = 'hot';
        st.feedback = 'Correct — remember the 3 H’s: Hot, High, and Humid air is the thinnest and produces the poorest lift.';
        st.feedbackType = 'ok';
        ctx.markSolved('density');
      } else {
        st.feedback = 'Not quite. Cold, dry, sea-level air is dense and gives great lift; High density altitude comes from Hot, High, and Humid air.';
        st.feedbackType = 'err';
      }
      updateModeUI();
      syncQuiz();
    });
  });

  updateModeUI();
  syncQuiz();
}

// =========================================================================
// CARD 11: CLOUD CLEARANCE BOX (500 FT BELOW / 2,000 FT HORIZONTAL)
// =========================================================================
function mountCloudsCard(container, ctx) {
  const st = ctx.cardState.clouds;

  container.innerHTML = `
    <div class="diagram-well">
      <button id="cc-toggle-btn" type="button" class="replay-btn">${ctx.PAUSE_ICON}<span>Pause</span></button>
      <svg viewBox="0 0 660 230" role="img" aria-label="Animated drone respecting 500 ft vertical and 2,000 ft horizontal cloud clearance buffers">
        <!-- Cloud Bank (Top Left) -->
        <g transform="translate(46, 26)">
          <path d="M 10 62 C 10 42, 34 32, 54 40 C 70 18, 120 18, 138 38 C 162 28, 198 40, 198 62 Z"
                fill="#FFFFFF" stroke="#171715" stroke-width="1.8" />
          <text x="104" y="51" text-anchor="middle" fill="#171715" font-family="Public Sans, sans-serif" font-size="10.5" font-weight="700">CLOUD BANK</text>
        </g>

        <!-- Vertical 500 ft Buffer Box directly below cloud -->
        <rect x="56" y="88" width="188" height="62" fill="#EEF3FC" fill-opacity="0.78" stroke="#1D4ED8" stroke-width="1.4" stroke-dasharray="5 3" />
        <text x="150" y="123" text-anchor="middle" fill="#1D4ED8" font-family="Courier Prime, monospace" font-size="10.5" font-weight="700">500 ft BELOW</text>

        <!-- Horizontal 2,000 ft Buffer Zone to the right of cloud -->
        <rect x="244" y="34" width="218" height="116" fill="#FAEEF3" fill-opacity="0.6" stroke="#B4235B" stroke-width="1.4" stroke-dasharray="5 3" />
        <line x1="252" y1="88" x2="454" y2="88" stroke="#B4235B" stroke-width="1.6" />
        <polygon points="246,88 256,84 256,92" fill="#B4235B" />
        <polygon points="460,88 450,84 450,92" fill="#B4235B" />
        <rect x="292" y="76" width="122" height="22" rx="4" fill="#FFFFFF" stroke="#B4235B" stroke-width="1.1" />
        <text id="cc-horiz-lbl" x="353" y="90.5" text-anchor="middle" fill="#B4235B" font-family="Courier Prime, monospace" font-size="10" font-weight="700">HORIZONTAL BUFFER</text>

        <!-- Clear Airspace Flight Path -->
        <path d="M 150 176 L 548 176 L 548 76" fill="none" stroke="#1E6B45" stroke-width="1.8" stroke-dasharray="5 4" opacity="0.7" />
        <text x="548" y="54" text-anchor="middle" fill="#1E6B45" font-family="Public Sans, sans-serif" font-size="9.5" font-weight="700">CLEAR OF CLOUDS</text>

        <!-- Animated Drone -->
        <g id="cc-drone" transform="translate(150, 176)">
          <circle cx="0" cy="0" r="13" fill="#EAF3EE" stroke="#1E6B45" stroke-width="1.7" />
          <line x1="-8" y1="0" x2="8" y2="0" stroke="#171715" stroke-width="2" stroke-linecap="round" />
          <circle cx="0" cy="0" r="2.5" fill="#171715" />
        </g>

        <!-- Ground Line -->
        <line x1="24" y1="204" x2="636" y2="204" stroke="#171715" stroke-width="1.5" />
        <text x="330" y="220" text-anchor="middle" fill="#5B5852" font-family="Public Sans, sans-serif" font-size="9.5">Minimum Visibility: 3 Statute Miles (SM) · Always stay outside both dashed buffer zones</text>
      </svg>

      <div class="canvas-hud">
        <span class="canvas-hud-primary">Part 107 Cloud Clearance: 500 ft below · Horizontal buffer beside</span>
        <span class="canvas-hud-sub">Think "3-5-2": 3 SM visibility, 500 ft below, 2,000 ft horizontal.</span>
      </div>
    </div>

    <div class="quiz-section">
      <div class="quiz-row">
        <span class="quiz-label">Minimum horizontal distance from clouds:</span>
        <button type="button" class="choice-btn mono" data-ans="500">500 ft</button>
        <button type="button" class="choice-btn mono" data-ans="1000">1,000 ft</button>
        <button type="button" class="choice-btn mono" data-ans="2000">2,000 ft</button>
      </div>
      <span id="cc-feedback" class="feedback-note"></span>
    </div>
  `;

  const toggleBtn = document.getElementById('cc-toggle-btn');
  const droneEl = document.getElementById('cc-drone');
  const horizLbl = document.getElementById('cc-horiz-lbl');

  const loop = ctx.createLoopAnimation(4000, 1200, t => {
    let x, y;
    if (t < 0.65) {
      const p = ctx.easeInOut(t / 0.65);
      x = 150 + (548 - 150) * p;
      y = 176;
    } else {
      const p = ctx.easeInOut((t - 0.65) / 0.35);
      x = 548;
      y = 176 - (176 - 76) * p;
    }
    droneEl.setAttribute('transform', `translate(${x.toFixed(1)}, ${y.toFixed(1)})`);
  }, toggleBtn);

  toggleBtn.addEventListener('click', () => loop.toggle());

  function syncQuiz() {
    container.querySelectorAll('.choice-btn').forEach(btn => {
      const val = btn.dataset.ans;
      btn.classList.remove('correct', 'wrong');
      if (st.chosen === val) btn.classList.add(val === '2000' ? 'correct' : 'wrong');
    });
    const fb = document.getElementById('cc-feedback');
    fb.textContent = st.feedback;
    fb.className = 'feedback-note ' + st.feedbackType;
    if (st.chosen === '2000') horizLbl.textContent = '2,000 ft HORIZONTAL';
  }

  container.querySelectorAll('.choice-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const ans = btn.dataset.ans;
      st.chosen = ans;
      if (ans === '2000') {
        st.feedback = 'Correct — Part 107 requires at least 2,000 ft horizontal clearance and 500 ft below clouds.';
        st.feedbackType = 'ok';
        ctx.markSolved('clouds');
      } else {
        st.feedback = 'Not quite. 500 ft is the vertical clearance below clouds; horizontal clearance is 2,000 ft.';
        st.feedbackType = 'err';
      }
      syncQuiz();
    });
  });

  syncQuiz();
}

// =========================================================================
// CARD 12: FAA ACCIDENT REPORTING ($500 / 10 CALENDAR DAYS)
// =========================================================================
function mountAccidentCard(container, ctx) {
  const st = ctx.cardState.accident;

  container.innerHTML = `
    <div class="segmented-row cols-2">
      <button type="button" class="seg-btn" data-scen="drone">Scenario A: $1,200 Drone Totaled</button>
      <button type="button" class="seg-btn" data-scen="property">Scenario B: $600 Car Windshield</button>
    </div>

    <div class="diagram-well">
      <button id="acc-toggle-btn" type="button" class="replay-btn">${ctx.PAUSE_ICON}<span>Pause</span></button>
      <svg viewBox="0 0 660 220" role="img" aria-label="Comparison of reportable versus non-reportable property damage under FAA Part 107.9">
        <!-- Left Box: What Was Damaged -->
        <rect x="22" y="20" width="296" height="180" rx="8" fill="#FFFFFF" stroke="#DDD8CC" stroke-width="1.2" />
        <text id="acc-item-title" x="170" y="42" text-anchor="middle" fill="#171715" font-family="Public Sans, sans-serif" font-size="10.5" font-weight="700">YOUR OWN DRONE ($1,200)</text>

        <!-- Icon: Drone vs. Car -->
        <g id="acc-icon-drone" transform="translate(170, 114)">
          <line x1="-44" y1="0" x2="44" y2="0" stroke="#171715" stroke-width="3.5" stroke-linecap="round" />
          <circle cx="-36" cy="-10" r="10" fill="#EEF3FC" stroke="#1D4ED8" stroke-width="1.6" />
          <circle cx="36" cy="-10" r="10" fill="#EEF3FC" stroke="#1D4ED8" stroke-width="1.6" />
          <rect x="-15" y="-10" width="30" height="20" rx="4" fill="#171715" />
          <text x="0" y="42" text-anchor="middle" fill="#5B5852" font-family="Public Sans, sans-serif" font-size="9.5">No injuries · Empty field</text>
        </g>

        <g id="acc-icon-car" transform="translate(170, 114)" opacity="0">
          <path d="M -52 8 L -42 -16 L 26 -16 L 44 4 L 54 8 L 54 22 L -52 22 Z" fill="#FAEEF3" stroke="#B4235B" stroke-width="2" />
          <circle cx="-28" cy="22" r="9" fill="#171715" />
          <circle cx="30" cy="22" r="9" fill="#171715" />
          <text x="0" y="48" text-anchor="middle" fill="#5B5852" font-family="Public Sans, sans-serif" font-size="9.5">Other person’s property</text>
        </g>

        <!-- Right Box: FAA Reportable Threshold Gauge -->
        <rect x="342" y="20" width="296" height="180" rx="8" fill="#FFFFFF" stroke="#DDD8CC" stroke-width="1.2" />
        <text x="490" y="42" text-anchor="middle" fill="#171715" font-family="Public Sans, sans-serif" font-size="10.5" font-weight="700">REPORTABLE PROPERTY DAMAGE</text>

        <!-- $500 Threshold Ruler -->
        <rect x="366" y="76" width="248" height="20" rx="5" fill="#F4F1EA" stroke="#DDD8CC" stroke-width="1" />
        <rect id="acc-bar" x="366" y="76" width="0" height="20" rx="5" fill="#B4235B" />
        <line x1="490" y1="66" x2="490" y2="106" stroke="#171715" stroke-width="2" stroke-dasharray="4 3" />
        <text x="490" y="122" text-anchor="middle" fill="#171715" font-family="Courier Prime, monospace" font-size="10.5" font-weight="700">$500 Threshold</text>

        <rect id="acc-verdict-box" x="366" y="140" width="248" height="40" rx="7" fill="#EAF3EE" stroke="#1E6B45" stroke-width="1.3" />
        <text id="acc-verdict-txt" x="490" y="164" text-anchor="middle" fill="#1E6B45" font-family="Public Sans, sans-serif" font-size="10.5" font-weight="700">FAA Report NOT Required</text>
      </svg>

      <div id="acc-hud" class="canvas-hud"></div>
    </div>

    <div class="quiz-section">
      <div class="quiz-row">
        <span class="quiz-label">Property damage must be reported to the FAA when it exceeds:</span>
        <button type="button" class="choice-btn" data-ans="500_10">$500 (excluding the drone) within 10 days</button>
        <button type="button" class="choice-btn" data-ans="500_all">$500 (including the drone) within 24 hours</button>
        <button type="button" class="choice-btn" data-ans="1000_30">$1,000 within 30 days</button>
      </div>
      <span id="acc-feedback" class="feedback-note"></span>
    </div>
  `;

  const toggleBtn = document.getElementById('acc-toggle-btn');
  const itemTitle = document.getElementById('acc-item-title');
  const iconDrone = document.getElementById('acc-icon-drone');
  const iconCar = document.getElementById('acc-icon-car');
  const barEl = document.getElementById('acc-bar');
  const verdictBox = document.getElementById('acc-verdict-box');
  const verdictTxt = document.getElementById('acc-verdict-txt');
  const hud = document.getElementById('acc-hud');

  function updateScenUI() {
    const isProp = st.scenario === 'property';
    container.querySelectorAll('.seg-btn').forEach(b => b.classList.toggle('active', b.dataset.scen === st.scenario));
    itemTitle.textContent = isProp ? 'PARKED CAR WINDSHIELD ($600)' : 'YOUR OWN DRONE ($1,200)';
    iconDrone.setAttribute('opacity', isProp ? '0' : '1');
    iconCar.setAttribute('opacity', isProp ? '1' : '0');

    if (isProp) {
      verdictBox.setAttribute('fill', '#FAEEF3');
      verdictBox.setAttribute('stroke', '#B4235B');
      verdictTxt.setAttribute('fill', '#B4235B');
      verdictTxt.textContent = 'REPORT TO FAA WITHIN 10 DAYS';
      hud.innerHTML = '<span class="canvas-hud-primary">$600 to another person’s car → Reportable</span><span class="canvas-hud-sub">Exceeds $500 to non-drone property; file via FAA DroneZone within 10 calendar days.</span>';
    } else {
      verdictBox.setAttribute('fill', '#EAF3EE');
      verdictBox.setAttribute('stroke', '#1E6B45');
      verdictTxt.setAttribute('fill', '#1E6B45');
      verdictTxt.textContent = 'FAA Report NOT Required ($0 Other Property)';
      hud.innerHTML = '<span class="canvas-hud-primary">Damage to your own drone does NOT count</span><span class="canvas-hud-sub">Even if a $1,200 drone is totaled, no FAA report is needed if nobody was hurt and no other property was damaged.</span>';
    }
  }

  const loop = ctx.createLoopAnimation(2600, 1200, t => {
    const isProp = st.scenario === 'property';
    const targetW = isProp ? 168 : 6;
    const w = targetW * ctx.easeInOut(t);
    barEl.setAttribute('width', w.toFixed(1));
  }, toggleBtn);

  container.querySelectorAll('.seg-btn').forEach(btn => {
    btn.addEventListener('click', () => { st.scenario = btn.dataset.scen; updateScenUI(); });
  });
  toggleBtn.addEventListener('click', () => loop.toggle());

  function syncQuiz() {
    container.querySelectorAll('.choice-btn').forEach(btn => {
      const val = btn.dataset.ans;
      btn.classList.remove('correct', 'wrong');
      if (st.chosen === val) btn.classList.add(val === '500_10' ? 'correct' : 'wrong');
    });
    const fb = document.getElementById('acc-feedback');
    fb.textContent = st.feedback;
    fb.className = 'feedback-note ' + st.feedbackType;
  }

  container.querySelectorAll('.choice-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const ans = btn.dataset.ans;
      st.chosen = ans;
      if (ans === '500_10') {
        st.scenario = 'property';
        st.feedback = 'Correct — report to the FAA within 10 calendar days when damage to property other than the drone exceeds $500 (or on any serious injury).';
        st.feedbackType = 'ok';
        ctx.markSolved('accident');
      } else {
        st.feedback = 'Not quite. Under 14 CFR 107.9, the threshold is over $500 to property other than the drone, reported within 10 calendar days.';
        st.feedbackType = 'err';
      }
      updateScenUI();
      syncQuiz();
    });
  });

  updateScenUI();
  syncQuiz();
}
