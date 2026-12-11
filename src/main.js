import './styles/main.css';
import { ARSET_DECK, createInitialArsetState, mountArsetCard } from './decks/arset.js';
import { PART107_EXTRA_CARDS, PART107_EXTRA_ANSWERS, PART107_EXTRA_IDS, createInitialPart107ExtraState, mountPart107ExtraCard } from './decks/part107-extra.js';
import { compileNotesLocally, mountTemplateCard, SAMPLE_CERT_TITLE, SAMPLE_CERT_NOTES } from './decks/templates.js';

function escHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const STORAGE_KEY = 'loci_progress_v2';
const CUSTOM_DECKS_KEY = 'loci_custom_decks_v1';

let activeLoop = null;

const PAUSE_ICON = '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><rect x="3.5" y="2.8" width="3.2" height="10.4" rx="0.8"/><rect x="9.3" y="2.8" width="3.2" height="10.4" rx="0.8"/></svg>';
const PLAY_ICON = '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><polygon points="4.5,2.6 13,8 4.5,13.4"/></svg>';

function stopActiveAnimation() {
  if (activeLoop) {
    if (activeLoop.rafId !== null) cancelAnimationFrame(activeLoop.rafId);
    activeLoop = null;
  }
}

function createLoopAnimation(cycleMs, holdMs, onFrame, toggleBtnEl) {
  stopActiveAnimation();
  const totalMs = cycleMs + holdMs;
  const loop = {
    paused: false,
    elapsed: 0,
    lastNow: performance.now(),
    rafId: null,
    syncBtn() {
      if (!toggleBtnEl) return;
      toggleBtnEl.innerHTML = loop.paused
        ? PLAY_ICON + '<span>Play</span>'
        : PAUSE_ICON + '<span>Pause</span>';
      toggleBtnEl.setAttribute('aria-pressed', String(loop.paused));
    },
    pause() {
      loop.paused = true;
      if (loop.rafId !== null) {
        cancelAnimationFrame(loop.rafId);
        loop.rafId = null;
      }
      loop.syncBtn();
    },
    play() {
      if (!loop.paused && loop.rafId !== null) return;
      loop.paused = false;
      loop.lastNow = performance.now();
      loop.syncBtn();
      loop.rafId = requestAnimationFrame(tick);
    },
    toggle() {
      if (loop.paused) loop.play();
      else loop.pause();
    }
  };

  function tick(now) {
    if (loop.paused || activeLoop !== loop) return;
    const dt = Math.min(80, now - loop.lastNow);
    loop.lastNow = now;
    loop.elapsed = (loop.elapsed + dt) % totalMs;
    const t = Math.min(1, loop.elapsed / cycleMs);
    onFrame(t);
    loop.rafId = requestAnimationFrame(tick);
  }

  activeLoop = loop;
  loop.syncBtn();
  onFrame(0);
  loop.rafId = requestAnimationFrame(tick);
  return loop;
}

function easeInOut(t) {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

const CARDS = [
  {
    id: 'halo',
    shortLabel: '01 Tower Halo',
    category: 'Altitude Limits · Regulations',
    title: 'The 400-Foot Structure Halo',
    challenge: 'You are inspecting a 300 ft radio tower from within 400 ft of it. What is the highest legal altitude you can fly?',
    takeaway: 'You can fly up to 400 ft above any structure as long as you stay within a 400 ft horizontal radius of it — so a 300 ft tower raises your local ceiling to 700 ft.',
    why: 'Manned aircraft must stay well clear of tall towers and buildings, creating a protected vertical pocket around structures so drone pilots can safely inspect rooftops and antennas.'
  },
  {
    id: 'airspace',
    shortLabel: '02 Airspace',
    category: 'Airspace & Charts',
    title: 'Controlled vs. Open Airspace',
    challenge: 'Watch the drone sweep from a major hub to open country. Which airspace class requires NO airport permission to fly?',
    takeaway: 'Class G is uncontrolled "open sky" where drone pilots can fly without airport authorization. Classes B, C, D, and surface Class E require prior ATC / LAANC approval.',
    why: 'Controlled airspace protects arriving and departing manned aircraft near airports. Knowing which chart lines mark controlled zones keeps you clear of busy approach paths.'
  },
  {
    id: 'people',
    shortLabel: '03 Over People',
    category: 'Crowd Rules · Regulations',
    title: 'Flying Over People: 4 Tiers',
    challenge: 'Switch through all 4 tiers in the scene below. Which tier is NEVER allowed to fly over an open-air crowd like a park festival?',
    takeaway: 'Tier 3 (Cat 3) drones carry higher impact energy and are strictly barred from open-air crowds — they may only fly over people inside a closed or fenced site where everyone is briefed or under cover.',
    why: 'The FAA matches drone weight and kinetic energy to crowd exposure: lighter or certified aircraft may fly over open gatherings, while heavier uncertified Tier 3 drones require a controlled site.'
  },
  {
    id: 'weather',
    shortLabel: '04 Weather',
    category: 'Weather & Visibility',
    title: 'Reading a Weather Report (METAR)',
    challenge: 'Step through the weather report left-to-right and watch the cloud-buffer diagram. Under BKN008, what is the highest legal height you can fly?',
    takeaway: 'Cloud heights in METARs are listed in hundreds of feet above ground (BKN008 = 800 ft). Staying 500 ft below clouds caps your max legal altitude at 300 ft.',
    why: 'Part 107 requires at least 3 statute miles of visibility and 500 ft of vertical space below clouds so you can see and avoid manned aircraft descending out of a low cloud layer.'
  },
  {
    id: 'traffic',
    shortLabel: '05 Traffic Pattern',
    category: 'Airport Operations',
    title: 'Non-Towered Airport Traffic & Radio',
    challenge: 'Follow the airplane around Runway 27 (or tap any leg below to pause on it). Unless marked otherwise, which way are traffic turns always made?',
    takeaway: 'Standard airport traffic patterns use left-hand turns. Right-hand turns are only used when specifically marked (such as "RP" on a chart or in the Chart Supplement).',
    why: 'Listening to the local radio frequency (CTAF) lets you picture exactly where manned airplanes are turning—downwind, base, or final—so you can keep your drone well clear.'
  },
  {
    id: 'remoteid',
    shortLabel: '06 Remote ID',
    category: 'Identification · Part 89',
    title: 'Remote ID Compliance',
    challenge: 'You want to fly a registered 1.2 lb drone outside a FRIA with NO built-in Standard Remote ID. Choose an option below to test what makes the flight legal.',
    takeaway: 'Any drone that must be registered (0.55 lb or more, or flown under Part 107) needs Standard Remote ID, an attachable Broadcast Module (visual line-of-sight only), or must fly inside an FAA-approved FRIA.',
    why: 'Remote ID acts like a digital license plate in the sky, broadcasting the drone’s position and takeoff/operator location so airspace users and authorities can identify active flights.'
  },
  {
    id: 'night',
    shortLabel: '07 Night Ops',
    category: 'Night & Twilight · Regulations',
    title: 'Night Flying & Anti-Collision Lights',
    challenge: 'Watch the sunset-to-night timeline and strobe range below. How far away must your anti-collision lights be visible to fly at night or during civil twilight?',
    takeaway: 'Flying during civil twilight (30 minutes before sunrise or after sunset) or at night requires anti-collision lighting visible for at least 3 statute miles with a flash rate sufficient to avoid a collision.',
    why: 'Manned aircraft pilots rely on flashing strobes to spot drones against dark terrain and city lights well in advance, and you must also complete Part 107 night training.'
  },
  {
    id: 'chart',
    shortLabel: '08 Chart Traps',
    category: 'Airspace & Sectional Charts',
    title: 'Magenta Chart Markings: Surface vs. 700 ft',
    challenge: 'Compare the two magenta markings around non-towered airports. Which one means controlled airspace starts right at the ground (0 ft), requiring permission to take off?',
    takeaway: 'A dashed magenta ring means Class E controlled airspace begins at the surface (0 ft) — requiring ATC / LAANC approval. Faded magenta shading means Class E starts at 700 ft AGL, leaving Class G open sky below.',
    why: 'This is one of the most common Part 107 chart traps: both markings are magenta, yet one locks down takeoff from the ground while the other leaves the entire 0–400 ft drone layer open.'
  }
];

const AIRSPACE_LAYERS = {
  B: {
    kicker: 'Major International Hubs',
    title: 'Class B Airspace',
    desc: 'Upside-down wedding cake around the nation’s busiest airports. Air traffic control tracks every aircraft inside.',
    swatchLabel: 'Solid Chart Blue',
    swatchColor: '#1D4ED8',
    swatchDash: 'none'
  },
  C: {
    kicker: 'Busy Regional Airports',
    title: 'Class C Airspace',
    desc: 'Two-tier cake around mid-size airports with radar approach control and steady airline traffic.',
    swatchLabel: 'Solid Sectional Magenta',
    swatchColor: '#B4235B',
    swatchDash: 'none'
  },
  D: {
    kicker: 'Smaller Towered Airports',
    title: 'Class D Airspace',
    desc: 'Single cylinder from the ground up around smaller airports with an operating control tower.',
    swatchLabel: 'Dashed Chart Blue',
    swatchColor: '#1D4ED8',
    swatchDash: '5 3'
  },
  E: {
    kicker: 'Surface Transition Zone',
    title: 'Class E (Surface Area)',
    desc: 'Controlled airspace reaching the ground around non-towered airports that handle instrument approaches.',
    swatchLabel: 'Dashed Sectional Magenta',
    swatchColor: '#B4235B',
    swatchDash: '5 3'
  },
  G: {
    kicker: 'Uncontrolled Open Country',
    title: 'Class G Airspace',
    desc: 'Open sky away from busy airport surfaces — standard Part 107 rules still apply, with no tower permission required.',
    swatchLabel: 'Unshaded Open Chart',
    swatchColor: '#1E6B45',
    swatchDash: '3 3'
  }
};

const PEOPLE_TIERS = {
  1: {
    tab: 'Tier 1 (Cat 1)',
    hudTitle: '≤ 0.55 lb (250 g) · Covered blades',
    hudRule: 'Open-air crowds allowed (with Remote ID for sustained flight)'
  },
  2: {
    tab: 'Tier 2 (Cat 2)',
    hudTitle: 'Low-impact safety-tested · No exposed blades',
    hudRule: 'Open-air crowds allowed (with Remote ID for sustained flight)'
  },
  3: {
    tab: 'Tier 3 (Cat 3)',
    hudTitle: 'Heavier / higher impact energy',
    hudRule: 'Closed or fenced sites only — briefed crew or people under cover'
  },
  4: {
    tab: 'Tier 4 (Cat 4)',
    hudTitle: 'Full FAA Airworthiness Certificate',
    hudRule: 'Open-air crowds allowed per approved flight manual'
  }
};

const METAR_REPORTS = {
  default: {
    name: 'Default Report · Low Cloud Floor',
    switchLabel: 'Switch to Low-Visibility Report (2SM)',
    tokens: [
      { code: 'KTEB', critical: false, headline: 'Teterboro Airport, NJ', plain: '4-letter station ID telling you which weather station issued this report.' },
      { code: '071751Z', critical: false, headline: 'Day 7 · 17:51 UTC', plain: 'Day of the month (07) and time in universal Zulu time (17:51Z).' },
      { code: '29012G18KT', critical: false, headline: 'Wind 12 kt, Gusts 18 kt', plain: 'Wind blowing from 290° (west-northwest) at 12 knots, gusting to 18 knots.' },
      { code: '10SM', critical: true, headline: '10 Miles Visibility', plain: '10 statute miles of clear horizontal visibility — well above the 3-mile minimum.' },
      { code: 'BKN008', critical: true, headline: '800 ft Cloud Floor', plain: 'Broken cloud ceiling at 800 ft above ground (008 × 100). Part 107 requires staying 500 ft below clouds.' },
      { code: '04/M06', critical: false, headline: 'Temp 4°C · Dewpoint −6°C', plain: 'Wide 10°C spread between temperature and dewpoint means low fog risk.' },
      { code: 'A3012', critical: false, headline: 'Pressure 30.12 inHg', plain: 'Local barometric pressure setting for manned aircraft altimeters.' }
    ]
  },
  lowVis: {
    name: 'Low-Visibility Report · Mist & Fog',
    switchLabel: 'Back to Default Report (BKN008)',
    tokens: [
      { code: 'KJFK', critical: false, headline: 'JFK Airport, NY', plain: 'Station identifier for John F. Kennedy International Airport.' },
      { code: '071851Z', critical: false, headline: 'Day 7 · 18:51 UTC', plain: 'Report issued on the 7th day of the month at 18:51 UTC.' },
      { code: '18008KT', critical: false, headline: 'Wind 8 kt from South', plain: 'Steady light wind from 180° (due south) at 8 knots.' },
      { code: '2SM', critical: true, headline: '2 Miles Visibility', plain: 'Only 2 statute miles of visibility — falls short of the 3-mile legal minimum for drone flight.' },
      { code: 'OVC025', critical: true, headline: '2,500 ft Overcast', plain: 'Solid overcast cloud deck at 2,500 ft above ground (025 × 100).' },
      { code: '09/08', critical: false, headline: 'Temp 9°C · Dewpoint 8°C', plain: 'Only 1°C spread between temperature and dewpoint — classic fog and mist conditions.' },
      { code: 'A2992', critical: false, headline: 'Pressure 29.92 inHg', plain: 'Standard sea-level barometric pressure.' }
    ]
  }
};

const DECKS = {
  part107: {
    id: 'part107',
    label: 'Part 107',
    summaryTitle: 'Part 107 Complete — 12 of 12 Concepts Mastered',
    summarySub: 'You’ve covered all 5 FAA exam areas: Regulations, Airspace, Weather, Loading & Performance, and Operations.',
    cards: [...CARDS, ...PART107_EXTRA_CARDS]
  },
  arset: ARSET_DECK
};

const DECK_ORDER = ['part107', 'arset'];

const CORRECT_ANSWERS = {
  halo: '700',
  airspace: 'G',
  people: '3',
  weather: '300',
  traffic: 'left',
  remoteid: 'module',
  night: '3',
  chart: 'dashed',
  orbits: 'geo',
  column: 'column',
  resolution: 'slower',
  bands: 'reflect',
  ...PART107_EXTRA_ANSWERS
};

function shuffleIds(ids) {
  const arr = [...ids];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function getDeckById(id) {
  return DECKS[id] || state.customDecks.find(d => d.id === id) || DECKS.part107;
}

function getActiveDeck() {
  return getDeckById(state.activeDeckId);
}

function getCorrectAnswer(cardId) {
  if (CORRECT_ANSWERS[cardId]) return CORRECT_ANSWERS[cardId];
  for (const d of state.customDecks) {
    const found = d.cards.find(c => c.id === cardId);
    if (found) return found.correctAnswer;
  }
  return null;
}

function getCustomCardState(cardId) {
  if (!state.customCardState[cardId]) {
    state.customCardState[cardId] = { chosen: null, feedback: '', feedbackType: '' };
  }
  return state.customCardState[cardId];
}

const state = {
  mode: 'study',
  test: { deckId: 'part107', order: [], index: 0, answers: {}, showResults: false },
  activeDeckId: 'part107',
  deckIndex: { part107: 0, arset: 0 },
  arset: createInitialArsetState(),
  part107Extra: createInitialPart107ExtraState(),
  customDecks: [],
  customCardState: {},
  currentIndex: 0,
  solved: { halo: false, airspace: false, people: false, weather: false, traffic: false, remoteid: false, night: false, chart: false, orbits: false, column: false, resolution: false, bands: false, loadfactor: false, density: false, clouds: false, accident: false },
  revealed: { halo: false, airspace: false, people: false, weather: false, traffic: false, remoteid: false, night: false, chart: false, orbits: false, column: false, resolution: false, bands: false, loadfactor: false, density: false, clouds: false, accident: false },
  halo: { distance: 550, altitude: 400, chosen: null, feedback: '', feedbackType: '' },
  airspace: { selected: 'B', chosen: null, feedback: '', feedbackType: '' },
  people: { tier: 1, chosen: null, feedback: '', feedbackType: '' },
  weather: { reportKey: 'default', selectedTokenIdx: 0, chosen: null, feedback: '', feedbackType: '' },
  traffic: { direction: 'left', chosen: null, feedback: '', feedbackType: '' },
  remoteid: { chosen: null, feedback: '', feedbackType: '' },
  night: { chosen: null, feedback: '', feedbackType: '' },
  chart: { zone: 'dashed', chosen: null, feedback: '', feedbackType: '' }
};

function saveCustomDecks() {
  try {
    localStorage.setItem(CUSTOM_DECKS_KEY, JSON.stringify(state.customDecks));
    return true;
  } catch (err) {
    console.error('Storage quota exceeded:', err);
    return false;
  }
}

function loadProgress() {
  try {
    const rawCustom = localStorage.getItem(CUSTOM_DECKS_KEY);
    if (rawCustom) {
      const parsed = JSON.parse(rawCustom);
      if (Array.isArray(parsed)) state.customDecks = parsed;
    }
  } catch {}
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw);
    if (saved && typeof saved === 'object') {
      if (saved.solved) Object.assign(state.solved, saved.solved);
      if (saved.revealed) Object.assign(state.revealed, saved.revealed);
      if (saved.activeDeckId && (DECKS[saved.activeDeckId] || state.customDecks.some(d => d.id === saved.activeDeckId))) {
        state.activeDeckId = saved.activeDeckId;
      }
      if (saved.deckIndex && typeof saved.deckIndex === 'object') {
        Object.assign(state.deckIndex, saved.deckIndex);
      }
    }
  } catch {}
}

function saveProgress() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      activeDeckId: state.activeDeckId,
      deckIndex: state.deckIndex,
      solved: state.solved,
      revealed: state.revealed
    }));
  } catch {}
}

function clearTransientQuiz(deck) {
  deck.cards.forEach(c => {
    const target = deck.isCustom
      ? state.customCardState[c.id]
      : (deck.id === 'arset' ? state.arset[c.id] : (state.part107Extra[c.id] || state[c.id]));
    if (target) {
      target.chosen = null;
      target.feedback = '';
      target.feedbackType = '';
    }
  });
}

function startTestSession(deckId) {
  const deck = getDeckById(deckId);
  clearTransientQuiz(deck);
  state.mode = 'test';
  state.test = {
    deckId: deck.id,
    order: shuffleIds(deck.cards.map(c => c.id)),
    index: 0,
    answers: {},
    showResults: false
  };
  renderCard();
}

function exitTestMode(jumpCardId = null) {
  const deck = getActiveDeck();
  clearTransientQuiz(deck);
  state.mode = 'study';
  state.test.showResults = false;
  if (jumpCardId) {
    const idx = deck.cards.findIndex(c => c.id === jumpCardId);
    if (idx >= 0) state.deckIndex[deck.id] = idx;
  }
  saveProgress();
  renderCard();
}

function selectDeck(nextId) {
  state.activeDeckId = nextId;
  saveProgress();
  closeModal('library-modal');
  if (state.mode === 'test') startTestSession(nextId);
  else renderCard();
}

function renderDeckSwitcher() {
  const lbl = document.getElementById('active-deck-label');
  if (lbl) lbl.textContent = getActiveDeck().label;

  document.querySelectorAll('#mode-switcher .mode-btn').forEach(btn => {
    btn.classList.toggle('is-active', btn.dataset.mode === state.mode);
  });
}

function renderLibraryModal() {
  const customList = document.getElementById('custom-decks-list');
  const presetList = document.getElementById('preset-decks-list');
  if (!customList || !presetList) return;

  if (!state.customDecks.length) {
    customList.innerHTML = `
      <div class="empty-decks-box">
        No custom decks yet. Click <strong>+ New Deck</strong> to paste your study guide, exam notes, or rules and turn them into interactive visual cards.
      </div>
    `;
  } else {
    customList.innerHTML = state.customDecks.map(d => {
      const solved = d.cards.filter(c => state.solved[c.id]).length;
      const active = d.id === state.activeDeckId;
      return `
        <div class="deck-item${active ? ' is-active' : ''}" data-deck="${d.id}">
          <div>
            <div class="deck-item-title">${escHtml(d.label)}</div>
            <div class="deck-item-meta mono">${d.cards.length} visual cards · ${solved}/${d.cards.length} solved</div>
          </div>
          <div class="deck-item-actions">
            <button type="button" class="btn btn-subtle delete-deck-btn" data-del="${d.id}" aria-label="Delete deck">Delete</button>
          </div>
        </div>
      `;
    }).join('');

    customList.querySelectorAll('.deck-item').forEach(el => {
      el.addEventListener('click', e => {
        if (e.target.closest('.delete-deck-btn')) return;
        selectDeck(el.dataset.deck);
      });
    });

    customList.querySelectorAll('.delete-deck-btn').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const delId = btn.dataset.del;
        state.customDecks = state.customDecks.filter(d => d.id !== delId);
        saveCustomDecks();
        if (state.activeDeckId === delId) {
          state.activeDeckId = 'part107';
          saveProgress();
        }
        renderLibraryModal();
        renderCard();
      });
    });
  }

  const presetDescs = {
    part107: 'FAA Remote Pilot Exam · All 5 official knowledge areas',
    arset: 'NASA Earth Observation · Orbits, air quality, resolution & infrared'
  };
  presetList.innerHTML = DECK_ORDER.map(id => {
    const d = DECKS[id];
    const solved = d.cards.filter(c => state.solved[c.id]).length;
    const active = id === state.activeDeckId;
    return `
      <div class="deck-item${active ? ' is-active' : ''}" data-deck="${id}">
        <div>
          <div class="deck-item-title">${escHtml(d.label)}</div>
          <div class="deck-item-meta">${presetDescs[id]}</div>
          <div class="deck-item-meta mono" style="margin-top:0.15rem;">${d.cards.length} cards · ${solved}/${d.cards.length} solved</div>
        </div>
        <span class="btn btn-subtle">${active ? 'Active' : 'Open'}</span>
      </div>
    `;
  }).join('');

  presetList.querySelectorAll('.deck-item').forEach(el => {
    el.addEventListener('click', () => selectDeck(el.dataset.deck));
  });
}

function openModal(id) {
  if (id === 'library-modal') renderLibraryModal();
  const el = document.getElementById(id);
  if (el) el.hidden = false;
}

function closeModal(id) {
  const el = document.getElementById(id);
  if (el) el.hidden = true;
}

function renderNav() {
  renderDeckSwitcher();
  const deck = getActiveDeck();
  const cards = deck.cards;
  const nav = document.getElementById('deck-nav');
  const scoreEl = document.getElementById('deck-score');
  const progressEl = document.getElementById('deck-progress');
  const summaryEl = document.getElementById('deck-summary');
  const prevBtn = document.getElementById('prev-btn');
  const nextBtn = document.getElementById('next-btn');

  if (state.mode === 'test') {
    const order = state.test.order;
    const total = order.length;
    const answeredCount = Object.keys(state.test.answers).length;
    const correctCount = Object.values(state.test.answers).filter(a => a.correct).length;
    const allAnswered = answeredCount === total && total > 0;

    nav.innerHTML = order.map((cid, idx) => {
      const rec = state.test.answers[cid];
      const isActive = !state.test.showResults && idx === state.test.index;
      const cls = [
        'nav-pill',
        'mono',
        isActive ? 'active' : '',
        rec ? (rec.correct ? 'solved' : 'missed') : ''
      ].filter(Boolean).join(' ');
      const mark = rec ? (rec.correct ? '✓ ' : '✕ ') : '';
      return `<button type="button" class="${cls}" data-idx="${idx}">${mark}Q${idx + 1}</button>`;
    }).join('');

    nav.querySelectorAll('.nav-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        state.test.showResults = false;
        state.test.index = Number(btn.dataset.idx);
        renderCard();
      });
    });

    if (scoreEl) {
      scoreEl.textContent = allAnswered ? `Score: ${correctCount}/${total}` : `${answeredCount}/${total} answered`;
      scoreEl.classList.toggle('all-solved', allAnswered && (correctCount / total) >= 0.7);
    }
    if (summaryEl) summaryEl.hidden = true;

    if (state.test.showResults) {
      progressEl.textContent = 'Results';
      prevBtn.disabled = false;
      nextBtn.disabled = true;
      nextBtn.textContent = 'Next Question →';
    } else {
      progressEl.textContent = `Q${state.test.index + 1} of ${total}`;
      prevBtn.disabled = state.test.index === 0;
      const isLast = state.test.index === total - 1;
      if (allAnswered) {
        nextBtn.disabled = false;
        nextBtn.textContent = isLast ? 'View Score →' : 'Next Question →';
      } else {
        nextBtn.disabled = isLast;
        nextBtn.textContent = 'Next Question →';
      }
    }
    return;
  }

  const curIdx = state.deckIndex[deck.id] || 0;
  nav.innerHTML = cards.map((card, idx) => {
    const isActive = idx === curIdx;
    const isSolved = state.solved[card.id];
    const cls = ['nav-pill', isActive ? 'active' : '', isSolved ? 'solved' : ''].filter(Boolean).join(' ');
    const mark = isSolved ? '✓ ' : '';
    return `<button type="button" class="${cls}" data-idx="${idx}">${mark}${escHtml(card.shortLabel)}</button>`;
  }).join('');

  nav.querySelectorAll('.nav-pill').forEach(btn => {
    btn.addEventListener('click', () => {
      state.deckIndex[deck.id] = Number(btn.dataset.idx);
      saveProgress();
      renderCard();
    });
  });

  const solvedCount = cards.filter(c => state.solved[c.id]).length;
  if (scoreEl) {
    scoreEl.textContent = `${solvedCount}/${cards.length} solved`;
    scoreEl.classList.toggle('all-solved', solvedCount === cards.length);
  }

  if (summaryEl) {
    summaryEl.hidden = solvedCount < cards.length;
    const stitle = document.getElementById('deck-summary-title');
    const ssub = document.getElementById('deck-summary-sub');
    if (stitle) stitle.textContent = deck.summaryTitle;
    if (ssub) ssub.textContent = deck.summarySub;
  }

  progressEl.textContent = `${curIdx + 1} of ${cards.length}`;
  prevBtn.disabled = curIdx === 0;
  nextBtn.disabled = curIdx === cards.length - 1;
  nextBtn.textContent = 'Next Card →';
}

function buildTakeawayHtml(card) {
  if (state.mode === 'test') {
    const rec = state.test.answers[card.id];
    if (!rec) {
      return `
        <div class="takeaway-locked">
          <span>Test Mode · First choice locks in your answer.</span>
        </div>
      `;
    }
    const total = state.test.order.length;
    const allDone = Object.keys(state.test.answers).length === total;
    return `
      <p class="takeaway-rule"><strong>Key takeaway:</strong> ${escHtml(card.takeaway)}</p>
      ${allDone ? '<div style="margin-top:0.35rem;"><button id="inline-view-score" type="button" class="btn btn-primary">View Exam Results →</button></div>' : ''}
    `;
  }

  const unlocked = state.solved[card.id] || state.revealed[card.id];
  if (!unlocked) {
    return `
      <div class="takeaway-locked">
        <span>Answer the challenge above to unlock the key rule.</span>
        <button id="reveal-takeaway-btn" type="button" class="btn btn-subtle">Show takeaway</button>
      </div>
    `;
  }
  return `
    <p class="takeaway-rule"><strong>Key takeaway:</strong> ${escHtml(card.takeaway)}</p>
    <details class="why-details">
      <summary>Why this matters</summary>
      <p>${escHtml(card.why)}</p>
    </details>
  `;
}

function refreshTakeaway(cardId) {
  const card = getActiveDeck().cards.find(c => c.id === cardId);
  const box = document.getElementById('takeaway-box');
  if (box && card) {
    box.innerHTML = buildTakeawayHtml(card);
    const revealBtn = document.getElementById('reveal-takeaway-btn');
    if (revealBtn) {
      revealBtn.addEventListener('click', () => {
        state.revealed[cardId] = true;
        saveProgress();
        refreshTakeaway(cardId);
      });
    }
    const scoreBtn = document.getElementById('inline-view-score');
    if (scoreBtn) {
      scoreBtn.addEventListener('click', () => {
        state.test.showResults = true;
        renderCard();
      });
    }
  }

  const bar = document.getElementById('challenge-bar');
  const tag = document.getElementById('challenge-tag');
  if (bar && tag) {
    if (state.mode === 'test') {
      const rec = state.test.answers[cardId];
      bar.className = rec && rec.correct ? 'challenge-bar is-solved' : 'challenge-bar';
      tag.textContent = rec
        ? (rec.correct ? `Question ${state.test.index + 1} · Correct ✓` : `Question ${state.test.index + 1} · Missed`)
        : `Exam Question ${state.test.index + 1} of ${state.test.order.length}`;
    } else {
      const isSolved = state.solved[cardId];
      bar.className = isSolved ? 'challenge-bar is-solved' : 'challenge-bar';
      tag.textContent = isSolved ? 'Solved ✓' : 'Challenge';
    }
  }
  renderNav();
}

function markSolved(cardId) {
  if (state.mode === 'test') return;
  state.solved[cardId] = true;
  saveProgress();
  refreshTakeaway(cardId);
}

function lockTestCardChoices(cardId) {
  const rec = state.test.answers[cardId];
  if (!rec) return;
  const rightAns = getCorrectAnswer(cardId);
  document.querySelectorAll('#card-stage .choice-btn').forEach(btn => {
    const val = btn.dataset.ans;
    btn.disabled = true;
    btn.classList.remove('correct', 'wrong', 'correct-reveal');
    if (val === rec.ans) {
      btn.classList.add(rec.correct ? 'correct' : 'wrong');
    } else if (!rec.correct && val === rightAns) {
      btn.classList.add('correct-reveal');
    }
  });
}

function renderTestResults() {
  stopActiveAnimation();
  renderNav();
  const deck = getActiveDeck();
  const order = state.test.order;
  const total = order.length;
  const correctCount = order.filter(id => state.test.answers[id]?.correct).length;
  const pct = total ? Math.round((correctCount / total) * 100) : 0;
  const passed = pct >= 70;
  const stage = document.getElementById('card-stage');

  stage.style.animation = 'none';
  void stage.offsetWidth;
  stage.style.animation = '';

  const rowsHtml = order.map((cid, i) => {
    const card = deck.cards.find(c => c.id === cid);
    const ok = Boolean(state.test.answers[cid]?.correct);
    return `
      <div class="results-row">
        <div class="results-row-left">
          <span class="results-mark ${ok ? 'ok' : 'err'}">${ok ? '✓' : '✕'}</span>
          <div>
            <div class="results-item-title">Q${i + 1} · ${escHtml(card.title)}</div>
            <div class="results-item-cat">${escHtml(card.category)}</div>
          </div>
        </div>
        <button type="button" class="btn btn-subtle review-jump-btn" data-card="${cid}">Review →</button>
      </div>
    `;
  }).join('');

  stage.innerHTML = `
    <div class="results-header">
      <div>
        <span class="card-kicker">${escHtml(deck.label)} · Shuffled Exam Report</span>
        <h2 class="results-score-big">${correctCount} / ${total} <span style="font-size:1.35rem;color:var(--ink-secondary);font-weight:500;">(${pct}%)</span></h2>
      </div>
      <span class="results-stamp ${passed ? 'pass' : 'fail'}">${passed ? 'Passing · ≥70%' : 'Needs Review · <70%'}</span>
    </div>

    <div class="results-list">${rowsHtml}</div>

    <div class="results-actions">
      <button id="retake-test-btn" type="button" class="btn btn-primary">Retake Shuffled Test</button>
      <button id="exit-test-btn" type="button" class="btn">Back to Study Mode</button>
    </div>
  `;

  document.getElementById('retake-test-btn').addEventListener('click', () => startTestSession(deck.id));
  document.getElementById('exit-test-btn').addEventListener('click', () => exitTestMode());
  stage.querySelectorAll('.review-jump-btn').forEach(btn => {
    btn.addEventListener('click', () => exitTestMode(btn.dataset.card));
  });
}

function renderCard() {
  if (state.mode === 'test' && state.test.showResults) {
    renderTestResults();
    return;
  }
  stopActiveAnimation();
  renderNav();
  const deck = getActiveDeck();
  let card;
  if (state.mode === 'test') {
    const cid = state.test.order[state.test.index] || deck.cards[0].id;
    card = deck.cards.find(c => c.id === cid) || deck.cards[0];
  } else {
    const curIdx = Math.max(0, Math.min(deck.cards.length - 1, state.deckIndex[deck.id] || 0));
    state.deckIndex[deck.id] = curIdx;
    card = deck.cards[curIdx];
  }
  const stage = document.getElementById('card-stage');
  const isSolved = state.mode === 'test' ? Boolean(state.test.answers[card.id]?.correct) : state.solved[card.id];

  // Retrigger subtle reveal animation on card switch
  stage.style.animation = 'none';
  void stage.offsetWidth;
  stage.style.animation = '';

  stage.innerHTML = `
    <header class="card-header">
      <span class="card-kicker">${escHtml(card.category)}</span>
      <h2 class="card-title">${escHtml(card.title)}</h2>
    </header>

    <div id="challenge-bar" class="challenge-bar${isSolved ? ' is-solved' : ''}">
      <span id="challenge-tag" class="challenge-tag">${state.mode === 'test' ? (state.test.answers[card.id] ? (state.test.answers[card.id].correct ? `Question ${state.test.index + 1} · Correct ✓` : `Question ${state.test.index + 1} · Missed`) : `Exam Question ${state.test.index + 1} of ${state.test.order.length}`) : (isSolved ? 'Solved ✓' : 'Challenge')}</span>
      <p class="challenge-text">${escHtml(card.challenge)}</p>
    </div>

    <div id="card-body" style="display:flex;flex-direction:column;gap:0.9rem;"></div>

    <div id="takeaway-box" class="takeaway-box">
      ${buildTakeawayHtml(card)}
    </div>
  `;

  const revealBtn = document.getElementById('reveal-takeaway-btn');
  if (revealBtn) {
    revealBtn.addEventListener('click', () => {
      state.revealed[card.id] = true;
      saveProgress();
      refreshTakeaway(card.id);
    });
  }

  const body = document.getElementById('card-body');
  if (deck.isCustom) {
    mountTemplateCard(card, body, {
      getCardState: getCustomCardState,
      createLoopAnimation,
      easeInOut,
      PAUSE_ICON,
      PLAY_ICON,
      markSolved
    });
  } else if (deck.id === 'arset') {
    mountArsetCard(card.id, body, {
      cardState: state.arset,
      createLoopAnimation,
      easeInOut,
      PAUSE_ICON,
      PLAY_ICON,
      markSolved
    });
  } else if (card.id === 'halo') mountHaloCard(body);
  else if (card.id === 'airspace') mountAirspaceCard(body);
  else if (card.id === 'people') mountPeopleCard(body);
  else if (card.id === 'weather') mountWeatherCard(body);
  else if (card.id === 'traffic') mountTrafficCard(body);
  else if (card.id === 'remoteid') mountRemoteIdCard(body);
  else if (card.id === 'night') mountNightCard(body);
  else if (card.id === 'chart') mountChartCard(body);
  else if (PART107_EXTRA_IDS.has(card.id)) {
    mountPart107ExtraCard(card.id, body, {
      cardState: state.part107Extra,
      createLoopAnimation,
      easeInOut,
      PAUSE_ICON,
      PLAY_ICON,
      markSolved
    });
  }

  if (state.mode === 'test' && state.test.answers[card.id]) {
    lockTestCardChoices(card.id);
    const scoreBtn = document.getElementById('inline-view-score');
    if (scoreBtn) {
      scoreBtn.addEventListener('click', () => {
        state.test.showResults = true;
        renderCard();
      });
    }
  }
}

// =========================================================================
// CARD 01: THE 400-FOOT STRUCTURE HALO
// =========================================================================
function mountHaloCard(container) {
  const GROUND_Y = 238;
  const TOWER_X = 94;
  const PX_X = 0.74;
  const PX_Y = 0.26;
  const distToX = d => TOWER_X + d * PX_X;
  const altToY = a => GROUND_Y - a * PX_Y;

  container.innerHTML = `
    <div class="diagram-well" data-no-swipe="true">
      <button id="halo-toggle-btn" type="button" class="replay-btn">${PAUSE_ICON}<span>Pause</span></button>
      <svg id="halo-svg" viewBox="0 0 660 270" style="cursor:crosshair;touch-action:none;" role="img" aria-label="Animated cross-section of a 300 ft radio tower and its 400 ft halo">
        ${[200, 400, 600].map(ft => `
          <line x1="56" y1="${altToY(ft)}" x2="642" y2="${altToY(ft)}" stroke="#E6E2D8" stroke-width="1" />
          <text x="50" y="${altToY(ft) + 3.5}" text-anchor="end" fill="#5C5A54" font-family="Courier Prime, monospace" font-size="10">${ft} ft</text>
        `).join('')}

        <rect x="${TOWER_X}" y="${altToY(700)}" width="${400 * PX_X}" height="${700 * PX_Y}" fill="#EEF3FC" fill-opacity="0.88" />
        <rect x="${distToX(400)}" y="${altToY(400)}" width="${300 * PX_X}" height="${400 * PX_Y}" fill="#F6F4EF" fill-opacity="0.7" />

        <path d="M ${TOWER_X} ${altToY(700)} L ${distToX(400)} ${altToY(700)} L ${distToX(400)} ${altToY(400)} L ${distToX(700)} ${altToY(400)}"
              fill="none" stroke="#1D4ED8" stroke-width="2" stroke-dasharray="6 4" />

        <text id="halo-top-label" x="${distToX(200)}" y="${altToY(700) - 9}" text-anchor="middle" fill="#1D4ED8" font-family="Public Sans, sans-serif" font-size="10.5" font-weight="700">
          ${state.solved.halo ? '300 ft tower + 400 ft buffer = 700 ft' : 'HALO CEILING · +400 ft ABOVE TOWER'}
        </text>
        <text x="${distToX(550)}" y="${altToY(400) - 8}" text-anchor="middle" fill="#5C5A54" font-family="Public Sans, sans-serif" font-size="10" font-weight="600">
          STANDARD · 400 ft
        </text>

        <g id="halo-bracket" opacity="0.55">
          <line x1="${TOWER_X + 26}" y1="${altToY(300)}" x2="${TOWER_X + 26}" y2="${altToY(700)}" stroke="#1D4ED8" stroke-width="1.6" stroke-dasharray="3 2" />
          <line x1="${TOWER_X + 20}" y1="${altToY(300)}" x2="${TOWER_X + 32}" y2="${altToY(300)}" stroke="#1D4ED8" stroke-width="1.6" />
          <line x1="${TOWER_X + 20}" y1="${altToY(700)}" x2="${TOWER_X + 32}" y2="${altToY(700)}" stroke="#1D4ED8" stroke-width="1.6" />
          <rect x="${TOWER_X + 35}" y="${altToY(515) - 10}" width="118" height="20" rx="4" fill="#FFFFFF" stroke="#C7D5F7" stroke-width="1" />
          <text x="${TOWER_X + 94}" y="${altToY(515) + 3.5}" text-anchor="middle" fill="#1D4ED8" font-family="Public Sans, sans-serif" font-size="9.5" font-weight="700">+400 ft above tower</text>
        </g>

        <line x1="${distToX(400)}" y1="${altToY(700)}" x2="${distToX(400)}" y2="${GROUND_Y}" stroke="#1D4ED8" stroke-opacity="0.35" stroke-width="1.2" stroke-dasharray="3 3" />

        <line x1="56" y1="${GROUND_Y}" x2="642" y2="${GROUND_Y}" stroke="#181816" stroke-width="1.5" />
        <text x="${TOWER_X}" y="${GROUND_Y + 17}" text-anchor="middle" fill="#5C5A54" font-family="Courier Prime, monospace" font-size="10">0 ft</text>
        <text x="${distToX(400)}" y="${GROUND_Y + 17}" text-anchor="middle" fill="#1D4ED8" font-family="Courier Prime, monospace" font-size="10" font-weight="700">400 ft radius</text>
        <text x="${distToX(700)}" y="${GROUND_Y + 17}" text-anchor="middle" fill="#5C5A54" font-family="Courier Prime, monospace" font-size="10">700 ft</text>

        <g>
          <polygon points="${TOWER_X - 11},${GROUND_Y} ${TOWER_X + 11},${GROUND_Y} ${TOWER_X + 2.5},${altToY(300)} ${TOWER_X - 2.5},${altToY(300)}"
                   fill="#FFFFFF" stroke="#181816" stroke-width="1.4" />
          <line x1="${TOWER_X - 8}" y1="${GROUND_Y - 22}" x2="${TOWER_X + 6}" y2="${GROUND_Y - 40}" stroke="#5C5A54" stroke-width="1" />
          <line x1="${TOWER_X + 8}" y1="${GROUND_Y - 22}" x2="${TOWER_X - 6}" y2="${GROUND_Y - 40}" stroke="#5C5A54" stroke-width="1" />
          <line x1="${TOWER_X - 5}" y1="${GROUND_Y - 44}" x2="${TOWER_X + 4}" y2="${GROUND_Y - 64}" stroke="#5C5A54" stroke-width="1" />
          <circle cx="${TOWER_X}" cy="${altToY(300)}" r="3.5" fill="#181816" />
          <text x="${TOWER_X - 16}" y="${altToY(300) + 4}" text-anchor="end" fill="#181816" font-family="Public Sans, sans-serif" font-size="10" font-weight="700">300 ft</text>
        </g>

        <line id="halo-guide-x" x1="0" y1="0" x2="0" y2="0" stroke="#5C5A54" stroke-opacity="0.32" stroke-width="1" stroke-dasharray="3 3" />
        <line id="halo-guide-y" x1="0" y1="0" x2="0" y2="0" stroke="#5C5A54" stroke-opacity="0.32" stroke-width="1" stroke-dasharray="3 3" />

        <g id="halo-drone" style="cursor:grab;">
          <circle id="halo-drone-ring" cx="0" cy="0" r="15" fill="#EEF3FC" stroke="#1D4ED8" stroke-width="1.8" />
          <line x1="-10" y1="-2" x2="10" y2="-2" stroke="#181816" stroke-width="2" stroke-linecap="round" />
          <line x1="-12" y1="-5.5" x2="-6" y2="-5.5" stroke="#181816" stroke-width="1.6" stroke-linecap="round" />
          <line x1="6" y1="-5.5" x2="12" y2="-5.5" stroke="#181816" stroke-width="1.6" stroke-linecap="round" />
          <rect x="-4" y="-3.5" width="8" height="5" rx="1.5" fill="#181816" />
          <text id="halo-drone-label" x="0" y="-20" text-anchor="middle" fill="#181816" font-family="Courier Prime, monospace" font-size="10.5" font-weight="700"></text>
        </g>
      </svg>

      <div class="canvas-hud">
        <span class="canvas-hud-primary mono">Tower: 300 ft · Halo radius: 400 ft</span>
        <span id="halo-live-pos" class="canvas-hud-sub mono">Drag drone or use sliders below</span>
      </div>
    </div>

    <div class="slider-grid" data-no-swipe="true">
      <label class="slider-field">
        <span class="slider-label-row">
          <span>Distance from Tower</span>
          <strong id="halo-dist-lbl" class="mono">550 ft</strong>
        </span>
        <input id="halo-dist-slider" type="range" min="0" max="700" step="5" value="550" />
      </label>
      <label class="slider-field">
        <span class="slider-label-row">
          <span>Height Above Ground</span>
          <strong id="halo-alt-lbl" class="mono">400 ft</strong>
        </span>
        <input id="halo-alt-slider" type="range" min="0" max="800" step="5" value="400" />
      </label>
    </div>

    <div class="quiz-section">
      <div class="quiz-row">
        <span class="quiz-label">Highest legal altitude within 400 ft of the 300 ft tower:</span>
        <button type="button" class="choice-btn mono" data-ans="400">400 ft</button>
        <button type="button" class="choice-btn mono" data-ans="600">600 ft</button>
        <button type="button" class="choice-btn mono" data-ans="700">700 ft</button>
      </div>
      <span id="halo-feedback" class="feedback-note"></span>
    </div>
  `;

  const svg = document.getElementById('halo-svg');
  const toggleBtn = document.getElementById('halo-toggle-btn');
  const distSlider = document.getElementById('halo-dist-slider');
  const altSlider = document.getElementById('halo-alt-slider');
  const droneGroup = document.getElementById('halo-drone');
  const droneRing = document.getElementById('halo-drone-ring');
  const droneLabel = document.getElementById('halo-drone-label');
  const bracketEl = document.getElementById('halo-bracket');
  const guideX = document.getElementById('halo-guide-x');
  const guideY = document.getElementById('halo-guide-y');

  function renderHaloVisual(d, a, isAnimFrame = false) {
    const inHalo = d <= 400;
    const ceiling = inHalo ? 700 : 400;
    const legal = a <= ceiling;
    const x = distToX(d);
    const y = altToY(a);

    droneGroup.setAttribute('transform', 'translate(' + x.toFixed(1) + ', ' + y.toFixed(1) + ')');
    droneRing.setAttribute('fill', legal ? '#EEF3FC' : '#F6F4EF');
    droneRing.setAttribute('stroke', legal ? '#1D4ED8' : '#181816');
    droneLabel.textContent = (isAnimFrame && !state.solved.halo && a > 420) ? '+400 ft halo' : Math.round(a) + ' ft';
    bracketEl.setAttribute('opacity', inHalo ? '1' : '0.35');

    guideX.setAttribute('x1', x);
    guideX.setAttribute('y1', y + 15);
    guideX.setAttribute('x2', x);
    guideX.setAttribute('y2', GROUND_Y);

    guideY.setAttribute('x1', 56);
    guideY.setAttribute('y1', y);
    guideY.setAttribute('x2', x - 15);
    guideY.setAttribute('y2', y);

    distSlider.value = Math.round(d);
    altSlider.value = Math.round(a);
    document.getElementById('halo-dist-lbl').textContent = Math.round(d) + ' ft';
    document.getElementById('halo-alt-lbl').textContent =
      (isAnimFrame && !state.solved.halo && a > 420) ? 'Top of halo' : Math.round(a) + ' ft';
    document.getElementById('halo-live-pos').textContent =
      (isAnimFrame && !state.solved.halo && a > 420)
        ? 'Drone: ' + Math.round(d) + ' ft out · Halo top'
        : 'Drone: ' + Math.round(d) + ' ft out · ' + Math.round(a) + ' ft high';
  }

  const haloLoop = createLoopAnimation(4400, 1500, t => {
    let d, a;
    if (t < 0.25) {
      const p = easeInOut(t / 0.25);
      d = 550 - 350 * p;
      a = 400;
    } else if (t < 0.50) {
      const p = easeInOut((t - 0.25) / 0.25);
      d = 200;
      a = 400 + 300 * p;
    } else if (t < 0.68) {
      d = 200;
      a = 700;
    } else {
      const p = easeInOut((t - 0.68) / 0.32);
      d = 200 + 340 * p;
      a = 700 - 300 * p;
    }
    state.halo.distance = Math.round(d);
    state.halo.altitude = Math.round(a);
    renderHaloVisual(d, a, true);
  }, toggleBtn);

  function syncHaloQuiz() {
    container.querySelectorAll('.choice-btn').forEach(btn => {
      const val = btn.dataset.ans;
      btn.classList.remove('correct', 'wrong');
      if (state.halo.chosen === val) btn.classList.add(val === '700' ? 'correct' : 'wrong');
    });
    const fb = document.getElementById('halo-feedback');
    fb.textContent = state.halo.feedback;
    fb.className = 'feedback-note ' + state.halo.feedbackType;
    const topLbl = document.getElementById('halo-top-label');
    if (topLbl && state.solved.halo) topLbl.textContent = '300 ft tower + 400 ft buffer = 700 ft';
  }

  toggleBtn.addEventListener('click', () => haloLoop.toggle());
  distSlider.addEventListener('input', () => {
    haloLoop.pause();
    state.halo.distance = Number(distSlider.value);
    renderHaloVisual(state.halo.distance, state.halo.altitude, false);
  });
  altSlider.addEventListener('input', () => {
    haloLoop.pause();
    state.halo.altitude = Number(altSlider.value);
    renderHaloVisual(state.halo.distance, state.halo.altitude, false);
  });

  let dragging = false;
  function updateFromPointer(e) {
    const rect = svg.getBoundingClientRect();
    const sx = ((e.clientX - rect.left) / rect.width) * 660;
    const sy = ((e.clientY - rect.top) / rect.height) * 270;
    state.halo.distance = Math.max(0, Math.min(700, Math.round((sx - TOWER_X) / PX_X / 5) * 5));
    state.halo.altitude = Math.max(0, Math.min(800, Math.round((GROUND_Y - sy) / PX_Y / 5) * 5));
    renderHaloVisual(state.halo.distance, state.halo.altitude, false);
  }

  svg.addEventListener('pointerdown', e => {
    haloLoop.pause();
    dragging = true;
    if (svg.setPointerCapture) svg.setPointerCapture(e.pointerId);
    updateFromPointer(e);
  });
  svg.addEventListener('pointermove', e => { if (dragging) updateFromPointer(e); });
  svg.addEventListener('pointerup', e => {
    dragging = false;
    if (svg.releasePointerCapture) svg.releasePointerCapture(e.pointerId);
  });
  svg.addEventListener('pointercancel', () => { dragging = false; });

  container.querySelectorAll('.choice-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const ans = btn.dataset.ans;
      state.halo.chosen = ans;
      if (ans === '700') {
        state.halo.feedback = 'Correct — 300 ft tower + 400 ft buffer = 700 ft max legal height.';
        state.halo.feedbackType = 'ok';
        markSolved('halo');
      } else {
        state.halo.feedback = 'Not quite. Add the 400 ft halo buffer on top of the 300 ft tower.';
        state.halo.feedbackType = 'err';
      }
      syncHaloQuiz();
    });
  });

  syncHaloQuiz();
}

// =========================================================================
// CARD 02: AIRSPACE LAYERS
// =========================================================================
function mountAirspaceCard(container) {
  container.innerHTML = `
    <div class="diagram-well">
      <button id="airspace-toggle-btn" type="button" class="replay-btn">${PAUSE_ICON}<span>Pause</span></button>
      <svg id="airspace-svg" viewBox="0 0 660 255" role="img" aria-label="Animated cross-section of Class B, C, D, E, and G airspace">
        <g class="airspace-hit" data-layer="G">
          <rect x="20" y="176" width="620" height="50" fill="#EAF3EE" stroke="#1E6B45" stroke-width="1.2" stroke-dasharray="4 3" />
          <text x="562" y="218" text-anchor="start" fill="#181816" font-family="Public Sans, sans-serif" font-size="11.5" font-weight="700">Class G</text>
        </g>

        <g class="airspace-hit" data-layer="E">
          <rect x="444" y="134" width="110" height="92" fill="#FAEEF3" stroke="#B4235B" stroke-width="1.8" stroke-dasharray="5 4" />
          <text x="499" y="160" text-anchor="middle" fill="#B4235B" font-family="Public Sans, sans-serif" font-size="11.5" font-weight="700">Class E</text>
          <text x="499" y="173" text-anchor="middle" fill="#5C5A54" font-family="Public Sans, sans-serif" font-size="8.8">Transition</text>
        </g>

        <g class="airspace-hit" data-layer="B">
          <path d="M 32 24 L 212 24 L 212 78 L 180 78 L 180 132 L 152 132 L 152 226 L 92 226 L 92 132 L 64 132 L 64 78 L 32 78 Z"
                fill="#EEF3FC" stroke="#1D4ED8" stroke-width="2.2" />
          <text x="122" y="58" text-anchor="middle" fill="#1D4ED8" font-family="Public Sans, sans-serif" font-size="12.5" font-weight="700">Class B</text>
          <text x="122" y="71" text-anchor="middle" fill="#5C5A54" font-family="Public Sans, sans-serif" font-size="9">Major Hub</text>
        </g>

        <g class="airspace-hit" data-layer="C">
          <path d="M 232 92 L 352 92 L 352 144 L 322 144 L 322 226 L 262 226 L 262 144 L 232 144 Z"
                fill="#FAEEF3" stroke="#B4235B" stroke-width="2.2" />
          <text x="292" y="122" text-anchor="middle" fill="#B4235B" font-family="Public Sans, sans-serif" font-size="12" font-weight="700">Class C</text>
          <text x="292" y="135" text-anchor="middle" fill="#5C5A54" font-family="Public Sans, sans-serif" font-size="9">Regional</text>
        </g>

        <g class="airspace-hit" data-layer="D">
          <rect x="366" y="134" width="66" height="92" fill="#EEF3FC" stroke="#1D4ED8" stroke-width="2" stroke-dasharray="6 4" />
          <text x="399" y="160" text-anchor="middle" fill="#1D4ED8" font-family="Public Sans, sans-serif" font-size="11.5" font-weight="700">Class D</text>
          <text x="399" y="173" text-anchor="middle" fill="#5C5A54" font-family="Public Sans, sans-serif" font-size="8.8">Towered</text>
        </g>

        <g transform="translate(122, 226)">
          <rect x="-4" y="-20" width="8" height="20" fill="#181816" />
          <polygon points="-8,-20 8,-20 6,-27 -6,-27" fill="#1D4ED8" />
        </g>

        <g id="airspace-radio" opacity="0">
          <circle id="radio-wave-1" cx="122" cy="192" r="14" fill="none" stroke="#1D4ED8" stroke-width="1.6" />
          <circle id="radio-wave-2" cx="122" cy="192" r="24" fill="none" stroke="#1D4ED8" stroke-width="1.2" />
          <line id="radio-beam" x1="122" y1="192" x2="122" y2="192" stroke="#1D4ED8" stroke-width="1.2" stroke-dasharray="3 3" opacity="0.55" />
        </g>

        <g id="airspace-drone" transform="translate(88, 188)">
          <rect id="airspace-drone-badge" x="-44" y="-42" width="88" height="17" rx="8.5" fill="#EEF3FC" stroke="#1D4ED8" stroke-width="1" />
          <text id="airspace-drone-status" x="0" y="-30.5" text-anchor="middle" fill="#1D4ED8" font-family="Public Sans, sans-serif" font-size="8.8" font-weight="700">Radio contact</text>
          <circle cx="0" cy="0" r="9.5" fill="#FFFFFF" stroke="#181816" stroke-width="1.5" />
          <line x1="-5.5" y1="0" x2="5.5" y2="0" stroke="#181816" stroke-width="1.8" stroke-linecap="round" />
          <circle cx="0" cy="0" r="2.4" fill="#1D4ED8" />
        </g>

        <line x1="20" y1="226" x2="640" y2="226" stroke="#181816" stroke-width="1.5" />
        <text x="122" y="244" text-anchor="middle" fill="#5C5A54" font-family="Public Sans, sans-serif" font-size="9.5">Major Hub</text>
        <text x="292" y="244" text-anchor="middle" fill="#5C5A54" font-family="Public Sans, sans-serif" font-size="9.5">Regional</text>
        <text x="399" y="244" text-anchor="middle" fill="#5C5A54" font-family="Public Sans, sans-serif" font-size="9.5">Small Tower</text>
        <text x="598" y="244" text-anchor="middle" fill="#5C5A54" font-family="Public Sans, sans-serif" font-size="9.5">Open Country</text>
      </svg>

      <div id="airspace-hud" class="canvas-hud"></div>
    </div>

    <div class="quiz-section">
      <div class="quiz-row">
        <span class="quiz-label">Requires NO airport permission:</span>
        ${['B', 'C', 'D', 'E', 'G'].map(cls => `<button type="button" class="choice-btn" data-ans="${cls}">Class ${cls}</button>`).join('')}
      </div>
      <span id="airspace-feedback" class="feedback-note"></span>
    </div>
  `;

  const svg = document.getElementById('airspace-svg');
  const toggleBtn = document.getElementById('airspace-toggle-btn');
  const layers = svg.querySelectorAll('.airspace-hit');
  const drone = document.getElementById('airspace-drone');
  const droneBadge = document.getElementById('airspace-drone-badge');
  const droneStatus = document.getElementById('airspace-drone-status');
  const radioGroup = document.getElementById('airspace-radio');
  const wave1 = document.getElementById('radio-wave-1');
  const wave2 = document.getElementById('radio-wave-2');
  const beam = document.getElementById('radio-beam');

  function updateAirspaceInspect() {
    const key = state.airspace.selected;
    const info = AIRSPACE_LAYERS[key];

    layers.forEach(g => {
      g.style.opacity = g.dataset.layer === key ? '1' : '0.72';
    });

    document.getElementById('airspace-hud').innerHTML = `
      <div>
        <div class="canvas-hud-primary">${info.title} · <span style="font-weight:400;color:var(--ink-secondary);">${info.kicker}</span></div>
        <div class="canvas-hud-sub">${info.desc}</div>
      </div>
      <span class="chart-swatch">
        <svg width="24" height="8" viewBox="0 0 24 8" aria-hidden="true">
          <line x1="0" y1="4" x2="24" y2="4" stroke="${info.swatchColor}" stroke-width="2.6" stroke-dasharray="${info.swatchDash}" />
        </svg>
        <span>${info.swatchLabel}</span>
      </span>
    `;
  }

  const airspaceLoop = createLoopAnimation(4800, 1500, t => {
    const x = 88 + (604 - 88) * easeInOut(t);
    const y = 188;
    drone.setAttribute('transform', 'translate(' + x.toFixed(1) + ', ' + y + ')');

    const inControlled = x < 554;
    if (inControlled) {
      const isMagenta = (x > 220 && x < 358) || x > 438;
      const strokeCol = isMagenta ? '#B4235B' : '#1D4ED8';
      radioGroup.setAttribute('opacity', '1');
      const pulse = (t * 8) % 1;
      wave1.setAttribute('stroke', strokeCol);
      wave1.setAttribute('r', (10 + pulse * 26).toFixed(1));
      wave1.setAttribute('opacity', (1 - pulse).toFixed(2));
      const pulse2 = (t * 8 + 0.5) % 1;
      wave2.setAttribute('stroke', strokeCol);
      wave2.setAttribute('r', (10 + pulse2 * 26).toFixed(1));
      wave2.setAttribute('opacity', (1 - pulse2).toFixed(2));
      beam.setAttribute('stroke', strokeCol);
      beam.setAttribute('x2', x.toFixed(1));
      beam.setAttribute('y2', y);
      droneBadge.setAttribute('fill', '#EEF3FC');
      droneBadge.setAttribute('stroke', '#1D4ED8');
      droneStatus.setAttribute('fill', '#1D4ED8');
      droneStatus.textContent = 'Radio contact';
    } else {
      const fade = Math.max(0, 1 - (x - 554) / 22);
      radioGroup.setAttribute('opacity', fade.toFixed(2));
      droneBadge.setAttribute('fill', '#FFFFFF');
      droneBadge.setAttribute('stroke', '#181816');
      droneStatus.setAttribute('fill', '#181816');
      droneStatus.textContent = 'Open Sky';
    }
  }, toggleBtn);

  function syncAirspaceQuiz() {
    container.querySelectorAll('.choice-btn').forEach(btn => {
      const val = btn.dataset.ans;
      btn.classList.remove('correct', 'wrong');
      if (state.airspace.chosen === val) btn.classList.add(val === 'G' ? 'correct' : 'wrong');
    });
    const fb = document.getElementById('airspace-feedback');
    fb.textContent = state.airspace.feedback;
    fb.className = 'feedback-note ' + state.airspace.feedbackType;
  }

  layers.forEach(g => {
    g.addEventListener('click', () => {
      state.airspace.selected = g.dataset.layer;
      updateAirspaceInspect();
    });
  });

  toggleBtn.addEventListener('click', () => airspaceLoop.toggle());

  container.querySelectorAll('.choice-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const ans = btn.dataset.ans;
      state.airspace.chosen = ans;
      state.airspace.selected = ans;
      updateAirspaceInspect();
      if (ans === 'G') {
        state.airspace.feedback = 'Correct — Class G is uncontrolled open sky and requires no airport authorization.';
        state.airspace.feedbackType = 'ok';
        markSolved('airspace');
      } else {
        state.airspace.feedback = 'Class ' + ans + ' is controlled airspace — you need ATC / LAANC approval before flying there.';
        state.airspace.feedbackType = 'err';
      }
      syncAirspaceQuiz();
    });
  });

  updateAirspaceInspect();
  syncAirspaceQuiz();
}

// =========================================================================
// CARD 03: FLYING OVER PEOPLE — UNIFIED IN-SCENE ANIMATION & SPECS
// =========================================================================
function mountPeopleCard(container) {
  function personIcon(x, y, fill = '#FFFFFF', stroke = '#181816') {
    return '<g transform="translate(' + x + ', ' + y + ')">' +
      '<circle cx="0" cy="-6" r="3.6" fill="' + fill + '" stroke="' + stroke + '" stroke-width="1.2"/>' +
      '<path d="M -5.8 4.2 C -5.8 -0.4, 5.8 -0.4, 5.8 4.2 Z" fill="' + fill + '" stroke="' + stroke + '" stroke-width="1.2"/>' +
      '</g>';
  }

  container.innerHTML = `
    <div class="segmented-row" id="people-tabs">
      ${[1, 2, 3, 4].map(t => `<button type="button" class="seg-btn" data-tier="${t}">${PEOPLE_TIERS[t].tab}</button>`).join('')}
    </div>

    <div class="diagram-well">
      <button id="people-toggle-btn" type="button" class="replay-btn">${PAUSE_ICON}<span>Pause</span></button>
      <svg id="people-svg" viewBox="0 0 640 226" role="img" aria-label="Animated scenario comparing flight over an Open-Air Park Festival versus a Closed Fenced Site">
        <rect x="26" y="40" width="268" height="156" rx="14" fill="#EEF6F1" stroke="#B4D4C2" stroke-width="1.5" />
        <text x="160" y="28" text-anchor="middle" fill="#181816" font-family="Public Sans, sans-serif" font-size="11" font-weight="700">OPEN-AIR PARK FESTIVAL</text>

        <g>
          ${personIcon(78, 128)}${personIcon(106, 112)}${personIcon(136, 134)}${personIcon(164, 116)}
          ${personIcon(194, 132)}${personIcon(224, 114)}${personIcon(250, 130)}
          ${personIcon(118, 162)}${personIcon(154, 166)}${personIcon(190, 164)}${personIcon(226, 160)}
        </g>

        <g id="people-barrier" opacity="0">
          <line x1="294" y1="36" x2="294" y2="202" stroke="#181816" stroke-width="2.4" stroke-dasharray="6 4" />
          <path d="M 318 86 Q 300 94 318 104" fill="none" stroke="#1D4ED8" stroke-width="2" stroke-linecap="round" />
          <polygon points="322,106 312,107 316,99" fill="#1D4ED8" />
          <rect x="218" y="48" width="152" height="20" rx="10" fill="#FFFFFF" stroke="#181816" stroke-width="1.2" />
          <text x="294" y="61.5" text-anchor="middle" fill="#181816" font-family="Public Sans, sans-serif" font-size="9.5" font-weight="700">Blocked from open crowds</text>
        </g>

        <g id="people-open-pill" opacity="0">
          <rect x="92" y="48" width="136" height="20" rx="10" fill="#FFFFFF" stroke="#1D4ED8" stroke-width="1.2" />
          <text x="160" y="61.5" text-anchor="middle" fill="#1D4ED8" font-family="Public Sans, sans-serif" font-size="9.5" font-weight="700">Flies over open crowd</text>
        </g>

        <g id="closed-site-zone">
          <rect x="366" y="40" width="248" height="156" rx="6" fill="#FFFFFF" stroke="#1D4ED8" stroke-width="1.8" stroke-dasharray="7 4" />
          <rect x="362" y="36" width="8" height="8" fill="#1D4ED8" />
          <rect x="610" y="36" width="8" height="8" fill="#1D4ED8" />
          <rect x="362" y="192" width="8" height="8" fill="#1D4ED8" />
          <rect x="610" y="192" width="8" height="8" fill="#1D4ED8" />
          <rect x="466" y="191" width="48" height="10" rx="2" fill="#EEF3FC" stroke="#1D4ED8" stroke-width="1.2" />
          <text x="490" y="199" text-anchor="middle" fill="#1D4ED8" font-family="Public Sans, sans-serif" font-size="7.5" font-weight="700">GATE</text>
          <text x="490" y="28" text-anchor="middle" fill="#1D4ED8" font-family="Public Sans, sans-serif" font-size="11" font-weight="700">CLOSED / FENCED SITE</text>

          ${personIcon(452, 146, '#EEF3FC', '#1D4ED8')}
          ${personIcon(490, 152, '#EEF3FC', '#1D4ED8')}
          ${personIcon(528, 146, '#EEF3FC', '#1D4ED8')}
          <text x="490" y="176" text-anchor="middle" fill="#5C5A54" font-family="Public Sans, sans-serif" font-size="9">Briefed crew inside</text>
        </g>

        <path id="people-path" d="" fill="none" stroke="#1D4ED8" stroke-width="1.8" stroke-dasharray="5 4" opacity="0.7" />
        <g id="people-drone" transform="translate(60, 92)"></g>
      </svg>

      <!-- Integrated directly inside the animation frame so eyes never leave the scene -->
      <div id="people-hud" class="canvas-hud"></div>
    </div>

    <div class="quiz-section">
      <div class="quiz-row">
        <span class="quiz-label">NOT allowed over an open-air crowd:</span>
        <button type="button" class="choice-btn" data-ans="1">Tier 1</button>
        <button type="button" class="choice-btn" data-ans="2">Tier 2</button>
        <button type="button" class="choice-btn" data-ans="3">Tier 3</button>
        <button type="button" class="choice-btn" data-ans="4">Tier 4</button>
      </div>
      <span id="people-feedback" class="feedback-note"></span>
    </div>
  `;

  const toggleBtn = document.getElementById('people-toggle-btn');
  const droneGroup = document.getElementById('people-drone');
  const pathEl = document.getElementById('people-path');
  const barrierEl = document.getElementById('people-barrier');
  const openPillEl = document.getElementById('people-open-pill');
  const closedZone = document.getElementById('closed-site-zone');
  let peopleLoop = null;

  function buildDroneMarkup(tier) {
    if (tier === 1) {
      return `
        <line x1="-11" y1="-11" x2="11" y2="11" stroke="#181816" stroke-width="1.8"/>
        <line x1="11" y1="-11" x2="-11" y2="11" stroke="#181816" stroke-width="1.8"/>
        ${[[-11,-11],[11,-11],[-11,11],[11,11]].map(([x,y]) => `<circle cx="${x}" cy="${y}" r="7.5" fill="#FFFFFF" stroke="#1D4ED8" stroke-width="1.5"/>`).join('')}
        <rect x="-5" y="-5" width="10" height="10" rx="2" fill="#181816"/>
      `;
    } else if (tier === 2) {
      return `
        <circle cx="0" cy="0" r="20" fill="#EEF3FC" fill-opacity="0.65" stroke="#1D4ED8" stroke-width="1.2" stroke-dasharray="4 3"/>
        <line x1="-13" y1="-13" x2="13" y2="13" stroke="#181816" stroke-width="2"/>
        <line x1="13" y1="-13" x2="-13" y2="13" stroke="#181816" stroke-width="2"/>
        <polygon points="0,-9 7,0 0,9 -7,0" fill="#181816"/>
      `;
    } else if (tier === 3) {
      return `
        <line x1="-16" y1="-14" x2="16" y2="14" stroke="#181816" stroke-width="2.4"/>
        <line x1="16" y1="-14" x2="-16" y2="14" stroke="#181816" stroke-width="2.4"/>
        ${[[-16,-14],[16,-14],[-16,14],[16,14]].map(([x,y]) => `<circle cx="${x}" cy="${y}" r="8" fill="#FFFFFF" stroke="#181816" stroke-width="1.5"/>`).join('')}
        <polygon points="0,-10 9,0 0,10 -9,0" fill="#181816"/>
      `;
    } else {
      return `
        <polygon points="0,-15 22,8 6,8 0,15 -6,8 -22,8" fill="#FFFFFF" stroke="#181816" stroke-width="1.8"/>
        <circle cx="0" cy="2" r="7" fill="#EEF3FC" stroke="#1D4ED8" stroke-width="1.5"/>
      `;
    }
  }

  function startPeopleLoop() {
    const tier = state.people.tier;
    droneGroup.innerHTML = buildDroneMarkup(tier);
    barrierEl.setAttribute('opacity', tier === 3 ? '1' : '0');
    openPillEl.setAttribute('opacity', tier === 3 ? '0' : '1');
    closedZone.setAttribute('opacity', tier === 3 ? '1' : '0.45');

    if (tier === 3) {
      pathEl.setAttribute('d', 'M 460 94 L 306 94 Q 345 104 425 94 C 460 66, 560 66, 560 100 C 560 124, 425 124, 425 94');
    } else {
      pathEl.setAttribute('d', 'M 42 94 L 284 94');
    }

    peopleLoop = createLoopAnimation(3400, 1500, t => {
      let x, y;
      if (tier === 3) {
        if (t < 0.28) {
          const p = easeInOut(t / 0.28);
          x = 450 - (450 - 310) * p;
          y = 94;
        } else if (t < 0.42) {
          const p = easeInOut((t - 0.28) / 0.14);
          x = 310 + (430 - 310) * p;
          y = 94 + Math.sin(p * Math.PI) * 14;
        } else {
          const p = (t - 0.42) / 0.58;
          const angle = p * Math.PI * 2;
          x = 490 - Math.cos(angle) * 62;
          y = 96 - Math.sin(angle) * 24;
        }
      } else {
        const p = easeInOut(t);
        x = 42 + (284 - 42) * p;
        y = 94 + Math.sin(p * Math.PI * 2) * 5;
      }
      droneGroup.setAttribute('transform', 'translate(' + x.toFixed(1) + ', ' + y.toFixed(1) + ')');
    }, toggleBtn);
  }

  function updatePeopleView() {
    const t = state.people.tier;
    const info = PEOPLE_TIERS[t];

    container.querySelectorAll('.seg-btn').forEach(btn => {
      btn.classList.toggle('active', Number(btn.dataset.tier) === t);
    });

    document.getElementById('people-hud').innerHTML = `
      <span class="canvas-hud-primary">${info.tab}: ${info.hudTitle}</span>
      <span class="canvas-hud-sub">${info.hudRule}</span>
    `;

    startPeopleLoop();
  }

  function syncPeopleQuiz() {
    container.querySelectorAll('.choice-btn').forEach(btn => {
      const val = btn.dataset.ans;
      btn.classList.remove('correct', 'wrong');
      if (state.people.chosen === val) btn.classList.add(val === '3' ? 'correct' : 'wrong');
    });
    const fb = document.getElementById('people-feedback');
    fb.textContent = state.people.feedback;
    fb.className = 'feedback-note ' + state.people.feedbackType;
  }

  container.querySelectorAll('.seg-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      state.people.tier = Number(btn.dataset.tier);
      updatePeopleView();
    });
  });

  toggleBtn.addEventListener('click', () => { if (peopleLoop) peopleLoop.toggle(); });

  container.querySelectorAll('.choice-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const ans = btn.dataset.ans;
      state.people.chosen = ans;
      state.people.tier = Number(ans);
      updatePeopleView();
      if (ans === '3') {
        state.people.feedback = 'Correct — Tier 3 (Cat 3) is strictly barred from open-air crowds and restricted to closed sites.';
        state.people.feedbackType = 'ok';
        markSolved('people');
      } else {
        state.people.feedback = 'Tier ' + ans + ' is allowed over open-air crowds when its safety and Remote ID rules are met. Check Tier 3.';
        state.people.feedbackType = 'err';
      }
      syncPeopleQuiz();
    });
  });

  updatePeopleView();
  syncPeopleQuiz();
}

// =========================================================================
// CARD 04: WEATHER REPORT (METAR) — STARTS AT FIRST TOKEN WITH STEPPER
// =========================================================================
function mountWeatherCard(container) {
  container.innerHTML = `
    <div class="metar-header-row">
      <span id="metar-report-name" style="font-size:0.82rem;font-weight:600;color:var(--ink-secondary);"></span>
      <button id="metar-switch-btn" type="button" class="btn btn-subtle">Switch to Low-Visibility Report</button>
    </div>

    <div id="metar-strip" class="teletype-strip" role="group" aria-label="Clickable weather report tokens"></div>

    <div class="weather-split">
      <div id="metar-focus-box" class="editorial-readout"></div>

      <div class="diagram-well" style="display:flex;flex-direction:column;justify-content:center;">
        <button id="weather-toggle-btn" type="button" class="replay-btn">${PAUSE_ICON}<span>Pause</span></button>
        <svg id="weather-svg" viewBox="0 0 320 220" role="img" aria-label="Animated sky cross-section showing cloud floor, 500 ft buffer, and visibility"></svg>
      </div>
    </div>

    <div class="quiz-section">
      <div class="quiz-row">
        <span class="quiz-label">Highest legal height under BKN008:</span>
        <button type="button" class="choice-btn mono" data-ans="300">300 ft</button>
        <button type="button" class="choice-btn mono" data-ans="400">400 ft</button>
        <button type="button" class="choice-btn mono" data-ans="800">800 ft</button>
      </div>
      <span id="weather-feedback" class="feedback-note"></span>
    </div>
  `;

  const toggleBtn = document.getElementById('weather-toggle-btn');
  let weatherLoop = null;

  function startWeatherLoop() {
    const svg = document.getElementById('weather-svg');

    if (state.weather.reportKey === 'default') {
      const Y0 = 172;
      const ftToY = ft => Y0 - ft * 0.14;
      const cloudY = ftToY(800);
      const bufferBottomY = ftToY(300);

      svg.innerHTML = `
        ${[0, 500, 800].map(ft => `
          <line x1="42" y1="${ftToY(ft)}" x2="306" y2="${ftToY(ft)}" stroke="#E6E2D8" stroke-width="1" />
          <text x="36" y="${ftToY(ft) + 3.5}" text-anchor="end" fill="#5C5A54" font-family="Courier Prime, monospace" font-size="9.5">${ft}</text>
        `).join('')}

        <rect id="w-buffer-rect" x="42" y="${cloudY}" width="264" height="0" fill="#EEF3FC" />
        <line id="w-buffer-line" x1="42" y1="${cloudY}" x2="306" y2="${cloudY}" stroke="#1D4ED8" stroke-width="1.6" stroke-dasharray="5 3" />
        <text id="w-buffer-text" x="174" y="${cloudY + 38}" text-anchor="middle" fill="#1D4ED8" font-family="Public Sans, sans-serif" font-size="10" font-weight="700" opacity="0">
          500 ft cloud buffer
        </text>

        <g id="w-clouds">
          <path d="M 55 60 C 55 48, 72 44, 82 50 C 90 40, 114 42, 120 52 C 132 50, 140 55, 140 60 Z" fill="#FFFFFF" stroke="#5C5A54" stroke-width="1.3" />
          <path d="M 168 60 C 168 47, 188 42, 200 49 C 210 38, 236 42, 242 52 C 254 50, 262 55, 262 60 Z" fill="#FFFFFF" stroke="#5C5A54" stroke-width="1.3" />
        </g>
        <text x="304" y="54" text-anchor="end" fill="#181816" font-family="Courier Prime, monospace" font-size="9.5" font-weight="700">BKN008 (800 ft)</text>

        <g id="w-solved-callout" opacity="${state.solved.weather ? '1' : '0'}">
          <rect x="66" y="138" width="216" height="22" rx="4" fill="#EAF3EE" stroke="#1E6B45" stroke-width="1.2" />
          <text x="174" y="152.5" text-anchor="middle" fill="#1E6B45" font-family="Courier Prime, monospace" font-size="10" font-weight="700">800 ft − 500 ft = 300 ft</text>
        </g>

        <g id="w-drone" transform="translate(174, 162)">
          <circle cx="0" cy="0" r="9" fill="#EEF3FC" stroke="#1D4ED8" stroke-width="1.6" />
          <line x1="-6" y1="0" x2="6" y2="0" stroke="#181816" stroke-width="1.8" stroke-linecap="round" />
        </g>

        <line x1="42" y1="${Y0}" x2="306" y2="${Y0}" stroke="#181816" stroke-width="1.5" />

        <text x="42" y="193" fill="#5C5A54" font-family="Public Sans, sans-serif" font-size="9" font-weight="600">Visibility: 10 SM (3 SM min)</text>
        <rect x="42" y="199" width="264" height="8" rx="3" fill="#F6F4EF" stroke="#DDD9CE" stroke-width="1" />
        <rect x="42" y="199" width="264" height="8" rx="3" fill="#1D4ED8" fill-opacity="0.7" />
        <line x1="${42 + 264 * 0.3}" y1="196" x2="${42 + 264 * 0.3}" y2="210" stroke="#181816" stroke-width="1.5" />
      `;

      const bufRect = document.getElementById('w-buffer-rect');
      const bufLine = document.getElementById('w-buffer-line');
      const bufText = document.getElementById('w-buffer-text');
      const clouds = document.getElementById('w-clouds');
      const wDrone = document.getElementById('w-drone');

      weatherLoop = createLoopAnimation(3200, 1500, t => {
        const p = easeInOut(t);
        const driftX = Math.sin(t * Math.PI * 2) * 8;
        clouds.setAttribute('transform', 'translate(' + driftX.toFixed(1) + ', 0)');

        const curBufH = (bufferBottomY - cloudY) * p;
        bufRect.setAttribute('height', curBufH.toFixed(1));
        bufLine.setAttribute('y1', (cloudY + curBufH).toFixed(1));
        bufLine.setAttribute('y2', (cloudY + curBufH).toFixed(1));
        bufText.setAttribute('opacity', p > 0.45 ? ((p - 0.45) / 0.55).toFixed(2) : '0');

        const droneY = 164 - (164 - (bufferBottomY + 10)) * p;
        wDrone.setAttribute('transform', 'translate(174, ' + droneY.toFixed(1) + ')');
      }, toggleBtn);
    } else {
      svg.innerHTML = `
        <text x="18" y="34" fill="#5C5A54" font-family="Public Sans, sans-serif" font-size="10.5" font-weight="700">HORIZONTAL VISIBILITY CHECK</text>
        <text x="18" y="52" fill="#181816" font-family="Courier Prime, monospace" font-size="12" font-weight="700">2SM reported (3 SM legal minimum)</text>

        <rect x="18" y="74" width="284" height="58" rx="6" fill="#FFFFFF" stroke="#DDD9CE" stroke-width="1.2" />
        <rect x="18" y="74" width="${284 * 0.28}" height="58" rx="6" fill="#EEF3FC" stroke="#1D4ED8" stroke-width="1.4" />
        <line x1="${18 + 284 * 0.42}" y1="64" x2="${18 + 284 * 0.42}" y2="142" stroke="#181816" stroke-width="2" stroke-dasharray="4 3" />
        <text x="${18 + 284 * 0.42}" y="156" text-anchor="middle" fill="#181816" font-family="Courier Prime, monospace" font-size="10" font-weight="700">3 SM minimum</text>

        <g id="w-fog" opacity="0.85">
          <rect x="110" y="84" width="90" height="10" rx="5" fill="#DDD9CE" />
          <rect x="145" y="102" width="120" height="11" rx="5.5" fill="#C5C0B2" />
          <rect x="96" y="118" width="105" height="8" rx="4" fill="#DDD9CE" />
        </g>

        <text x="18" y="192" fill="#181816" font-family="Public Sans, sans-serif" font-size="10.5" font-weight="700">
          Visibility is below 3 statute miles — flight is grounded.
        </text>
      `;

      const fog = document.getElementById('w-fog');
      weatherLoop = createLoopAnimation(3000, 1500, t => {
        const xShift = Math.sin(t * Math.PI * 2) * 18;
        fog.setAttribute('transform', 'translate(' + xShift.toFixed(1) + ', 0)');
      }, toggleBtn);
    }
  }

  function updateWeatherUI() {
    const rep = METAR_REPORTS[state.weather.reportKey];
    document.getElementById('metar-report-name').textContent = rep.name;
    document.getElementById('metar-switch-btn').textContent = rep.switchLabel;

    const strip = document.getElementById('metar-strip');
    strip.innerHTML = rep.tokens.map((tok, i) => {
      const isAct = i === state.weather.selectedTokenIdx;
      const cls = ['metar-token', isAct ? 'active' : ''].filter(Boolean).join(' ');
      return `<button type="button" class="${cls}" data-idx="${i}">${tok.code}</button>`;
    }).join('');

    strip.querySelectorAll('.metar-token').forEach(btn => {
      btn.addEventListener('click', () => {
        state.weather.selectedTokenIdx = Number(btn.dataset.idx);
        updateWeatherUI();
      });
    });

    const idx = state.weather.selectedTokenIdx;
    const tok = rep.tokens[idx] || rep.tokens[0];
    const focusBox = document.getElementById('metar-focus-box');
    focusBox.className = 'editorial-readout ' + (tok.critical ? '' : 'is-reference');
    focusBox.innerHTML = `
      <div class="focus-card-top">
        <span class="priority-pill ${tok.critical ? 'critical' : 'reference'}">
          ${tok.critical ? 'Flight-Critical' : 'Exam Reference'}
        </span>
        <span class="mono" style="font-size:0.74rem;color:var(--ink-secondary);">${idx + 1} of ${rep.tokens.length}</span>
      </div>
      <div class="data-mono" style="font-size:0.9rem;font-weight:700;color:var(--chart-blue);">${tok.code}</div>
      <h3 class="focus-headline">${tok.headline}</h3>
      <p class="focus-desc">${tok.plain}</p>
      <div class="metar-step-row">
        <button id="metar-prev-tok" type="button" class="btn btn-subtle" ${idx === 0 ? 'disabled' : ''}>← Prev</button>
        <button id="metar-next-tok" type="button" class="btn btn-subtle" ${idx === rep.tokens.length - 1 ? 'disabled' : ''}>Next →</button>
      </div>
    `;

    document.getElementById('metar-prev-tok').addEventListener('click', () => {
      if (state.weather.selectedTokenIdx > 0) {
        state.weather.selectedTokenIdx -= 1;
        updateWeatherUI();
      }
    });
    document.getElementById('metar-next-tok').addEventListener('click', () => {
      if (state.weather.selectedTokenIdx < rep.tokens.length - 1) {
        state.weather.selectedTokenIdx += 1;
        updateWeatherUI();
      }
    });
  }

  function syncWeatherQuiz() {
    container.querySelectorAll('.choice-btn').forEach(btn => {
      const val = btn.dataset.ans;
      btn.classList.remove('correct', 'wrong');
      if (state.weather.chosen === val) btn.classList.add(val === '300' ? 'correct' : 'wrong');
    });
    const fb = document.getElementById('weather-feedback');
    fb.textContent = state.weather.feedback;
    fb.className = 'feedback-note ' + state.weather.feedbackType;
    const solvedCallout = document.getElementById('w-solved-callout');
    if (solvedCallout && state.solved.weather) solvedCallout.setAttribute('opacity', '1');
  }

  document.getElementById('metar-switch-btn').addEventListener('click', () => {
    state.weather.reportKey = state.weather.reportKey === 'default' ? 'lowVis' : 'default';
    state.weather.selectedTokenIdx = 0;
    updateWeatherUI();
    startWeatherLoop();
  });

  toggleBtn.addEventListener('click', () => { if (weatherLoop) weatherLoop.toggle(); });

  container.querySelectorAll('.choice-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const ans = btn.dataset.ans;
      state.weather.chosen = ans;
      if (state.weather.reportKey !== 'default') {
        state.weather.reportKey = 'default';
        state.weather.selectedTokenIdx = 4;
        updateWeatherUI();
        startWeatherLoop();
      }
      if (ans === '300') {
        state.weather.feedback = 'Correct — 800 ft cloud floor minus 500 ft buffer = 300 ft max legal height.';
        state.weather.feedbackType = 'ok';
        markSolved('weather');
      } else {
        state.weather.feedback = ans + ' ft enters the 500 ft cloud buffer under the 800 ft clouds. Subtract 500 ft from 800 ft.';
        state.weather.feedbackType = 'err';
      }
      syncWeatherQuiz();
    });
  });

  updateWeatherUI();
  startWeatherLoop();
  syncWeatherQuiz();
}

// =========================================================================
// CARD 05: TRAFFIC PATTERN — IN-CANVAS RADIO + INTERACTIVE 5-LEG STEPPER
// =========================================================================
function mountTrafficCard(container) {
  container.innerHTML = `
    <div class="segmented-row cols-2" id="traffic-mode-tabs">
      <button type="button" class="seg-btn" data-dir="left">Standard Pattern (Default)</button>
      <button type="button" class="seg-btn" data-dir="right">Special Marked Pattern (RP 27)</button>
    </div>

    <div class="diagram-well">
      <button id="traffic-toggle-btn" type="button" class="replay-btn">${PAUSE_ICON}<span>Pause</span></button>
      <svg id="traffic-svg" viewBox="0 0 660 250" role="img" aria-label="Animated top-down airport traffic pattern around Runway 27">
        <g>
          <rect x="210" y="114" width="240" height="24" rx="3" fill="#181816" />
          <line x1="236" y1="126" x2="424" y2="126" stroke="#FFFFFF" stroke-width="1.6" stroke-dasharray="10 8" opacity="0.85" />
          <text x="436" y="130" text-anchor="end" fill="#FFFFFF" font-family="Courier Prime, monospace" font-size="11" font-weight="700">27</text>
          <text x="224" y="130" text-anchor="start" fill="#FFFFFF" font-family="Courier Prime, monospace" font-size="11" font-weight="700">09</text>
          <text x="330" y="106" text-anchor="middle" fill="#5C5A54" font-family="Public Sans, sans-serif" font-size="9.5" font-weight="700">LANDING WEST ON RUNWAY 27 ←</text>
        </g>

        <path id="traffic-loop-path" d="" fill="none" stroke="#1D4ED8" stroke-width="2" stroke-dasharray="6 4" />

        <text id="lbl-0" x="148" y="129" text-anchor="middle" fill="#5C5A54" font-family="Public Sans, sans-serif" font-size="9.5" font-weight="700">UPWIND</text>
        <text id="lbl-1" x="148" y="182" text-anchor="middle" fill="#5C5A54" font-family="Public Sans, sans-serif" font-size="9.5" font-weight="700">CROSSWIND</text>
        <text id="lbl-2" x="330" y="222" text-anchor="middle" fill="#5C5A54" font-family="Public Sans, sans-serif" font-size="10" font-weight="700">DOWNWIND</text>
        <text id="lbl-3" x="518" y="182" text-anchor="middle" fill="#5C5A54" font-family="Public Sans, sans-serif" font-size="9.5" font-weight="700">BASE</text>
        <text id="lbl-4" x="518" y="129" text-anchor="middle" fill="#5C5A54" font-family="Public Sans, sans-serif" font-size="9.5" font-weight="700">FINAL</text>

        <g id="traffic-dir-badge">
          <rect x="20" y="18" width="154" height="22" rx="11" fill="#EEF3FC" stroke="#1D4ED8" stroke-width="1.2" />
          <text id="traffic-dir-text" x="97" y="32.5" text-anchor="middle" fill="#1D4ED8" font-family="Public Sans, sans-serif" font-size="9.5" font-weight="700">All turns to the LEFT</text>
        </g>

        <g id="traffic-plane" transform="translate(330, 126)">
          <circle cx="0" cy="0" r="14" fill="#EEF3FC" fill-opacity="0.7" stroke="#1D4ED8" stroke-width="1.2" />
          <path d="M 0 -9 L 2.2 -2 L 9 1 L 9 3 L 2.2 1.8 L 1.6 7 L 4.5 8.5 L 4.5 10 L 0 9 L -4.5 10 L -4.5 8.5 L -1.6 7 L -2.2 1.8 L -9 3 L -9 1 L -2.2 -2 Z" fill="#181816" />
        </g>
      </svg>

      <!-- Fixed-height in-canvas CTAF radio strip -->
      <div class="canvas-hud">
        <span id="traffic-radio-val" class="canvas-hud-primary mono" style="font-size:0.84rem;">CTAF 122.8 · "Skyhawk 42, departing Runway 27."</span>
        <span class="canvas-hud-sub">Tap any leg below to pause &amp; inspect</span>
      </div>
    </div>

    <div class="leg-stepper" id="traffic-stepper">
      ${['Upwind', 'Crosswind', 'Downwind', 'Base', 'Final'].map((name, i) => `
        <button type="button" class="leg-step" data-leg="${i}">
          <span class="leg-step-num mono">0${i + 1}</span>
          <span class="leg-step-name">${name}</span>
        </button>
      `).join('')}
    </div>

    <div class="quiz-section">
      <div class="quiz-row">
        <span class="quiz-label">Default traffic pattern turns when unmarked:</span>
        <button type="button" class="choice-btn" data-ans="left">Left turns</button>
        <button type="button" class="choice-btn" data-ans="right">Right turns</button>
        <button type="button" class="choice-btn" data-ans="either">Either direction</button>
      </div>
      <span id="traffic-feedback" class="feedback-note"></span>
    </div>
  `;

  const toggleBtn = document.getElementById('traffic-toggle-btn');
  const loopPath = document.getElementById('traffic-loop-path');
  const planeEl = document.getElementById('traffic-plane');
  const dirText = document.getElementById('traffic-dir-text');
  const radioVal = document.getElementById('traffic-radio-val');
  const stepBtns = container.querySelectorAll('.leg-step');
  let trafficLoop = null;
  let currentLegs = [];

  function applyTrafficFrame(legIdx, localP) {
    const leg = currentLegs[legIdx];
    if (!leg) return;
    const x = leg.x1 + (leg.x2 - leg.x1) * localP;
    const y = leg.y1 + (leg.y2 - leg.y1) * localP;
    planeEl.setAttribute('transform', `translate(${x.toFixed(1)}, ${y.toFixed(1)}) rotate(${leg.rot})`);
    radioVal.textContent = 'CTAF 122.8 · ' + leg.radio;

    stepBtns.forEach((b, i) => b.classList.toggle('is-active', i === legIdx));
    for (let i = 0; i < 5; i++) {
      const lbl = document.getElementById('lbl-' + i);
      if (lbl) lbl.setAttribute('fill', i === legIdx ? '#1D4ED8' : '#5C5A54');
    }
  }

  function startTrafficLoop() {
    const isLeft = state.traffic.direction === 'left';
    const sideY = isLeft ? 204 : 48;
    const midY = isLeft ? 168 : 84;
    const labelY = isLeft ? 226 : 36;
    const turnWord = isLeft ? 'left' : 'right';

    container.querySelectorAll('.seg-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.dir === state.traffic.direction);
    });

    dirText.textContent = isLeft ? 'All turns to the LEFT' : 'Special RP 27 · RIGHT turns';
    loopPath.setAttribute('d', `M 420 126 L 146 126 L 146 ${sideY} L 516 ${sideY} L 516 126 Z`);

    document.getElementById('lbl-1').setAttribute('y', midY);
    document.getElementById('lbl-2').setAttribute('y', labelY);
    document.getElementById('lbl-3').setAttribute('y', midY);

    currentLegs = [
      { radio: '"Skyhawk 42, departing Runway 27."', x1: 350, y1: 126, x2: 146, y2: 126, rot: -90, dur: 0.20 },
      { radio: `"Skyhawk 42, turning ${turnWord} crosswind, 27."`, x1: 146, y1: 126, x2: 146, y2: sideY, rot: isLeft ? 180 : 0, dur: 0.14 },
      { radio: `"Skyhawk 42, ${turnWord} downwind, Runway 27."`, x1: 146, y1: sideY, x2: 516, y2: sideY, rot: 90, dur: 0.30 },
      { radio: `"Skyhawk 42, turning ${turnWord} base, Runway 27."`, x1: 516, y1: sideY, x2: 516, y2: 126, rot: isLeft ? 0 : 180, dur: 0.14 },
      { radio: '"Skyhawk 42, final Runway 27, full stop."', x1: 516, y1: 126, x2: 350, y2: 126, rot: -90, dur: 0.22 }
    ];

    trafficLoop = createLoopAnimation(6200, 900, t => {
      let acc = 0;
      let idx = currentLegs.length - 1;
      let localP = 1;
      for (let i = 0; i < currentLegs.length; i++) {
        if (t <= acc + currentLegs[i].dur) {
          idx = i;
          localP = (t - acc) / currentLegs[i].dur;
          break;
        }
        acc += currentLegs[i].dur;
      }
      applyTrafficFrame(idx, localP);
    }, toggleBtn);
  }

  stepBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      if (trafficLoop) trafficLoop.pause();
      applyTrafficFrame(Number(btn.dataset.leg), 0.5);
    });
  });

  function syncTrafficQuiz() {
    container.querySelectorAll('.choice-btn').forEach(btn => {
      const val = btn.dataset.ans;
      btn.classList.remove('correct', 'wrong');
      if (state.traffic.chosen === val) btn.classList.add(val === 'left' ? 'correct' : 'wrong');
    });
    const fb = document.getElementById('traffic-feedback');
    fb.textContent = state.traffic.feedback;
    fb.className = 'feedback-note ' + state.traffic.feedbackType;
  }

  container.querySelectorAll('.seg-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      state.traffic.direction = btn.dataset.dir;
      startTrafficLoop();
    });
  });

  toggleBtn.addEventListener('click', () => { if (trafficLoop) trafficLoop.toggle(); });

  container.querySelectorAll('.choice-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const ans = btn.dataset.ans;
      state.traffic.chosen = ans;
      if (ans === 'left') {
        state.traffic.feedback = 'Correct — standard airport traffic patterns always use left-hand turns unless marked otherwise.';
        state.traffic.feedbackType = 'ok';
        markSolved('traffic');
      } else {
        state.traffic.feedback = 'Standard traffic patterns are always left-hand unless a chart specifically marks Right Pattern (RP).';
        state.traffic.feedbackType = 'err';
      }
      syncTrafficQuiz();
    });
  });

  startTrafficLoop();
  syncTrafficQuiz();
}

// =========================================================================
// CARD 06: REMOTE ID — ONE QUESTION, ONE UNIFIED INTERACTIVE ANSWER
// =========================================================================
function mountRemoteIdCard(container) {
  container.innerHTML = `
    <div class="diagram-well">
      <button id="rid-toggle-btn" type="button" class="replay-btn">${PAUSE_ICON}<span>Pause</span></button>
      <svg id="rid-svg" viewBox="0 0 660 220" role="img" aria-label="Animated Remote ID compliance check for a 1.2 lb drone outside a FRIA">
        <!-- Scenario Setup Tag inside Canvas -->
        <rect x="20" y="16" width="286" height="22" rx="11" fill="#FFFFFF" stroke="#DDD8CC" stroke-width="1.2" />
        <text x="163" y="30.5" text-anchor="middle" fill="#5B5852" font-family="Courier Prime, monospace" font-size="9.5" font-weight="700">1.2 lb · Outside FRIA · No Built-In ID</text>

        <line x1="36" y1="190" x2="624" y2="190" stroke="#181816" stroke-width="1.5" />

        <!-- Pilot -->
        <g transform="translate(132, 190)">
          <circle cx="0" cy="-34" r="7" fill="#FFFFFF" stroke="#181816" stroke-width="1.5" />
          <path d="M -11 -16 C -11 -24, 11 -24, 11 -16 L 11 0 L -11 0 Z" fill="#FFFFFF" stroke="#181816" stroke-width="1.5" />
          <text x="0" y="16" text-anchor="middle" fill="#5C5A54" font-family="Public Sans, sans-serif" font-size="9.5" font-weight="600">Pilot (VLOS)</text>
        </g>

        <!-- Receiver -->
        <g transform="translate(534, 190)">
          <rect x="-11" y="-34" width="22" height="34" rx="4" fill="#FFFFFF" stroke="#181816" stroke-width="1.5" />
          <rect x="-7" y="-28" width="14" height="20" rx="1.5" fill="#EEF3FC" />
          <text x="0" y="16" text-anchor="middle" fill="#5C5A54" font-family="Public Sans, sans-serif" font-size="9.5" font-weight="600">ID Receiver</text>
        </g>

        <!-- Active Broadcast Waves (only active when Module is attached) -->
        <g id="rid-waves" opacity="0">
          <circle id="rid-w1" cx="330" cy="96" r="20" fill="none" stroke="#1E6B45" stroke-width="1.8" />
          <circle id="rid-w2" cx="330" cy="96" r="40" fill="none" stroke="#1E6B45" stroke-width="1.3" />
          <line id="rid-link" x1="330" y1="96" x2="524" y2="168" stroke="#1E6B45" stroke-width="1.5" stroke-dasharray="4 4" />
        </g>

        <!-- Missing Signal Indicator (when un-answered or wrong choice) -->
        <g id="rid-nosignal" opacity="1">
          <line x1="358" y1="104" x2="514" y2="164" stroke="#C2BCB0" stroke-width="1.4" stroke-dasharray="4 5" />
          <rect x="394" y="120" width="96" height="18" rx="9" fill="#FFFFFF" stroke="#C2BCB0" stroke-width="1" />
          <text id="rid-nosig-txt" x="442" y="132" text-anchor="middle" fill="#5B5852" font-family="Courier Prime, monospace" font-size="9" font-weight="700">NO ID SIGNAL</text>
        </g>

        <!-- Visual Line of Sight -->
        <line id="rid-vlos" x1="142" y1="158" x2="314" y2="100" stroke="#5C5A54" stroke-width="1.2" stroke-dasharray="3 3" opacity="0.6" />

        <!-- Drone + Attachable Broadcast Module -->
        <g id="rid-drone" transform="translate(330, 96)">
          <line x1="-22" y1="-2" x2="22" y2="-2" stroke="#181816" stroke-width="2.4" stroke-linecap="round" />
          <line x1="-26" y1="-8" x2="-14" y2="-8" stroke="#181816" stroke-width="1.8" stroke-linecap="round" />
          <line x1="14" y1="-8" x2="26" y2="-8" stroke="#181816" stroke-width="1.8" stroke-linecap="round" />
          <rect x="-9" y="-5" width="18" height="9" rx="2.5" fill="#181816" />

          <g id="rid-module-pod" opacity="0">
            <rect x="-8" y="-14" width="16" height="7" rx="2" fill="#EAF3EE" stroke="#1E6B45" stroke-width="1.6" />
            <text x="0" y="-20" text-anchor="middle" fill="#1E6B45" font-family="Public Sans, sans-serif" font-size="9.5" font-weight="700">+ Broadcast Module</text>
          </g>
          <text id="rid-badge-txt" x="0" y="22" text-anchor="middle" fill="#181816" font-family="Courier Prime, monospace" font-size="10" font-weight="700">WAITING FOR ID SOLUTION</text>
        </g>
      </svg>

      <div id="rid-hud" class="canvas-hud">
        <span class="canvas-hud-primary">No Remote ID signal detected</span>
        <span class="canvas-hud-sub">Select a compliance option below to see how the drone responds.</span>
      </div>
    </div>

    <div class="quiz-section">
      <div class="quiz-row">
        <span class="quiz-label">What makes this flight legal?</span>
        <button type="button" class="choice-btn" data-ans="module">Attach a Broadcast Module (VLOS only)</button>
        <button type="button" class="choice-btn" data-ans="low">Fly under 200 ft</button>
        <button type="button" class="choice-btn" data-ans="none">Nothing — Remote ID is optional</button>
      </div>
      <span id="rid-feedback" class="feedback-note"></span>
    </div>
  `;

  const toggleBtn = document.getElementById('rid-toggle-btn');
  const wavesGroup = document.getElementById('rid-waves');
  const noSignal = document.getElementById('rid-nosignal');
  const noSigTxt = document.getElementById('rid-nosig-txt');
  const w1 = document.getElementById('rid-w1');
  const w2 = document.getElementById('rid-w2');
  const link = document.getElementById('rid-link');
  const modulePod = document.getElementById('rid-module-pod');
  const badgeTxt = document.getElementById('rid-badge-txt');
  const droneEl = document.getElementById('rid-drone');
  const ridHud = document.getElementById('rid-hud');

  function syncRidVisual() {
    const chosen = state.remoteid.chosen;
    const isLegal = chosen === 'module';
    wavesGroup.setAttribute('opacity', isLegal ? '1' : '0');
    modulePod.setAttribute('opacity', isLegal ? '1' : '0');
    noSignal.setAttribute('opacity', isLegal ? '0' : '1');

    if (isLegal) {
      badgeTxt.textContent = 'BROADCASTING · VLOS ONLY';
      badgeTxt.setAttribute('fill', '#1E6B45');
      ridHud.innerHTML = `
        <span class="canvas-hud-primary" style="color:var(--pine-green);">Broadcast Module Active — Legal to Fly</span>
        <span class="canvas-hud-sub">Broadcasts location &amp; takeoff point; pilot must keep visual line of sight.</span>
      `;
    } else if (chosen === 'low') {
      badgeTxt.textContent = 'STILL UNIDENTIFIED (150 ft)';
      badgeTxt.setAttribute('fill', '#C0292B');
      noSigTxt.textContent = 'NO ID SIGNAL';
      ridHud.innerHTML = `
        <span class="canvas-hud-primary" style="color:var(--signal-red);">Altitude does not exempt Remote ID</span>
        <span class="canvas-hud-sub">Even at 50 ft or 150 ft, registered drones outside a FRIA must broadcast ID.</span>
      `;
    } else if (chosen === 'none') {
      badgeTxt.textContent = 'NON-COMPLIANT';
      badgeTxt.setAttribute('fill', '#C0292B');
      noSigTxt.textContent = 'ID REQUIRED';
      ridHud.innerHTML = `
        <span class="canvas-hud-primary" style="color:var(--signal-red);">Remote ID is mandatory for registered drones</span>
        <span class="canvas-hud-sub">Only recreational micro-drones under 0.55 lb or flights inside a FRIA are exempt.</span>
      `;
    } else {
      badgeTxt.textContent = 'NO ID BROADCAST';
      badgeTxt.setAttribute('fill', '#181816');
      noSigTxt.textContent = 'NO ID SIGNAL';
    }

    container.querySelectorAll('.choice-btn').forEach(btn => {
      const val = btn.dataset.ans;
      btn.classList.remove('correct', 'wrong');
      if (chosen === val) btn.classList.add(val === 'module' ? 'correct' : 'wrong');
    });
    const fb = document.getElementById('rid-feedback');
    fb.textContent = state.remoteid.feedback;
    fb.className = 'feedback-note ' + state.remoteid.feedbackType;
  }

  const ridLoop = createLoopAnimation(3000, 500, t => {
    const baseHover = state.remoteid.chosen === 'low' ? 128 : 96;
    const hoverY = baseHover + Math.sin(t * Math.PI * 2) * 5;
    droneEl.setAttribute('transform', `translate(330, ${hoverY.toFixed(1)})`);
    if (state.remoteid.chosen === 'module') {
      const p1 = (t * 2) % 1;
      const p2 = (t * 2 + 0.5) % 1;
      w1.setAttribute('cy', hoverY.toFixed(1));
      w1.setAttribute('r', (16 + p1 * 48).toFixed(1));
      w1.setAttribute('opacity', (1 - p1).toFixed(2));
      w2.setAttribute('cy', hoverY.toFixed(1));
      w2.setAttribute('r', (16 + p2 * 48).toFixed(1));
      w2.setAttribute('opacity', (1 - p2).toFixed(2));
      link.setAttribute('y1', hoverY.toFixed(1));
    }
  }, toggleBtn);

  toggleBtn.addEventListener('click', () => ridLoop.toggle());

  container.querySelectorAll('.choice-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const ans = btn.dataset.ans;
      state.remoteid.chosen = ans;
      if (ans === 'module') {
        state.remoteid.feedback = 'Correct — attaching a Remote ID Broadcast Module makes the flight legal within visual line of sight (VLOS).';
        state.remoteid.feedbackType = 'ok';
        markSolved('remoteid');
      } else {
        state.remoteid.feedback = 'Not quite — see how the drone stays un-identified in the diagram. Try the Broadcast Module.';
        state.remoteid.feedbackType = 'err';
      }
      syncRidVisual();
    });
  });

  syncRidVisual();
}

// =========================================================================
// CARD 07: NIGHT FLYING & 30-MINUTE CIVIL TWILIGHT
// =========================================================================
function mountNightCard(container) {
  container.innerHTML = `
    <div class="diagram-well">
      <button id="night-toggle-btn" type="button" class="replay-btn">${PAUSE_ICON}<span>Pause</span></button>
      <svg id="night-svg" viewBox="0 0 660 236" role="img" aria-label="Animated sunset, 30-minute civil twilight, and night anti-collision strobe range">
        <rect x="24" y="24" width="166" height="148" fill="#FAF9F6" stroke="#DDD9CE" stroke-width="1" />
        <rect x="190" y="24" width="176" height="148" fill="#EEF3FC" stroke="#C7D5F7" stroke-width="1" />
        <rect x="366" y="24" width="270" height="148" fill="#E6ECF8" stroke="#B6C6EE" stroke-width="1" />

        <text x="107" y="44" text-anchor="middle" fill="#5C5A54" font-family="Public Sans, sans-serif" font-size="10" font-weight="700">DAYLIGHT</text>
        <text x="278" y="44" text-anchor="middle" fill="#1D4ED8" font-family="Public Sans, sans-serif" font-size="10" font-weight="700">CIVIL TWILIGHT (30 MIN)</text>
        <text x="501" y="44" text-anchor="middle" fill="#181816" font-family="Public Sans, sans-serif" font-size="10" font-weight="700">NIGHT OPERATIONS</text>

        <line x1="190" y1="24" x2="190" y2="188" stroke="#181816" stroke-width="1.5" stroke-dasharray="4 3" />
        <text x="190" y="203" text-anchor="middle" fill="#181816" font-family="Courier Prime, monospace" font-size="10" font-weight="700">Sunset</text>

        <line x1="366" y1="24" x2="366" y2="188" stroke="#1D4ED8" stroke-width="1.5" stroke-dasharray="4 3" />
        <text x="366" y="203" text-anchor="middle" fill="#1D4ED8" font-family="Courier Prime, monospace" font-size="10" font-weight="700">+30 min</text>

        <g transform="translate(0, 146)">
          <line x1="250" y1="0" x2="580" y2="0" stroke="#5C5A54" stroke-width="1.2" />
          ${[[250, 'Drone'], [360, '1 SM'], [470, '2 SM'], [580, '3 SM']].map(([x, lbl]) => `
            <line x1="${x}" y1="-5" x2="${x}" y2="5" stroke="#181816" stroke-width="1.4" />
            <text x="${x}" y="17" text-anchor="middle" fill="#181816" font-family="Courier Prime, monospace" font-size="9.5" font-weight="700">${lbl}</text>
          `).join('')}
        </g>

        <g id="night-strobe-group" opacity="0">
          <circle id="night-flash-ring" cx="250" cy="96" r="16" fill="none" stroke="#1D4ED8" stroke-width="2" />
          <line id="night-beam" x1="250" y1="96" x2="580" y2="96" stroke="#1D4ED8" stroke-width="2" stroke-dasharray="6 4" />
          <circle cx="580" cy="96" r="5" fill="#1D4ED8" />
        </g>

        <g id="night-drone" transform="translate(88, 96)">
          <line x1="-16" y1="0" x2="16" y2="0" stroke="#181816" stroke-width="2.2" stroke-linecap="round" />
          <rect x="-7" y="-4" width="14" height="8" rx="2" fill="#181816" />
          <circle id="night-led" cx="0" cy="-7" r="3.5" fill="#FFFFFF" stroke="#181816" stroke-width="1.2" />
        </g>

        <line x1="24" y1="172" x2="636" y2="172" stroke="#181816" stroke-width="1.5" />
      </svg>

      <div class="canvas-hud">
        <span id="night-phase-val" class="canvas-hud-primary">Daylight</span>
        <span id="night-equip-val" class="canvas-hud-sub">Anti-collision light optional until sunset</span>
      </div>
    </div>

    <div class="quiz-section">
      <div class="quiz-row">
        <span class="quiz-label">Minimum visibility distance for anti-collision lights:</span>
        <button type="button" class="choice-btn mono" data-ans="1">1 statute mile</button>
        <button type="button" class="choice-btn mono" data-ans="3">3 statute miles</button>
        <button type="button" class="choice-btn mono" data-ans="5">5 statute miles</button>
      </div>
      <span id="night-feedback" class="feedback-note"></span>
    </div>
  `;

  const toggleBtn = document.getElementById('night-toggle-btn');
  const droneEl = document.getElementById('night-drone');
  const ledEl = document.getElementById('night-led');
  const strobeGroup = document.getElementById('night-strobe-group');
  const flashRing = document.getElementById('night-flash-ring');
  const beamEl = document.getElementById('night-beam');
  const phaseVal = document.getElementById('night-phase-val');
  const equipVal = document.getElementById('night-equip-val');

  const nightLoop = createLoopAnimation(4600, 1400, t => {
    const x = 88 + (250 - 88) * Math.min(1, t / 0.45);
    droneEl.setAttribute('transform', `translate(${x.toFixed(1)}, 96)`);

    const pastSunset = x >= 190;
    const inNight = t >= 0.65;

    if (!pastSunset) {
      strobeGroup.setAttribute('opacity', '0');
      ledEl.setAttribute('fill', '#FFFFFF');
      phaseVal.textContent = 'Daylight';
      equipVal.textContent = 'Anti-collision light optional';
    } else {
      const pulse = (t * 7) % 1;
      strobeGroup.setAttribute('opacity', '1');
      ledEl.setAttribute('fill', pulse < 0.45 ? '#1D4ED8' : '#FFFFFF');
      flashRing.setAttribute('cx', x.toFixed(1));
      flashRing.setAttribute('r', (10 + pulse * 30).toFixed(1));
      flashRing.setAttribute('opacity', (1 - pulse).toFixed(2));
      beamEl.setAttribute('x1', x.toFixed(1));
      beamEl.setAttribute('x2', Math.min(580, x + 330).toFixed(1));

      if (!inNight) {
        phaseVal.textContent = 'Civil Twilight (30 min after sunset)';
        equipVal.textContent = 'Flashing anti-collision strobe ON';
      } else {
        phaseVal.textContent = 'Full Night Operations';
        equipVal.textContent = 'Strobe ON + Part 107 night training';
      }
    }
  }, toggleBtn);

  function syncNightQuiz() {
    container.querySelectorAll('.choice-btn').forEach(btn => {
      const val = btn.dataset.ans;
      btn.classList.remove('correct', 'wrong');
      if (state.night.chosen === val) btn.classList.add(val === '3' ? 'correct' : 'wrong');
    });
    const fb = document.getElementById('night-feedback');
    fb.textContent = state.night.feedback;
    fb.className = 'feedback-note ' + state.night.feedbackType;
  }

  toggleBtn.addEventListener('click', () => nightLoop.toggle());

  container.querySelectorAll('.choice-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const ans = btn.dataset.ans;
      state.night.chosen = ans;
      if (ans === '3') {
        state.night.feedback = 'Correct — anti-collision lights must be visible for at least 3 statute miles during civil twilight and night.';
        state.night.feedbackType = 'ok';
        markSolved('night');
      } else {
        state.night.feedback = 'Not quite. Look at the distance ruler reached by the strobe beam — Part 107 requires 3 statute miles.';
        state.night.feedbackType = 'err';
      }
      syncNightQuiz();
    });
  });

  syncNightQuiz();
}

// =========================================================================
// CARD 08: SECTIONAL CHART TRAPS — DASHED VS. FADED MAGENTA
// =========================================================================
function mountChartCard(container) {
  container.innerHTML = `
    <div class="segmented-row cols-2" id="chart-zone-tabs">
      <button type="button" class="seg-btn" data-zone="dashed">Dashed Magenta Ring</button>
      <button type="button" class="seg-btn" data-zone="faded">Faded Magenta Shading</button>
    </div>

    <div class="diagram-well">
      <button id="chart-toggle-btn" type="button" class="replay-btn">${PAUSE_ICON}<span>Pause</span></button>
      <svg id="chart-svg" viewBox="0 0 660 254" role="img" aria-label="Comparison of dashed magenta surface Class E and faded magenta 700 ft Class E on a sectional chart">
        <g id="chart-left-panel" style="cursor:pointer;">
          <rect x="22" y="20" width="296" height="136" rx="8" fill="#FFFFFF" stroke="#DDD9CE" stroke-width="1.2" />
          <text x="170" y="39" text-anchor="middle" fill="#181816" font-family="Public Sans, sans-serif" font-size="10.5" font-weight="700">DASHED MAGENTA RING</text>
          <circle cx="170" cy="96" r="46" fill="#FAEEF3" stroke="#B4235B" stroke-width="2.4" stroke-dasharray="7 5" />
          <circle cx="170" cy="96" r="9" fill="#B4235B" />
          <line x1="165" y1="101" x2="175" y2="91" stroke="#FFFFFF" stroke-width="2.2" />
          <text x="170" y="122" text-anchor="middle" fill="#B4235B" font-family="Courier Prime, monospace" font-size="9.5" font-weight="700">KMMU (Non-Towered)</text>
        </g>

        <g id="chart-right-panel" style="cursor:pointer;">
          <rect x="342" y="20" width="296" height="136" rx="8" fill="#FFFFFF" stroke="#DDD9CE" stroke-width="1.2" />
          <text x="490" y="39" text-anchor="middle" fill="#181816" font-family="Public Sans, sans-serif" font-size="10.5" font-weight="700">FADED MAGENTA SHADING</text>
          <circle cx="490" cy="96" r="50" fill="none" stroke="#B4235B" stroke-opacity="0.14" stroke-width="14" />
          <circle cx="490" cy="96" r="46" fill="none" stroke="#B4235B" stroke-opacity="0.28" stroke-width="6" />
          <circle cx="490" cy="96" r="43" fill="#FAF9F6" stroke="#B4235B" stroke-opacity="0.7" stroke-width="1.4" />
          <circle cx="490" cy="96" r="9" fill="#B4235B" />
          <line x1="485" y1="101" x2="495" y2="91" stroke="#FFFFFF" stroke-width="2.2" />
          <text x="490" y="122" text-anchor="middle" fill="#5C5A54" font-family="Courier Prime, monospace" font-size="9.5" font-weight="700">N51 (Non-Towered)</text>
        </g>

        <g transform="translate(0, 168)">
          <rect x="22" y="8" width="296" height="62" fill="#FAEEF3" stroke="#B4235B" stroke-width="1.5" stroke-dasharray="5 3" />
          <text x="170" y="34" text-anchor="middle" fill="#B4235B" font-family="Public Sans, sans-serif" font-size="10.5" font-weight="700">Controlled starts at 0 ft (Ground)</text>
          <text x="170" y="50" text-anchor="middle" fill="#5C5A54" font-family="Courier Prime, monospace" font-size="9.5">Drone layer (0–400 ft) is INSIDE Class E</text>

          <rect x="342" y="8" width="296" height="24" fill="#FAEEF3" stroke="#B4235B" stroke-width="1.2" />
          <rect x="342" y="32" width="296" height="38" fill="#EAF3EE" stroke="#1E6B45" stroke-width="1.2" stroke-dasharray="4 3" />
          <text x="490" y="23" text-anchor="middle" fill="#B4235B" font-family="Public Sans, sans-serif" font-size="9.5" font-weight="700">Class E starts at 700 ft AGL</text>
          <text x="490" y="55" text-anchor="middle" fill="#181816" font-family="Courier Prime, monospace" font-size="9.5" font-weight="700">0–400 ft drone layer = Open Class G</text>

          <circle id="chart-probe-left" cx="62" cy="60" r="6" fill="#1D4ED8" stroke="#FFFFFF" stroke-width="1.5" />
          <circle id="chart-probe-right" cx="382" cy="60" r="6" fill="#1D4ED8" stroke="#FFFFFF" stroke-width="1.5" />

          <line x1="22" y1="70" x2="318" y2="70" stroke="#181816" stroke-width="1.6" />
          <line x1="342" y1="70" x2="638" y2="70" stroke="#181816" stroke-width="1.6" />
        </g>
      </svg>

      <div id="chart-hud" class="canvas-hud"></div>
    </div>

    <div class="quiz-section">
      <div class="quiz-row">
        <span class="quiz-label">Starts at the ground (0 ft) and requires airport permission:</span>
        <button type="button" class="choice-btn" data-ans="dashed">Dashed magenta ring</button>
        <button type="button" class="choice-btn" data-ans="faded">Faded magenta shading</button>
        <button type="button" class="choice-btn" data-ans="neither">Neither</button>
      </div>
      <span id="chart-feedback" class="feedback-note"></span>
    </div>
  `;

  const toggleBtn = document.getElementById('chart-toggle-btn');
  const leftPanel = document.getElementById('chart-left-panel');
  const rightPanel = document.getElementById('chart-right-panel');
  const probeL = document.getElementById('chart-probe-left');
  const probeR = document.getElementById('chart-probe-right');

  const CHART_INFO = {
    dashed: {
      title: 'Dashed Magenta Ring · Surface Class E (0 ft)',
      desc: 'Controlled airspace touches the ground — even a 50 ft takeoff requires ATC / LAANC permission.'
    },
    faded: {
      title: 'Faded Magenta Shading · 700 ft Class E Floor',
      desc: 'Controlled airspace begins at 700 ft AGL, leaving the 0–400 ft drone layer open Class G.'
    }
  };

  function updateChartUI() {
    const z = state.chart.zone;
    const info = CHART_INFO[z];
    container.querySelectorAll('.seg-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.zone === z);
    });
    leftPanel.style.opacity = z === 'dashed' ? '1' : '0.6';
    rightPanel.style.opacity = z === 'faded' ? '1' : '0.6';
    document.getElementById('chart-hud').innerHTML = `
      <span class="canvas-hud-primary">${info.title}</span>
      <span class="canvas-hud-sub">${info.desc}</span>
    `;
  }

  const chartLoop = createLoopAnimation(3200, 1200, t => {
    const p = easeInOut(t);
    const y = 64 - 24 * p;
    probeL.setAttribute('cy', y.toFixed(1));
    probeR.setAttribute('cy', y.toFixed(1));
  }, toggleBtn);

  function syncChartQuiz() {
    container.querySelectorAll('.choice-btn').forEach(btn => {
      const val = btn.dataset.ans;
      btn.classList.remove('correct', 'wrong');
      if (state.chart.chosen === val) btn.classList.add(val === 'dashed' ? 'correct' : 'wrong');
    });
    const fb = document.getElementById('chart-feedback');
    fb.textContent = state.chart.feedback;
    fb.className = 'feedback-note ' + state.chart.feedbackType;
  }

  container.querySelectorAll('.seg-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      state.chart.zone = btn.dataset.zone;
      updateChartUI();
    });
  });

  leftPanel.addEventListener('click', () => { state.chart.zone = 'dashed'; updateChartUI(); });
  rightPanel.addEventListener('click', () => { state.chart.zone = 'faded'; updateChartUI(); });
  toggleBtn.addEventListener('click', () => chartLoop.toggle());

  container.querySelectorAll('.choice-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const ans = btn.dataset.ans;
      state.chart.chosen = ans;
      if (ans === 'dashed') {
        state.chart.zone = 'dashed';
        state.chart.feedback = 'Correct — a dashed magenta ring brings Class E controlled airspace all the way to the ground (0 ft).';
        state.chart.feedbackType = 'ok';
        markSolved('chart');
      } else {
        state.chart.zone = 'faded';
        state.chart.feedback = 'Not quite. Faded magenta shading starts at 700 ft AGL; only the dashed magenta ring reaches the ground (0 ft).';
        state.chart.feedbackType = 'err';
      }
      updateChartUI();
      syncChartQuiz();
    });
  });

  updateChartUI();
  syncChartQuiz();
}

// =========================================================================
// FOOTER, RESET DECK, KEYBOARD & MOBILE SWIPE NAVIGATION
// =========================================================================
function stepCard(delta) {
  if (state.mode === 'test') {
    const total = state.test.order.length;
    if (state.test.showResults) {
      if (delta < 0) {
        state.test.showResults = false;
        state.test.index = total - 1;
        renderCard();
      }
      return;
    }
    const next = state.test.index + delta;
    if (next >= 0 && next < total) {
      state.test.index = next;
      renderCard();
    } else if (next === total && Object.keys(state.test.answers).length === total) {
      state.test.showResults = true;
      renderCard();
    }
    return;
  }

  const deck = getActiveDeck();
  const cur = state.deckIndex[deck.id] || 0;
  const next = cur + delta;
  if (next >= 0 && next < deck.cards.length) {
    state.deckIndex[deck.id] = next;
    saveProgress();
    renderCard();
  }
}

document.querySelectorAll('#mode-switcher .mode-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const targetMode = btn.dataset.mode;
    if (targetMode === state.mode) return;
    if (targetMode === 'test') startTestSession(state.activeDeckId);
    else exitTestMode();
  });
});

document.getElementById('reset-deck-btn').addEventListener('click', () => {
  const deck = getActiveDeck();
  deck.cards.forEach(c => {
    state.solved[c.id] = false;
    state.revealed[c.id] = false;
    if (deck.isCustom) {
      const st = state.customCardState[c.id];
      if (st) { st.chosen = null; st.feedback = ''; st.feedbackType = ''; }
    } else if (deck.id === 'arset') {
      state.arset[c.id].chosen = null;
      state.arset[c.id].feedback = '';
      state.arset[c.id].feedbackType = '';
    } else if (state.part107Extra[c.id]) {
      state.part107Extra[c.id].chosen = null;
      state.part107Extra[c.id].feedback = '';
      state.part107Extra[c.id].feedbackType = '';
    } else if (state[c.id]) {
      state[c.id].chosen = null;
      state[c.id].feedback = '';
      state[c.id].feedbackType = '';
    }
  });
  state.deckIndex[deck.id] = 0;
  saveProgress();
  renderCard();
});

document.getElementById('prev-btn').addEventListener('click', () => stepCard(-1));
document.getElementById('next-btn').addEventListener('click', () => stepCard(1));

window.addEventListener('keydown', e => {
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
  if (e.key === 'ArrowRight') stepCard(1);
  else if (e.key === 'ArrowLeft') stepCard(-1);
});

let swipeStartX = null;
let swipeStartY = null;
const stageEl = document.getElementById('card-stage');

stageEl.addEventListener('touchstart', e => {
  if (e.touches.length !== 1) return;
  if (e.target.closest('[data-no-swipe="true"], input[type="range"]')) {
    swipeStartX = null;
    return;
  }
  swipeStartX = e.touches[0].clientX;
  swipeStartY = e.touches[0].clientY;
}, { passive: true });

stageEl.addEventListener('touchend', e => {
  if (swipeStartX === null || !e.changedTouches.length) return;
  const dx = e.changedTouches[0].clientX - swipeStartX;
  const dy = e.changedTouches[0].clientY - swipeStartY;
  swipeStartX = null;
  swipeStartY = null;

  if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.4) {
    if (dx < 0) stepCard(1);
    else if (dx > 0) stepCard(-1);
  }
}, { passive: true });

stageEl.addEventListener('click', e => {
  if (state.mode !== 'test' || state.test.showResults) return;
  const btn = e.target.closest('.choice-btn');
  if (!btn) return;
  const cardId = state.test.order[state.test.index];
  if (!cardId) return;

  if (state.test.answers[cardId]) {
    e.stopImmediatePropagation();
    e.preventDefault();
    return;
  }

  const ans = btn.dataset.ans;
  const correct = ans === getCorrectAnswer(cardId);
  state.test.answers[cardId] = { ans, correct };

  queueMicrotask(() => {
    lockTestCardChoices(cardId);
    refreshTakeaway(cardId);
  });
}, true);


// Deck Library & + New Deck Modal Wiring

const privacyBtn = document.getElementById('open-privacy-btn');
if (privacyBtn) {
  privacyBtn.addEventListener('click', () => openModal('privacy-modal'));
}

window.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    ['library-modal', 'create-modal', 'privacy-modal'].forEach(closeModal);
  }
});

document.getElementById('open-library-btn').addEventListener('click', () => openModal('library-modal'));
document.getElementById('open-create-btn').addEventListener('click', () => openModal('create-modal'));
document.getElementById('library-new-btn').addEventListener('click', () => {
  closeModal('library-modal');
  openModal('create-modal');
});

document.querySelectorAll('[data-close]').forEach(btn => {
  btn.addEventListener('click', () => closeModal(btn.dataset.close));
});

document.querySelectorAll('.modal-backdrop').forEach(bg => {
  bg.addEventListener('click', e => {
    if (e.target === bg) bg.hidden = true;
  });
});

const MAX_CHUNK_CHARS = 24000;
const MAX_CHUNKS = 4;

function countWords(text) {
  const m = String(text || '').trim().match(/\S+/g);
  return m ? m.length : 0;
}

function estimateAutoCardCount(words) {
  if (words < 80) return 2;
  return Math.max(3, Math.min(15, Math.round(words / 180)));
}

function splitNotesIntoChunks(rawText) {
  const clean = String(rawText || '').trim();
  if (clean.length <= MAX_CHUNK_CHARS) return { chunks: [clean], truncated: false };

  const paragraphs = clean.split(/\n\s*\n+/);
  const chunks = [];
  let current = '';

  for (const para of paragraphs) {
    if (chunks.length >= MAX_CHUNKS) break;
    if ((current + '\n\n' + para).length <= MAX_CHUNK_CHARS) {
      current = current ? current + '\n\n' + para : para;
    } else {
      if (current) chunks.push(current);
      if (chunks.length >= MAX_CHUNKS) {
        current = '';
        break;
      }
      current = para.length > MAX_CHUNK_CHARS ? para.slice(0, MAX_CHUNK_CHARS) : para;
    }
  }
  if (current && chunks.length < MAX_CHUNKS) chunks.push(current);

  const totalUsed = chunks.reduce((acc, c) => acc + c.length, 0);
  return { chunks, truncated: totalUsed < clean.length - 500 };
}

function updateBuilderMeter() {
  const notesEl = document.getElementById('builder-notes');
  const countEl = document.getElementById('builder-count');
  const meterEl = document.getElementById('builder-meter');
  if (!notesEl || !meterEl) return;

  const text = notesEl.value.trim();
  const words = countWords(text);
  if (!words) {
    meterEl.className = 'builder-meter mono';
    meterEl.textContent = 'Paste notes to see estimated card count.';
    return;
  }

  const { chunks, truncated } = splitNotesIntoChunks(text);
  const depthVal = countEl ? countEl.value : 'auto';
  const est = depthVal === 'auto' ? estimateAutoCardCount(words) : Number(depthVal);
  const sectionLabel = chunks.length > 1 ? ` · ${chunks.length} sections` : '';
  const truncLabel = truncated ? ' · Large guide: covers first ~96k chars' : '';

  meterEl.className = truncated ? 'builder-meter mono is-warn' : 'builder-meter mono';
  meterEl.textContent = `${words.toLocaleString()} words · Up to ${est} cards${sectionLabel}${truncLabel}`;
}

document.getElementById('builder-notes').addEventListener('input', updateBuilderMeter);
document.getElementById('builder-count').addEventListener('change', updateBuilderMeter);

document.getElementById('load-sample-notes-btn').addEventListener('click', () => {
  document.getElementById('builder-title').value = SAMPLE_CERT_TITLE;
  document.getElementById('builder-notes').value = SAMPLE_CERT_NOTES;
  updateBuilderMeter();
});

document.getElementById('create-deck-form').addEventListener('submit', async e => {
  e.preventDefault();
  const titleInput = document.getElementById('builder-title');
  const notesInput = document.getElementById('builder-notes');
  const countSelect = document.getElementById('builder-count');
  const statusEl = document.getElementById('builder-status');
  const submitBtn = document.getElementById('builder-submit-btn');
  const title = titleInput.value.trim();
  const notes = notesInput.value.trim();

  if (!title || notes.length < 30) {
    statusEl.hidden = false;
    statusEl.className = 'builder-status is-err';
    statusEl.textContent = 'Please add a deck title and at least a short paragraph of study notes.';
    return;
  }

  const words = countWords(notes);
  const { chunks } = splitNotesIntoChunks(notes);
  const depthVal = countSelect ? countSelect.value : 'auto';
  const totalTarget = depthVal === 'auto' ? estimateAutoCardCount(words) : Number(depthVal);

  submitBtn.disabled = true;
  submitBtn.textContent = 'Compiling…';
  statusEl.hidden = false;
  statusEl.className = 'builder-status';

  try {
    const collectedCards = [];
    const seenKeys = new Set();
    let lastError = null;

    for (let i = 0; i < chunks.length; i++) {
      const remainingChunks = chunks.length - i;
      const remainingCards = Math.max(1, totalTarget - collectedCards.length);
      const chunkTarget = Math.max(2, Math.min(16, Math.ceil(remainingCards / remainingChunks)));

      statusEl.textContent = chunks.length > 1
        ? `Compiling section ${i + 1} of ${chunks.length} (${collectedCards.length} cards so far)…`
        : 'Extracting testable concepts and mapping them to visual templates (~5–10 sec)…';

      const res = await fetch('/api/compile-deck', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          notes: chunks[i],
          targetCount: chunkTarget,
          sectionIndex: i + 1,
          totalSections: chunks.length,
          existingTitles: collectedCards.map(c => c.title)
        })
      });

      const payload = await res.json().catch(() => ({}));
      if (!res.ok || !payload.deck || !Array.isArray(payload.deck.cards)) {
        lastError = payload.error || 'Could not compile this section.';
        continue;
      }

      for (const card of payload.deck.cards) {
        const key = String(card.title || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
        if (!key || seenKeys.has(key)) continue;
        seenKeys.add(key);
        collectedCards.push(card);
      }
    }

    if (!collectedCards.length) {
      throw new Error(lastError || 'Could not find enough testable concepts in those notes.');
    }

    const deckId = 'custom_' + Date.now().toString(36);
    const finalCards = collectedCards.slice(0, Math.max(totalTarget, 16)).map((c, idx) => {
      const num = String(idx + 1).padStart(2, '0');
      const rawShort = String(c.shortLabel || c.title || `Concept ${idx + 1}`).replace(/^\d+\s*/, '').trim();
      const cleanShort = rawShort.length <= 20 ? rawShort : rawShort.slice(0, 20).replace(/\s+\S*$/, '').trim();
      return { ...c, id: `${deckId}_c${idx + 1}`, shortLabel: `${num} ${cleanShort}` };
    });

    const newDeck = {
      id: deckId,
      label: title,
      isCustom: true,
      summaryTitle: `${title} Complete — ${finalCards.length} of ${finalCards.length} Mastered`,
      summarySub: 'You’ve worked through every visual concept compiled from your study notes.',
      cards: finalCards
    };

    state.customDecks.unshift(newDeck);
    if (!saveCustomDecks()) {
      state.customDecks.shift();
      throw new Error('Browser storage is full. Delete an older custom deck from the Deck Library and try again.');
    }

    state.activeDeckId = newDeck.id;
    state.deckIndex[newDeck.id] = 0;
    state.mode = 'study';
    saveProgress();

    titleInput.value = '';
    notesInput.value = '';
    updateBuilderMeter();
    statusEl.hidden = true;
    closeModal('create-modal');
    renderCard();
  } catch (err) {
    statusEl.hidden = false;
    statusEl.className = 'builder-status is-err';
    statusEl.textContent = err.message || 'Something went wrong while compiling your deck.';
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Generate Visual Deck →';
  }
});

loadProgress();
renderCard();
