import { getLevelConfig } from './levels.js?v=56';
import {
  isValidWord,
  pickFrenchLetter,
  scoreTrace,
  estimateCascadeBonus,
  findHintWord,
  findBestScoringWords,
  findLongestWordInfo,
  formatWordWithAccents,
  getChainMultiplier,
  RARE_LETTERS
} from './words.js?v=61';
import { Renderer } from './renderer.js?v=61';
import { sound } from './audio.js?v=56';
import { fetchDefinition, fetchHintDefinition } from './definitions.js?v=58';
import {
  getPlayerProfile,
  fetchTop10,
  submitPlayerScore
} from './leaderboard.js?v=56';

const GRID_SIZE = 6;
const CLEAR_DURATION = 230;
const HINT_DURATION_MS = 7500;
const STORAGE_KEY = 'motris5_progress';
const SESSION_STORAGE_KEY = 'motris5_session';

// Nettoyage unique des anciennes sauvegardes v3/v4 lors du passage à Motris 5.0
try {
  localStorage.removeItem('motris3_progress');
  localStorage.removeItem('motris3_session');
  localStorage.removeItem('motris4_progress');
  localStorage.removeItem('motris4_session');
} catch { }

// Éléments DOM
const gameCanvas = document.getElementById('gameCanvas');
const boardFrame = document.getElementById('boardFrame');

const levelBadge = document.getElementById('levelBadge');
const movesVal = document.getElementById('movesVal');
const scoreVal = document.getElementById('scoreVal');
const totalScoreVal = document.getElementById('totalScoreVal');
const goalFill = document.getElementById('goalFill');
const goalScoreText = document.getElementById('goalScoreText');
const themeChip = document.getElementById('themeChip');
const chainChip = document.getElementById('chainChip');
const minLenChip = document.getElementById('minLenChip');
const subGoalChip = document.getElementById('subGoalChip');
const feverFill = document.getElementById('feverFill');
const feverText = document.getElementById('feverText');
const starMarks = [
  document.getElementById('starMark1'),
  document.getElementById('starMark2'),
  document.getElementById('starMark3')
];

const wordStrip = document.getElementById('wordStrip');
const wordsBar = document.getElementById('wordsBar');
const liveWordPill = document.getElementById('liveWordPill');
const toolsBar = document.getElementById('toolsBar');
const shuffleBtn = document.getElementById('shuffleBtn');
const hintBtn = document.getElementById('hintBtn');
const finishLevelBtn = document.getElementById('finishLevelBtn');
const undoBtn = document.getElementById('undoBtn');
const abandonBtn = document.getElementById('abandonBtn');

const startOverlay = document.getElementById('startOverlay');
const winOverlay = document.getElementById('winOverlay');
const failOverlay = document.getElementById('failOverlay');
const introTotalScore = document.getElementById('introTotalScore');
const introLevelTitle = document.getElementById('introLevelTitle');
const introLevelChips = document.getElementById('introLevelChips');

const winTitle = document.getElementById('winTitle');
const winStarsEl = document.getElementById('winStars');
const winScore = document.getElementById('winScore');
const winBonus = document.getElementById('winBonus');
const winBestWord = document.getElementById('winBestWord');
const winWordCount = document.getElementById('winWordCount');
const winTotalScore = document.getElementById('winTotalScore');
const winPlayerInput = document.getElementById('winPlayerInput');
const winPublishBtn = document.getElementById('winPublishBtn');
const winPublishStatus = document.getElementById('winPublishStatus');
const winNextTitle = document.getElementById('winNextTitle');
const winNextMeta = document.getElementById('winNextMeta');

const failScore = document.getElementById('failScore');
const failBestWord = document.getElementById('failBestWord');
const failGoalInfo = document.getElementById('failGoalInfo');

const leaderboardModal = document.getElementById('leaderboardModal');
const leaderboardList = document.getElementById('leaderboardList');
const lbMySummary = document.getElementById('lbMySummary');
const lbPlayerInput = document.getElementById('lbPlayerInput');
const lbPublishBtn = document.getElementById('lbPublishBtn');
const lbPublishStatus = document.getElementById('lbPublishStatus');
const levelsModal = document.getElementById('levelsModal');
const levelsGrid = document.getElementById('levelsGrid');
const levelsSummary = document.getElementById('levelsSummary');
const helpModal = document.getElementById('helpModal');

const defPopover = document.getElementById('defPopover');
const defPopWord = document.getElementById('defPopWord');
const defPopPts = document.getElementById('defPopPts');
const defPopPos = document.getElementById('defPopPos');
const defPopText = document.getElementById('defPopText');
const defPopInf = document.getElementById('defPopInf');
const defPopInfWord = document.getElementById('defPopInfWord');
const defPopInfText = document.getElementById('defPopInfText');
const hintDefCard = document.getElementById('hintDefCard');
const hintDefMeta = document.getElementById('hintDefMeta');
const hintDefPos = document.getElementById('hintDefPos');
const hintDefText = document.getElementById('hintDefText');
const closeHintDefBtn = document.getElementById('closeHintDefBtn');

const renderer = new Renderer(gameCanvas, GRID_SIZE);

function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        highestUnlocked: parsed.highestUnlocked || 1,
        stars: parsed.stars || {},
        bestScores: parsed.bestScores || {}
      };
    }
  } catch { }
  return { highestUnlocked: 1, stars: {}, bestScores: {} };
}

function saveProgress() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch { }
}

const progress = loadProgress();

function getTotalBestScore() {
  return Object.values(progress.bestScores || {}).reduce((sum, s) => sum + (s || 0), 0);
}

function getTotalStars() {
  return Object.values(progress.stars || {}).reduce((sum, s) => sum + (s || 0), 0);
}

function getLiveTotalScore() {
  const cfg = state.levelCfg;
  const prevBest = cfg ? (progress.bestScores?.[cfg.level] || 0) : 0;
  const delta = Math.max(0, state.score - prevBest);
  return getTotalBestScore() + delta;
}

function computeLevelStars(score, movesLeft, cfg) {
  const byScore = score >= cfg.star3 ? 3 : score >= cfg.star2 ? 2 : 1;
  const move3Req = Math.max(4, Math.ceil((cfg.moves || 10) * 0.4));
  const byMoves = movesLeft >= move3Req ? 3 : movesLeft >= 2 ? 2 : 1;
  return Math.max(byScore, byMoves);
}

function serializeGrid(grid) {
  return grid.map(row => row.map(cell => (cell ? {
    letter: cell.letter || '',
    mult: cell.mult || 1,
    power: cell.power || null,
    flame: Boolean(cell.flame),
    extraMove: Boolean(cell.extraMove),
    extraHint: Boolean(cell.extraHint),
    extraShuffle: Boolean(cell.extraShuffle),
    locked: Boolean(cell.locked),
    ice: cell.ice || 0,
    stone: Boolean(cell.stone),
    timer: cell.timer || 0
  } : null)));
}

function hydrateGrid(savedGrid, scale = 1) {
  return savedGrid.map((row, r) => row.map(cell => (cell ? createCell(r, cell.letter || '', {
    mult: cell.mult || 1,
    power: cell.power || null,
    flame: Boolean(cell.flame),
    extraMove: Boolean(cell.extraMove),
    extraHint: Boolean(cell.extraHint),
    extraShuffle: Boolean(cell.extraShuffle),
    locked: Boolean(cell.locked),
    ice: cell.ice || 0,
    stone: Boolean(cell.stone),
    timer: cell.timer || 0,
    startY: r,
    scale
  }) : null)));
}

function isValidSavedGrid(grid) {
  return Array.isArray(grid)
    && grid.length === GRID_SIZE
    && grid.every(row => Array.isArray(row) && row.length === GRID_SIZE && row.every(c => c && (c.stone || typeof c.letter === 'string')));
}

function saveActiveSession() {
  if (state.phase !== 'PLAYING' || state.movesLeft <= 0 || !isValidSavedGrid(state.grid)) return;
  try {
    const payload = {
      v: 1,
      levelNum: state.levelNum,
      grid: serializeGrid(state.grid),
      score: state.score,
      movesLeft: state.movesLeft,
      combo: state.combo,
      fever: state.fever,
      feverMovesLeft: state.feverMovesLeft,
      feverActive: state.feverActive,
      long4Count: state.long4Count,
      long5Count: state.long5Count,
      iceTotal: state.iceTotal,
      iceBroken: state.iceBroken,
      shufflesLeft: state.shufflesLeft,
      hintsLeft: state.hintsLeft,
      bestWord: state.bestWord,
      bestWordPts: state.bestWordPts,
      validatedWords: state.validatedWords,
      scoreGoalAnnounced: state.scoreGoalAnnounced,
      rngState: state.rngState >>> 0,
      activeHintDef: state.activeHintDef ? { ...state.activeHintDef } : null,
      undoSnapshot: state.undoSnapshot || null
    };
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(payload));
  } catch { }
}

function clearActiveSession() {
  try {
    localStorage.removeItem(SESSION_STORAGE_KEY);
  } catch { }
}

function restoreActiveSession() {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return false;
    const saved = JSON.parse(raw);
    if (!saved || !Number.isInteger(saved.levelNum) || saved.levelNum < 1) return false;
    if (!Number.isFinite(saved.movesLeft) || saved.movesLeft <= 0) {
      clearActiveSession();
      return false;
    }
    if (!isValidSavedGrid(saved.grid)) {
      clearActiveSession();
      return false;
    }

    const cfg = getLevelConfig(saved.levelNum);
    state.levelNum = cfg.level;
    state.levelCfg = cfg;
    state.phase = 'PLAYING';

    state.grid = hydrateGrid(saved.grid, 1);
    state.score = Math.max(0, Number(saved.score) || 0);
    state.movesLeft = Math.max(1, Math.floor(saved.movesLeft));
    state.combo = Math.max(0, Number(saved.combo) || 0);
    state.fever = Math.max(0, Number(saved.fever) || 0);
    state.feverMovesLeft = Math.max(0, Number(saved.feverMovesLeft) || 0);
    state.feverActive = Boolean(saved.feverActive);

    state.long4Count = Math.max(0, Number(saved.long4Count) || 0);
    state.long5Count = Math.max(0, Number(saved.long5Count) || 0);
    state.iceTotal = Number.isFinite(saved.iceTotal) ? saved.iceTotal : (cfg.iceCount || 0);
    state.iceBroken = Math.max(0, Number(saved.iceBroken) || 0);

    state.shufflesLeft = Number.isFinite(saved.shufflesLeft) ? saved.shufflesLeft : 2;
    state.hintsLeft = Number.isFinite(saved.hintsLeft) ? saved.hintsLeft : 2;
    state.bestWord = typeof saved.bestWord === 'string' ? saved.bestWord : '';
    state.bestWordPts = Math.max(0, Number(saved.bestWordPts) || 0);
    state.validatedWords = Array.isArray(saved.validatedWords) ? saved.validatedWords.slice(0, 10) : [];
    state.scoreGoalAnnounced = Boolean(saved.scoreGoalAnnounced);
    state.rngState = Number.isFinite(saved.rngState) ? (saved.rngState >>> 0) : createFreshSeed();
    state.activeHintDef = (saved.activeHintDef && typeof saved.activeHintDef.text === 'string' && Number.isFinite(saved.activeHintDef.len))
      ? { ...saved.activeHintDef }
      : null;
    state.undoSnapshot = (saved.undoSnapshot && isValidSavedGrid(saved.undoSnapshot.grid)) ? saved.undoSnapshot : null;

    state.isTracing = false;
    state.tracePath = [];
    state.traceValid = false;
    state.clearingSet = null;
    state.forgedCell = null;

    boardFrame.classList.toggle('fever-active', state.feverActive);
    hideAllOverlays();
    updateGridRecord();
    renderWordsBar();
    updateLivePill();
    updateHUD();
    if (state.activeHintDef) {
      showHintDefCard(state.activeHintDef);
    } else {
      hideHintDefCard();
    }
    renderer.resize();
    markDirty();
    renderer.spawnPopup('🔄 PARTIE REPRISE', 2.2, 2.5, '#00f5ff', 1.1);
    return true;
  } catch {
    return false;
  }
}

const state = {
  phase: 'MENU', // 'MENU' | 'PLAYING' | 'CLEARING' | 'WIN' | 'FAIL'
  levelNum: progress.highestUnlocked || 1,
  levelCfg: getLevelConfig(progress.highestUnlocked || 1),
  grid: [],

  score: 0,
  movesLeft: 12,
  combo: 0,
  fever: 0,
  feverMovesLeft: 0,
  feverActive: false,

  long4Count: 0,
  long5Count: 0,
  iceTotal: 0,
  iceBroken: 0,

  shufflesLeft: 2,
  hintsLeft: 2,
  bestWord: '',
  bestWordPts: 0,
  validatedWords: [],
  scoreGoalAnnounced: false,
  rngState: createFreshSeed(),
  undoSnapshot: null,

  isTracing: false,
  tracePath: [],
  traceValid: false,
  hintPath: null,
  hintWord: '',
  hintHitsIce: false,
  hintIcon: '',
  hintLabelText: '',
  hintNotice: '',
  hintNoticeTimer: null,
  activeHintDef: null,
  hintLoading: false,
  hintStart: 0,
  hintDurationMs: HINT_DURATION_MS,
  hintTimer: null,

  clearingSet: null,
  forgedCell: null, // { r, c, power }
  gridMaxLen: 0,
  clearingStart: 0,
  clearingProgress: 0,
  dirty: true,
  lastPulseDraw: 0,
  lastHintDraw: 0,
  wasInPulseWindow: false,
  lastTime: 0
};

function createFreshSeed() {
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    return buf[0] || 0x9e3779b9;
  }
  return ((Date.now() ^ Math.floor(Math.random() * 0x100000000)) >>> 0) || 0x9e3779b9;
}

function nextRandom() {
  // PRNG déterministe (Mulberry32) : annuler et rejouer un coup redonne exactement les mêmes lettres et bonus
  let t = (state.rngState = ((state.rngState >>> 0) + 0x6D2B79F5) >>> 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function markDirty() {
  state.dirty = true;
}

// --- Génération de plateau 6×6 ---
function createCell(r, letter, opts = {}) {
  return {
    letter,
    mult: opts.mult || 1,
    power: opts.power || null,
    flame: Boolean(opts.flame),
    extraMove: Boolean(opts.extraMove),
    extraHint: Boolean(opts.extraHint),
    extraShuffle: Boolean(opts.extraShuffle),
    locked: Boolean(opts.locked),
    ice: opts.ice || 0,
    stone: Boolean(opts.stone),
    timer: opts.timer || 0,
    y: opts.startY !== undefined ? opts.startY : r,
    vy: 0,
    scale: opts.scale !== undefined ? opts.scale : 1
  };
}

function buildLevelGrid(cfg) {
  const grid = Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(null));
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      grid[r][c] = createCell(r, pickFrenchLetter(grid), { startY: -1.5 - (GRID_SIZE - 1 - r) * 0.45 });
    }
  }

  const coords = [];
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      coords.push([r, c]);
    }
  }
  for (let i = coords.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [coords[i], coords[j]] = [coords[j], coords[i]];
  }

  let idx = 0;
  // 1. Tuiles Pierre 🪨 (obstacles à détruire par mot adjacent ou explosion)
  for (let i = 0; i < (cfg.stoneCount || 0) && idx < coords.length; i++, idx++) {
    const [r, c] = coords[idx];
    grid[r][c].stone = true;
    grid[r][c].letter = '';
  }
  // 2. Tuiles gelées ❄️ (simple = 1, double = 2) — éviter les lettres rares difficiles sous la glace
  const doubleCount = cfg.doubleIceCount || 0;
  for (let i = 0; i < (cfg.iceCount || 0) && idx < coords.length; i++, idx++) {
    const [r, c] = coords[idx];
    grid[r][c].ice = i < doubleCount ? 2 : 1;
    if (RARE_LETTERS.has(grid[r][c].letter)) {
      grid[r][c].letter = pickIceFriendlyLetter();
    }
  }
  // 3. Tuiles Compte à rebours ⏳ & Verrous 🔒
  for (let i = 0; i < (cfg.timerCount || 0) && idx < coords.length; i++, idx++) {
    const [r, c] = coords[idx];
    grid[r][c].timer = cfg.timerStart || 5;
  }
  for (let i = 0; i < (cfg.lockedCount || 0) && idx < coords.length; i++, idx++) {
    const [r, c] = coords[idx];
    grid[r][c].locked = true;
    if (RARE_LETTERS.has(grid[r][c].letter)) {
      grid[r][c].letter = pickIceFriendlyLetter();
    }
  }
  // 4. Multiplicateurs ×2 / ×3 (×3 plus rare)
  for (let i = 0; i < (cfg.multCount || 0) && idx < coords.length; i++, idx++) {
    const [r, c] = coords[idx];
    grid[r][c].mult = Math.random() < 0.16 ? 3 : 2;
  }
  // 5. Bonus initiaux (💣, ⚡, 🌈, 🔥, ⏰+1)
  for (let i = 0; i < (cfg.preBombs || 0) && idx < coords.length; i++, idx++) {
    const [r, c] = coords[idx];
    grid[r][c].power = 'bomb';
  }
  for (let i = 0; i < (cfg.preLightnings || 0) && idx < coords.length; i++, idx++) {
    const [r, c] = coords[idx];
    grid[r][c].power = 'lightning';
  }
  for (let i = 0; i < (cfg.prePrisms || 0) && idx < coords.length; i++, idx++) {
    const [r, c] = coords[idx];
    grid[r][c].power = 'prism';
  }
  for (let i = 0; i < (cfg.preFlames || 0) && idx < coords.length; i++, idx++) {
    const [r, c] = coords[idx];
    if (grid[r][c].ice === 0) grid[r][c].flame = true;
  }
  for (let i = 0; i < (cfg.preExtraMoves || 0) && idx < coords.length; i++, idx++) {
    const [r, c] = coords[idx];
    grid[r][c].extraMove = true;
  }

  return grid;
}

function updateGridRecord() {
  if (!state.grid) {
    state.gridMaxLen = 0;
    return;
  }
  const minLen = state.levelCfg?.minWordLen || 3;
  const info = findLongestWordInfo(state.grid, minLen);
  state.gridMaxLen = info.maxLen || 0;
}

function isRecordWord(word) {
  const minLen = state.levelCfg?.minWordLen || 3;
  const minRecLen = Math.max(minLen + 2, 5);
  return state.gridMaxLen >= minRecLen && word.length >= state.gridMaxLen;
}

function ensurePlayableGrid(force = false) {
  const minLen = state.levelCfg?.minWordLen || 3;
  if (!force && minLen <= 3 && (state.levelCfg?.stoneCount || 0) === 0) {
    updateGridRecord();
    return;
  }
  let hint = findHintWord(state.grid, { minLen, preferredMinLen: minLen, maxLen: 6 });
  let tries = 0;
  while (!hint && tries < 8) {
    shuffleGridLetters(true);
    hint = findHintWord(state.grid, { minLen, preferredMinLen: minLen, maxLen: 6 });
    tries++;
  }
  updateGridRecord();
}

function pickIceFriendlyLetter() {
  const pool = 'EEEEAAAAIIIOOOUURRSSNNTTLLDDCCMM';
  return pool[Math.floor(Math.random() * pool.length)];
}

function shuffleGridLetters(silent = false) {
  const letters = [];
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      const cell = state.grid[r][c];
      if (cell && !cell.stone) letters.push(cell.letter);
    }
  }
  for (let i = letters.length - 1; i > 0; i--) {
    const j = Math.floor(nextRandom() * (i + 1));
    [letters[i], letters[j]] = [letters[j], letters[i]];
  }
  let k = 0;
  const frozenRareCells = [];
  const safeSwapCells = [];
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      const cell = state.grid[r][c];
      if (cell && !cell.stone) {
        cell.letter = letters[k++];
        cell.scale = 0.5;
        if ((cell.ice || 0) > 0 && RARE_LETTERS.has(cell.letter)) {
          frozenRareCells.push(cell);
        } else if ((cell.ice || 0) === 0 && !RARE_LETTERS.has(cell.letter)) {
          safeSwapCells.push(cell);
        }
      }
    }
  }
  // Prévenir l'apparition d'une lettre rare sur une tuile gelée après mélange
  for (const fCell of frozenRareCells) {
    if (safeSwapCells.length === 0) break;
    const sCell = safeSwapCells.pop();
    const tmp = fCell.letter;
    fCell.letter = sCell.letter;
    sCell.letter = tmp;
  }
  if (!silent) {
    sound.shuffle();
    renderer.spawnPopup('🔀 MÉLANGÉ !', 2.5, 2.5, '#00f5ff', 1.1);
  }
  markDirty();
}

// --- Démarrage de niveau ---
function getLevelChips(cfg) {
  const chips = [];
  if (cfg.themeBadge) chips.push(cfg.themeBadge);
  chips.push(
    `🎯 ${cfg.targetScore.toLocaleString('fr-FR')} pts`,
    `⚡ ${cfg.moves} coups`
  );
  if (cfg.goalType === 'ice') chips.push(`❄️ ${cfg.goalCount} glaces`);
  else if (cfg.goalType === 'long4') chips.push(`📝 ${cfg.goalCount} mots 4+`);
  else if (cfg.goalType === 'long5') chips.push(`📝 ${cfg.goalCount} mots 5+`);
  if ((cfg.stoneCount || 0) > 0) chips.push(`🪨 ${cfg.stoneCount} rochers`);
  if ((cfg.lockedCount || 0) > 0) chips.push(`🔒 ${cfg.lockedCount} verrous`);
  if ((cfg.timerCount || 0) > 0) chips.push(`⏳ Bombes (${cfg.timerStart || 4} coups)`);
  if ((cfg.minWordLen || 3) >= 4) chips.push(`📏 ${cfg.minWordLen}+ lettres min.`);
  return chips;
}

function updateIntroOverlay() {
  const cfg = getLevelConfig(state.levelNum);
  if (introTotalScore) {
    introTotalScore.textContent = getTotalBestScore().toLocaleString('fr-FR');
  }
  introLevelTitle.textContent = `Niveau ${cfg.level} — ${cfg.title}`;
  introLevelChips.innerHTML = getLevelChips(cfg)
    .map(c => `<span class="preview-chip">${c}</span>`)
    .join('');
}

function startLevel(levelNum) {
  sound.init();
  const cfg = getLevelConfig(levelNum);
  state.levelNum = cfg.level;
  state.levelCfg = cfg;
  state.phase = 'PLAYING';

  state.score = 0;
  state.movesLeft = cfg.moves;
  state.combo = 0;
  state.fever = 0;
  state.feverMovesLeft = 0;
  state.feverActive = false;

  state.long4Count = 0;
  state.long5Count = 0;
  state.iceTotal = cfg.iceCount || 0;
  state.iceBroken = 0;

  state.shufflesLeft = Number.isFinite(cfg.shuffles) ? cfg.shuffles : 2;
  state.hintsLeft = Number.isFinite(cfg.hints) ? cfg.hints : 2;
  state.bestWord = '';
  state.bestWordPts = 0;
  state.validatedWords = [];
  state.scoreGoalAnnounced = false;
  state.rngState = createFreshSeed();
  state.undoSnapshot = null;
  disarmAbandonButton();

  state.isTracing = false;
  state.tracePath = [];
  state.traceValid = false;
  clearHint();
  state.clearingSet = null;
  state.forgedCell = null;

  state.grid = buildLevelGrid(cfg);
  ensurePlayableGrid();

  boardFrame.classList.remove('fever-active');
  hideAllOverlays();
  renderWordsBar();
  updateLivePill();
  updateHUD();
  renderer.resize();
  markDirty();
  saveActiveSession();
}

function hideAllOverlays() {
  startOverlay.classList.remove('active');
  winOverlay.classList.remove('active');
  failOverlay.classList.remove('active');
}

function countRemainingIce() {
  let left = 0;
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if ((state.grid[r][c]?.ice || 0) > 0) left++;
    }
  }
  return left;
}

function isSubGoalComplete() {
  const cfg = state.levelCfg;
  if (cfg.goalType === 'ice') return countRemainingIce() === 0;
  if (cfg.goalType === 'long4') return state.long4Count >= cfg.goalCount;
  if (cfg.goalType === 'long5') return state.long5Count >= cfg.goalCount;
  return true;
}

function isLevelWon() {
  const cfg = state.levelCfg;
  if (cfg.goalType === 'score') {
    if (state.score < cfg.targetScore) return false;
    // Sur un niveau « Score », on laisse le joueur utiliser ses coups restants jusqu'à 3★ ou 0 coup (ou cliquer sur Valider)
    return state.score >= cfg.star3 || state.movesLeft <= 0;
  }
  return state.score >= cfg.targetScore && isSubGoalComplete();
}

function updateHUD() {
  const cfg = state.levelCfg;
  levelBadge.textContent = `NIV. ${cfg.level}`;
  movesVal.textContent = String(state.movesLeft);
  movesVal.classList.toggle('low', state.movesLeft <= 3);
  scoreVal.textContent = state.score.toLocaleString('fr-FR');
  if (totalScoreVal) {
    totalScoreVal.textContent = getLiveTotalScore().toLocaleString('fr-FR');
  }

  // Barre d'objectif & étoiles (échelle sur star3)
  const pct = Math.min(100, Math.round((state.score / cfg.star3) * 100));
  goalFill.style.width = `${pct}%`;
  goalScoreText.textContent = `${state.score.toLocaleString('fr-FR')} / ${cfg.targetScore.toLocaleString('fr-FR')}`;

  const thresholds = [cfg.targetScore, cfg.star2, cfg.star3];
  thresholds.forEach((th, i) => {
    const leftPct = Math.min(96, Math.max(12, Math.round((th / cfg.star3) * 100)));
    if (starMarks[i]) {
      starMarks[i].style.left = `${leftPct}%`;
      starMarks[i].classList.toggle('lit', state.score >= th);
    }
  });

  // Badge thème & chaîne stratégique
  if (themeChip) {
    if (cfg.themeBadge) {
      themeChip.style.display = 'inline-flex';
      themeChip.textContent = cfg.themeBadge;
      themeChip.style.borderColor = cfg.themeColor || '#00f5ff';
      themeChip.title = cfg.themeDesc || '';
    } else {
      themeChip.style.display = 'none';
    }
  }

  const curChainMult = getChainMultiplier(state.combo);
  if (chainChip) {
    if (curChainMult > 1) {
      chainChip.style.display = 'inline-flex';
      chainChip.textContent = `⚡×${curChainMult}`;
    } else {
      chainChip.style.display = 'none';
    }
  }

  // Badge longueur min si >= 4
  const minLen = cfg.minWordLen || 3;
  if (minLenChip) {
    if (minLen >= 4) {
      minLenChip.style.display = 'inline-flex';
      minLenChip.textContent = `${minLen}+ LET.`;
    } else {
      minLenChip.style.display = 'none';
    }
  }

  // Objectif secondaire
  if (cfg.goalType === 'ice') {
    const done = state.iceTotal - countRemainingIce();
    subGoalChip.style.display = 'inline-flex';
    subGoalChip.textContent = `❄️ ${done}/${state.iceTotal}`;
    subGoalChip.classList.toggle('done', done >= state.iceTotal);
  } else if (cfg.goalType === 'long4') {
    subGoalChip.style.display = 'inline-flex';
    subGoalChip.textContent = `4+ let. ${Math.min(state.long4Count, cfg.goalCount)}/${cfg.goalCount}`;
    subGoalChip.classList.toggle('done', state.long4Count >= cfg.goalCount);
  } else if (cfg.goalType === 'long5') {
    subGoalChip.style.display = 'inline-flex';
    subGoalChip.textContent = `5+ let. ${Math.min(state.long5Count, cfg.goalCount)}/${cfg.goalCount}`;
    subGoalChip.classList.toggle('done', state.long5Count >= cfg.goalCount);
  } else {
    subGoalChip.style.display = 'none';
  }

  // Fièvre Fluo (2 coups en ×1.5)
  const fPct = state.feverActive ? Math.round((state.feverMovesLeft / 2) * 100) : Math.min(100, Math.round(state.fever));
  feverFill.style.width = `${fPct}%`;
  feverText.textContent = state.feverActive ? `×1.5 (${state.feverMovesLeft})` : `${fPct}%`;

  // Boutons outils
  shuffleBtn.textContent = `🔀 Mélanger (${state.shufflesLeft})`;
  shuffleBtn.disabled = state.shufflesLeft <= 0 || state.phase !== 'PLAYING';
  hintBtn.textContent = state.hintLoading ? '💡 Indice…' : `💡 Indice (${state.hintsLeft})`;
  hintBtn.disabled = state.hintLoading || (state.hintsLeft <= 0 && !state.activeHintDef) || state.phase !== 'PLAYING';

  const canFinishNow = (
    state.phase === 'PLAYING'
    && cfg.goalType === 'score'
    && state.score >= cfg.targetScore
    && state.movesLeft > 0
  );
  if (toolsBar) toolsBar.classList.toggle('can-finish', canFinishNow);
  if (finishLevelBtn) {
    if (canFinishNow) {
      const previewStars = computeLevelStars(state.score + state.movesLeft * 300, state.movesLeft, cfg);
      finishLevelBtn.style.display = 'block';
      finishLevelBtn.textContent = `🏁 Valider (${previewStars}★)`;
    } else {
      finishLevelBtn.style.display = 'none';
    }
  }
  if (undoBtn) {
    undoBtn.disabled = state.phase !== 'PLAYING' || !state.undoSnapshot;
  }
  if (abandonBtn) {
    abandonBtn.disabled = state.phase !== 'PLAYING';
    if (state.phase !== 'PLAYING') disarmAbandonButton();
  }
}

// --- Pilule mot en direct ---
function getTracedWord() {
  return state.tracePath.map(([r, c]) => state.grid[r][c]?.letter || '').join('');
}

let invalidShakeTimer = null;

function updateLivePill(invalidShake = false) {
  if (invalidShake) {
    clearTimeout(invalidShakeTimer);
    wordStrip?.classList.add('show-live');
    liveWordPill.classList.remove('valid', 'invalid', 'hint-active');
    void liveWordPill.offsetWidth;
    liveWordPill.classList.add('invalid');
    invalidShakeTimer = setTimeout(() => {
      if (state.tracePath.length === 0) updateLivePill();
    }, 420);
    return;
  }
  clearTimeout(invalidShakeTimer);
  liveWordPill.classList.remove('invalid');

  const minLen = state.levelCfg?.minWordLen || 3;
  if (state.tracePath.length === 0) {
    liveWordPill.classList.remove('valid', 'active');
    if (state.activeHintDef) {
      liveWordPill.classList.add('hint-active');
      wordStrip?.classList.add('show-live');
      const recBadge = state.activeHintDef.isRecord ? ' 👑' : '';
      liveWordPill.innerHTML = `<span class="live-hint-word">💡 Mot max : <strong>${state.activeHintDef.len} lettres</strong>${recBadge} (+${state.activeHintDef.points.toLocaleString('fr-FR')} pts)</span>`;
    } else if (state.hintWord) {
      liveWordPill.classList.add('hint-active');
      wordStrip?.classList.add('show-live');
      const icon = state.hintIcon || (state.hintHitsIce ? '💡❄️' : '💡');
      liveWordPill.innerHTML = state.hintLabelText
        || `<span class="live-hint-word">${icon} Indice : <strong>${state.hintWord}</strong></span>`;
    } else if (state.hintNotice) {
      liveWordPill.classList.add('hint-active');
      wordStrip?.classList.add('show-live');
      liveWordPill.innerHTML = `<span class="live-hint-word">${state.hintNotice}</span>`;
    } else {
      liveWordPill.classList.remove('hint-active');
      wordStrip?.classList.remove('show-live');
      liveWordPill.innerHTML = `<span class="live-hint">Glisse sur ${minLen}+ lettres voisines pour former un mot</span>`;
    }
    return;
  }

  const word = getTracedWord();
  const cells = state.tracePath.map(([r, c]) => state.grid[r][c]);
  const lockMinLen = Math.max(minLen + 1, 4);
  const hasLocked = cells.some(c => Boolean(c?.locked));
  const dictValid = isValidWord(word, minLen);
  const valid = dictValid && (!hasLocked || word.length >= lockMinLen);
  state.traceValid = valid;
  liveWordPill.classList.remove('hint-active', 'record');
  liveWordPill.classList.add('active');
  liveWordPill.classList.toggle('valid', valid);
  wordStrip?.classList.add('show-live');

  if (valid) {
    const isRecord = isRecordWord(word);
    const isChainUp = isRecord || word.length >= minLen + 2 || cells.some(c => Boolean(c.locked || (c.timer || 0) > 0));
    const isChainHold = word.length >= minLen + 1 || cells.some(c => Boolean(c.power || c.flame || c.extraMove || c.extraHint || c.extraShuffle || (c.ice || 0) > 0));
    const nextStep = isRecord
      ? Math.min(5, state.combo + 2)
      : isChainUp
        ? Math.min(5, state.combo + 1)
        : isChainHold
          ? state.combo
          : 0;
    const previewChain = getChainMultiplier(nextStep);
    const { points } = scoreTrace(cells, state.feverActive, previewChain, isRecord ? 1.75 : 1);
    const { bonusPoints, timerPoints } = estimateCascadeBonus(state.grid, state.tracePath, {
      bonusScoreMult: state.levelCfg?.bonusScoreMult || 1,
      timerBonusMove: Boolean(state.levelCfg?.timerBonusMove)
    });
    const totalPreview = points + bonusPoints + timerPoints;
    const powerTag = word.length >= 7 ? ' 🌈' : word.length === 6 ? ' ⚡' : word.length === 5 ? ' 💣' : '';
    const recordTag = isRecord ? ' 👑×1.75' : '';
    liveWordPill.classList.toggle('record', isRecord);
    liveWordPill.innerHTML = `<span class="live-word">${formatWordWithAccents(word)}${powerTag}${recordTag}</span> <span class="live-pts">+${totalPreview.toLocaleString('fr-FR')}</span>`;
  } else if (dictValid && hasLocked) {
    liveWordPill.innerHTML = `<span class="live-word">${formatWordWithAccents(word)}</span> <span class="live-lock">🔒 ${lockMinLen}+ let.</span>`;
  } else {
    liveWordPill.innerHTML = `<span class="live-word">${word}</span>`;
  }
}

// --- Définitions Wiktionnaire & Bandeau mots validés ---
function positionDefPopover(anchorEl) {
  const rect = anchorEl.getBoundingClientRect();
  const popW = Math.min(300, window.innerWidth - 20);
  const popH = defPopover.offsetHeight || 120;
  const left = Math.max(10, Math.min(window.innerWidth - popW - 10, rect.left + rect.width / 2 - popW / 2));
  const top = Math.max(10, Math.min(window.innerHeight - popH - 12, rect.bottom + 8));
  defPopover.style.left = `${left}px`;
  defPopover.style.top = `${top}px`;
}

async function showWordDefinition(entry, anchorEl, autoHideMs = 0) {
  const word = typeof entry === 'string' ? entry : entry.word;
  const pts = typeof entry === 'object' ? (entry.pts || 0) : 0;

  clearTimeout(defHideTimer);
  defPopWord.textContent = formatWordWithAccents(word);
  if (defPopPts) {
    defPopPts.textContent = `+${pts.toLocaleString('fr-FR')} pts`;
    defPopPts.style.display = pts > 0 ? 'inline-flex' : 'none';
  }
  defPopPos.textContent = 'Recherche…';
  defPopText.textContent = 'Chargement de la définition…';
  if (defPopInf) defPopInf.style.display = 'none';
  positionDefPopover(anchorEl);
  defPopover.classList.add('visible');

  const def = await fetchDefinition(word);
  if (defPopover.classList.contains('visible')) {
    defPopWord.textContent = def.title || word;
    defPopPos.textContent = def.pos || 'Français';
    defPopText.textContent = def.text;
    if (defPopInf) {
      if (def.infinitive) {
        defPopInfWord.textContent = def.infinitive.title;
        defPopInfText.textContent = def.infinitive.text;
        defPopInf.style.display = 'block';
      } else {
        defPopInf.style.display = 'none';
      }
    }
    positionDefPopover(anchorEl);
  }
  if (autoHideMs > 0) {
    defHideTimer = setTimeout(hideWordDefinition, autoHideMs);
  }
}

let defHideTimer = null;
function hideWordDefinition() {
  clearTimeout(defHideTimer);
  defPopover.classList.remove('visible');
}

window.addEventListener('pointerdown', (e) => {
  if (defPopover.classList.contains('visible') && !e.target.closest?.('.mword-chip')) {
    hideWordDefinition();
  }
});

function renderWordsBar() {
  wordStrip?.classList.toggle('has-words', state.validatedWords.length > 0);
  if (state.validatedWords.length === 0) {
    wordsBar.innerHTML = '<span class="mword-empty">Mots validés — clique pour la définition…</span>';
    return;
  }
  wordsBar.innerHTML = '';
  for (const entry of state.validatedWords) {
    const chip = document.createElement('button');
    chip.className = 'mword-chip';
    const mult = entry.mult > 1 ? ` ×${entry.mult}` : '';
    chip.innerHTML = `${formatWordWithAccents(entry.word)}${mult} <span>ⓘ</span>`;
    chip.addEventListener('mouseenter', () => showWordDefinition(entry, chip));
    chip.addEventListener('mouseleave', hideWordDefinition);
    chip.addEventListener('click', (e) => {
      e.stopPropagation();
      showWordDefinition(entry, chip, 5500);
    });
    wordsBar.appendChild(chip);
  }
}

function addValidatedWord(word, pts, mult) {
  state.validatedWords.unshift({ word, pts, mult });
  if (state.validatedWords.length > 10) state.validatedWords.pop();
  renderWordsBar();
}

// --- Tracé tactile & souris sur la grille 6×6 ---
function getCellFromPointer(clientX, clientY, requireTightHitbox = false) {
  const rect = gameCanvas.getBoundingClientRect();
  const x = clientX - rect.left;
  const y = clientY - rect.top;
  if (x < 0 || y < 0 || x >= rect.width || y >= rect.height) return null;

  const cs = rect.width / GRID_SIZE;
  const c = Math.floor(x / cs);
  const r = Math.floor(y / cs);
  if (r < 0 || r >= GRID_SIZE || c < 0 || c >= GRID_SIZE) return null;

  if (requireTightHitbox) {
    const cx = (c + 0.5) * cs;
    const cy = (r + 0.5) * cs;
    if (Math.hypot(x - cx, y - cy) > cs * 0.42) return null;
  }
  return [r, c];
}

function positionHintDefCard() {
  if (!hintDefCard || !boardFrame) return;
  const boardRect = boardFrame.getBoundingClientRect();
  const vw = window.innerWidth;
  const cardW = Math.min(440, vw - 16);
  hintDefCard.style.width = `${cardW}px`;
  const cardH = hintDefCard.offsetHeight || 110;

  // En mode paysage (plateau à gauche, outils à droite), ancrer au-dessus de la colonne de droite
  const isLandscapeSplit = vw >= 760 && boardRect.left < vw * 0.35 && boardRect.right < vw - 280;
  if (isLandscapeSplit) {
    const rightColLeft = boardRect.right + 16;
    const rightColW = vw - rightColLeft - 14;
    const w = Math.min(420, Math.max(260, rightColW));
    hintDefCard.style.width = `${w}px`;
    const left = Math.max(rightColLeft, Math.min(vw - w - 12, rightColLeft + (rightColW - w) / 2));
    hintDefCard.style.left = `${left}px`;
    hintDefCard.style.top = '10px';
  } else {
    const left = Math.max(8, Math.min(vw - cardW - 8, boardRect.left + (boardRect.width - cardW) / 2));
    const top = Math.max(8, boardRect.top - cardH - 6);
    hintDefCard.style.left = `${left}px`;
    hintDefCard.style.top = `${top}px`;
  }
}

function showHintDefCard(hintDef) {
  if (!hintDefCard || !hintDef) return;
  if (hintDefMeta) {
    const rec = hintDef.isRecord ? ' 👑' : '';
    const bonusNote = (hintDef.bonusPts || 0) > 0 ? ' (bonus inclus)' : '';
    hintDefMeta.textContent = `${hintDef.len} let.${rec} · +${hintDef.points.toLocaleString('fr-FR')} pts${bonusNote}`;
  }
  if (hintDefPos) {
    hintDefPos.textContent = hintDef.pos || 'Français';
  }
  if (hintDefText) {
    hintDefText.textContent = hintDef.text || '';
  }
  positionHintDefCard();
  hintDefCard.classList.add('visible');
  requestAnimationFrame(positionHintDefCard);
}

function hideHintDefCard() {
  hintDefCard?.classList.remove('visible');
}

closeHintDefBtn?.addEventListener('click', (e) => {
  e.stopPropagation();
  hideHintDefCard();
});

function clearHint() {
  clearTimeout(state.hintTimer);
  clearTimeout(state.hintNoticeTimer);
  const hadHint = Boolean(state.hintPath || state.hintWord || state.hintNotice || state.activeHintDef);
  state.hintPath = null;
  state.hintWord = '';
  state.hintHitsIce = false;
  state.hintIcon = '';
  state.hintLabelText = '';
  state.hintNotice = '';
  state.activeHintDef = null;
  hideHintDefCard();
  if (hadHint) {
    updateLivePill();
    markDirty();
  }
}

gameCanvas.addEventListener('pointerdown', (e) => {
  if (state.phase !== 'PLAYING') return;
  sound.init();
  const hit = getCellFromPointer(e.clientX, e.clientY, false);
  if (!hit) return;

  const [r, c] = hit;
  if (!state.grid[r][c] || state.grid[r][c].stone) return;

  e.preventDefault();
  state.isTracing = true;
  state.tracePath = [[r, c]];
  gameCanvas.setPointerCapture?.(e.pointerId);
  sound.selectLetter(0);
  updateLivePill();
  markDirty();
});

window.addEventListener('pointermove', (e) => {
  if (!state.isTracing || state.phase !== 'PLAYING') return;
  const hit = getCellFromPointer(e.clientX, e.clientY, true);
  if (!hit) return;

  const [r, c] = hit;
  const path = state.tracePath;
  const len = path.length;
  if (len === 0) return;

  const [lastR, lastC] = path[len - 1];
  if (r === lastR && c === lastC) return;

  // Retour arrière sur l'avant-dernière tuile
  if (len >= 2) {
    const [prevR, prevC] = path[len - 2];
    if (r === prevR && c === prevC) {
      path.pop();
      sound.backtrack();
      updateLivePill();
      markDirty();
      return;
    }
  }

  // Adjacente (8 directions) et pas déjà dans le tracé (ignore les rochers 🪨)
  if (Math.abs(r - lastR) <= 1 && Math.abs(c - lastC) <= 1) {
    const already = path.some(([pr, pc]) => pr === r && pc === c);
    if (!already && path.length < 8 && state.grid[r][c] && !state.grid[r][c].stone) {
      path.push([r, c]);
      sound.selectLetter(path.length - 1);
      updateLivePill();
      markDirty();
    }
  }
});

function handleTraceRelease() {
  if (!state.isTracing) return;
  state.isTracing = false;

  if (state.phase !== 'PLAYING' || state.tracePath.length === 0) {
    state.tracePath = [];
    updateLivePill();
    markDirty();
    return;
  }

  const word = getTracedWord();
  const minLen = state.levelCfg?.minWordLen || 3;
  const traceCells = state.tracePath.map(([r, c]) => state.grid[r]?.[c]);
  const lockMinLen = Math.max(minLen + 1, 4);
  const lockedShort = traceCells.some(c => Boolean(c?.locked)) && word.length < lockMinLen;
  if (!isValidWord(word, minLen) || lockedShort) {
    if (state.tracePath.length >= 2) {
      sound.invalid();
      updateLivePill(true);
    } else {
      updateLivePill();
    }
    state.tracePath = [];
    state.traceValid = false;
    markDirty();
    return;
  }

  submitValidWord(word, [...state.tracePath]);
}

window.addEventListener('pointerup', handleTraceRelease);
window.addEventListener('pointercancel', handleTraceRelease);

// --- Annulation dernier coup & Abandon ---
let abandonArmTimer = null;

function disarmAbandonButton() {
  clearTimeout(abandonArmTimer);
  abandonArmTimer = null;
  if (abandonBtn) {
    abandonBtn.classList.remove('armed');
    abandonBtn.textContent = '🏳️ Abandonner';
  }
}

function createUndoSnapshot() {
  return {
    grid: serializeGrid(state.grid),
    score: state.score,
    movesLeft: state.movesLeft,
    combo: state.combo,
    fever: state.fever,
    feverMovesLeft: state.feverMovesLeft,
    feverActive: state.feverActive,
    long4Count: state.long4Count,
    long5Count: state.long5Count,
    iceTotal: state.iceTotal,
    iceBroken: state.iceBroken,
    shufflesLeft: state.shufflesLeft,
    hintsLeft: state.hintsLeft,
    bestWord: state.bestWord,
    bestWordPts: state.bestWordPts,
    validatedWords: state.validatedWords.map(w => ({ ...w })),
    scoreGoalAnnounced: state.scoreGoalAnnounced,
    rngState: state.rngState >>> 0,
    activeHintDef: state.activeHintDef ? { ...state.activeHintDef } : null
  };
}

function restoreUndoSnapshot() {
  const snap = state.undoSnapshot;
  if (!snap || state.phase !== 'PLAYING') return;

  clearHint();
  disarmAbandonButton();
  state.grid = hydrateGrid(snap.grid, 0.88);
  state.score = snap.score;
  state.movesLeft = snap.movesLeft;
  state.combo = snap.combo;
  state.fever = snap.fever;
  state.feverMovesLeft = snap.feverMovesLeft;
  state.feverActive = snap.feverActive;
  state.long4Count = snap.long4Count;
  state.long5Count = snap.long5Count;
  state.iceTotal = snap.iceTotal;
  state.iceBroken = snap.iceBroken;
  if (Number.isFinite(snap.shufflesLeft)) state.shufflesLeft = snap.shufflesLeft;
  if (Number.isFinite(snap.hintsLeft)) state.hintsLeft = snap.hintsLeft;
  state.bestWord = snap.bestWord;
  state.bestWordPts = snap.bestWordPts;
  state.validatedWords = snap.validatedWords;
  state.scoreGoalAnnounced = snap.scoreGoalAnnounced;
  if (Number.isFinite(snap.rngState)) state.rngState = snap.rngState >>> 0;
  state.activeHintDef = (snap.activeHintDef && typeof snap.activeHintDef.text === 'string' && Number.isFinite(snap.activeHintDef.len))
    ? { ...snap.activeHintDef }
    : null;

  state.undoSnapshot = null;
  state.isTracing = false;
  state.tracePath = [];
  state.traceValid = false;
  state.clearingSet = null;
  state.forgedCell = null;

  boardFrame.classList.toggle('fever-active', state.feverActive);
  updateGridRecord();
  renderWordsBar();
  updateLivePill();
  updateHUD();
  if (state.activeHintDef) {
    showHintDefCard(state.activeHintDef);
  }
  sound.backtrack();
  renderer.spawnPopup('↩️ COUP ANNULÉ', 2.4, 2.5, '#e2e8f0', 1.05);
  markDirty();
  saveActiveSession();
}

// --- Validation d'un mot, explosions & forge de bonus ---
function submitValidWord(word, path) {
  state.undoSnapshot = createUndoSnapshot();
  clearHint();
  disarmAbandonButton();
  state.tracePath = [];
  state.traceValid = false;
  state.movesLeft = Math.max(0, state.movesLeft - 1);

  const minLen = state.levelCfg?.minWordLen || 3;
  const cells = path.map(([r, c]) => state.grid[r][c]);
  const isRecord = isRecordWord(word);
  const isChainUp = isRecord || word.length >= minLen + 2 || cells.some(c => Boolean(c.locked || (c.timer || 0) > 0));
  const isChainHold = word.length >= minLen + 1 || cells.some(c => Boolean(c.power || c.flame || c.extraMove || c.extraHint || c.extraShuffle || (c.ice || 0) > 0));

  // Chaîne tactique plafonnée à ×2.5 : monte sur 5+/🔒/⏳/👑, se maintient sur min+1/bonus, casse sur mot minimal simple
  if (isRecord) {
    state.combo = Math.min(5, state.combo + 2);
  } else if (isChainUp) {
    state.combo = Math.min(5, state.combo + 1);
  } else if (!isChainHold) {
    state.combo = 0;
  }
  if (word.length >= 4) state.long4Count++;
  if (word.length >= 5) state.long5Count++;

  // Score (avec ×1.75 supplémentaire si c'est le mot le plus long du plateau)
  const chainMult = getChainMultiplier(state.combo);
  const { points, tileMult } = scoreTrace(cells, state.feverActive, chainMult, isRecord ? 1.75 : 1);
  state.score += points;

  // Gestion Fièvre Fluo (charge uniquement sur 4+ lettres, active ×1.5 pendant 2 coups)
  if (state.feverActive) {
    state.feverMovesLeft--;
    if (state.feverMovesLeft <= 0) {
      state.feverActive = false;
      state.fever = 0;
      boardFrame.classList.remove('fever-active');
    }
  } else {
    const gain = word.length >= 6 ? 40 : word.length === 5 ? 25 : word.length >= 4 ? 12 : 0;
    if (gain > 0) {
      state.fever = Math.min(100, state.fever + gain);
      if (state.fever >= 100) {
        state.feverActive = true;
        state.feverMovesLeft = 2;
        boardFrame.classList.add('fever-active');
        sound.fever();
        renderer.spawnPopup('🔥 FIÈVRE ×1.5 !', 1.6, 2.5, '#ff2aff', 1.08);
      }
    }
  }

  // Réaction en chaîne des bonus (💣 croix +, ⚡ ligne+col, 🌈 prisme, 🔥, ⏰)
  const clearingSet = new Set(path.map(([r, c]) => `${r},${c}`));
  const queue = [...clearingSet];
  const triggeredPowers = new Set();
  const bonusScoreMult = state.levelCfg?.bonusScoreMult || 1;
  let bonusPoints = 0;
  let hasBomb = false;
  let hasLaser = false;
  let extraMovesEarned = 0;
  let extraHintsEarned = 0;
  let extraShufflesEarned = 0;
  let flamesTriggered = 0;
  const [lastR, lastC] = path[path.length - 1];
  const prismTargetLetter = state.grid[lastR]?.[lastC]?.letter || '';

  while (queue.length > 0) {
    const key = queue.pop();
    const [r, c] = key.split(',').map(Number);
    const cell = state.grid[r][c];
    if (!cell || cell.stone || triggeredPowers.has(key)) continue;

    if (cell.locked) {
      bonusPoints += Math.round(200 * bonusScoreMult);
    }
    if (cell.extraMove) {
      triggeredPowers.add(key);
      extraMovesEarned++;
      bonusPoints += Math.round(250 * bonusScoreMult);
    }
    if (cell.extraHint) {
      triggeredPowers.add(key);
      extraHintsEarned++;
      bonusPoints += Math.round(150 * bonusScoreMult);
    }
    if (cell.extraShuffle) {
      triggeredPowers.add(key);
      extraShufflesEarned++;
      bonusPoints += Math.round(150 * bonusScoreMult);
    }
    if (cell.flame) {
      triggeredPowers.add(key);
      flamesTriggered++;
      bonusPoints += Math.round(300 * bonusScoreMult);
    }
    if (!cell.power) {
      triggeredPowers.add(key);
      continue;
    }

    triggeredPowers.add(key);
    if (cell.power === 'bomb') {
      hasBomb = true;
      bonusPoints += Math.round(400 * bonusScoreMult);
      renderer.spawnShockwave(r, c, '#ff2a55');
      const crossDirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
      for (const [dr, dc] of crossDirs) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < GRID_SIZE && nc >= 0 && nc < GRID_SIZE && state.grid[nr][nc]) {
          const nk = `${nr},${nc}`;
          if (!clearingSet.has(nk)) {
            clearingSet.add(nk);
            queue.push(nk);
          }
        }
      }
    } else if (cell.power === 'lightning') {
      hasLaser = true;
      bonusPoints += Math.round(750 * bonusScoreMult);
      renderer.spawnLaser(r, c, true, true, '#00f5ff');
      for (let i = 0; i < GRID_SIZE; i++) {
        const rk = `${r},${i}`;
        const ck = `${i},${c}`;
        if (state.grid[r][i] && !clearingSet.has(rk)) { clearingSet.add(rk); queue.push(rk); }
        if (state.grid[i][c] && !clearingSet.has(ck)) { clearingSet.add(ck); queue.push(ck); }
      }
    } else if (cell.power === 'prism' || cell.power === 'supernova') {
      hasLaser = true;
      bonusPoints += Math.round(1200 * bonusScoreMult);
      renderer.spawnShockwave(r, c, '#ff2aff');
      renderer.spawnLaser(r, c, true, true, '#ff2aff');
      const targetLet = prismTargetLetter || cell.letter;
      for (let gr = 0; gr < GRID_SIZE; gr++) {
        for (let gc = 0; gc < GRID_SIZE; gc++) {
          const gCell = state.grid[gr][gc];
          const isMatch = gCell && targetLet && gCell.letter === targetLet;
          const isCrossNeighbor = Math.abs(gr - r) + Math.abs(gc - c) <= 1;
          if (gCell && (isMatch || isCrossNeighbor)) {
            const gk = `${gr},${gc}`;
            if (!clearingSet.has(gk)) {
              clearingSet.add(gk);
              queue.push(gk);
            }
          }
        }
      }
    }
  }

  if (extraMovesEarned > 0) {
    state.movesLeft += extraMovesEarned;
  }
  if (extraHintsEarned > 0) {
    state.hintsLeft += extraHintsEarned;
  }
  if (extraShufflesEarned > 0) {
    state.shufflesLeft += extraShufflesEarned;
  }
  state.flamesToMelt = flamesTriggered;

  // Briser les tuiles Pierre 🪨 adjacentes aux lettres du mot ou aux explosions
  const stoneTargets = [];
  for (const key of clearingSet) {
    const [r, c] = key.split(',').map(Number);
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < GRID_SIZE && nc >= 0 && nc < GRID_SIZE && state.grid[nr][nc]?.stone) {
          stoneTargets.push(`${nr},${nc}`);
        }
      }
    }
  }
  stoneTargets.forEach(k => clearingSet.add(k));

  state.score += bonusPoints;
  let timerBonusPreview = 0;
  const perTimerPts = state.levelCfg?.timerBonusMove ? 600 : 1000;
  for (const key of clearingSet) {
    const [tr, tc] = key.split(',').map(Number);
    const tCell = state.grid[tr]?.[tc];
    if (tCell && !tCell.stone && (tCell.timer || 0) > 0) {
      timerBonusPreview += perTimerPts;
    }
  }
  const totalWordPoints = points + bonusPoints + timerBonusPreview;
  if (totalWordPoints > state.bestWordPts) {
    state.bestWordPts = totalWordPoints;
    state.bestWord = word;
  }
  addValidatedWord(word, points + bonusPoints, tileMult);

  // Forge d'un nouveau bonus sur la dernière case si mot de 5+ lettres
  let forgedCell = null;
  if (word.length >= 5) {
    const [lr, lc] = path[path.length - 1];
    const power = word.length >= 7 ? 'prism' : word.length === 6 ? 'lightning' : 'bomb';
    forgedCell = { r: lr, c: lc, power };
  }

  // Sons & Popups (compacts, vifs et espacés sans chevauchement)
  if (isRecord) {
    sound.recordWord();
    renderer.spawnRecordCelebration(path);
  } else {
    sound.wordClear(Math.max(1, state.combo), word.length >= 5);
  }
  if (hasBomb) sound.bomb();
  if (hasLaser) sound.lightning();
  renderer.triggerShake(isRecord ? 10 : hasBomb || hasLaser ? 9 : word.length >= 5 ? 6 : 3);

  const [midR, midC] = path[Math.floor(path.length / 2)];
  renderer.spawnPopup(
    `${formatWordWithAccents(word)} +${totalWordPoints.toLocaleString('fr-FR')}`,
    midR,
    midC,
    isRecord ? '#ffea00' : (tileMult > 1 ? '#ff2aff' : '#00ff88'),
    isRecord ? 1.15 : (word.length >= 5 ? 1.1 : 1.0)
  );
  if (isRecord) {
    renderer.spawnPopup('👑 MOT RECORD ×1.75 !', Math.max(0.5, midR - 1.3), midC, '#ff2aff', 1.08);
  }
  if (chainMult > 1) {
    renderer.spawnPopup(`⚡ CHAÎNE ×${chainMult}`, Math.max(0.5, midR - 0.9), midC, '#ffea00', 0.96);
  }
  if (extraMovesEarned > 0) {
    renderer.spawnPopup(`⏰ +${extraMovesEarned} COUP`, Math.max(0.5, midR - 1.4), Math.min(5, midC + 1), '#00ff88', 0.98);
  }
  if (extraHintsEarned > 0) {
    renderer.spawnPopup(`💡 +${extraHintsEarned} INDICE`, Math.max(0.5, midR - 1.6), Math.max(0, midC - 0.8), '#ffea00', 0.98);
  }
  if (extraShufflesEarned > 0) {
    renderer.spawnPopup(`🔀 +${extraShufflesEarned} MÉLANGE`, Math.max(0.5, midR - 1.8), Math.min(5, midC + 0.8), '#2dd4bf', 0.98);
  }
  if (forgedCell) {
    const forgedLabel = forgedCell.power === 'prism'
      ? '🌈 PRISME FORGÉ'
      : forgedCell.power === 'lightning'
        ? '⚡ ÉCLAIR FORGÉ'
        : '💣 BOMBE FORGÉE';
    renderer.spawnPopup(forgedLabel, forgedCell.r, forgedCell.c, '#00f5ff', 0.95);
  }

  state.phase = 'CLEARING';
  state.clearingSet = clearingSet;
  state.forgedCell = forgedCell;
  state.clearingStart = performance.now();
  state.clearingProgress = 0;

  updateLivePill();
  updateHUD();
  markDirty();
}

function finishClearing() {
  if (!state.clearingSet) {
    state.phase = 'PLAYING';
    return;
  }

  let brokeIce = false;
  let brokeStone = false;
  let defusedTimer = 0;
  const forgedKey = state.forgedCell ? `${state.forgedCell.r},${state.forgedCell.c}` : null;

  for (const key of state.clearingSet) {
    const [r, c] = key.split(',').map(Number);
    const cell = state.grid[r][c];
    if (!cell) continue;

    if (cell.stone) {
      brokeStone = true;
      renderer.spawnStoneParticles(r, c, 14);
      state.grid[r][c] = null;
      continue;
    }

    if ((cell.timer || 0) > 0) {
      defusedTimer++;
      const timerBonus = state.levelCfg?.timerBonusMove ? 600 : 1000;
      state.score += timerBonus;
      if (state.levelCfg?.timerBonusMove) {
        state.movesLeft++;
        renderer.spawnPopup('⏱️ DÉSAMORCÉ +1 COUP', r, c, '#00ff88', 0.96);
      } else {
        renderer.spawnPopup('⏱️ DÉSAMORCÉ +1 000', r, c, '#00ff88', 0.96);
      }
    }

    if ((cell.ice || 0) >= 2) {
      // Double glace : se fissure au 1er coup sans détruire la lettre !
      brokeIce = true;
      cell.ice = 1;
      cell.timer = 0;
      cell.scale = 0.65;
      if (key === forgedKey) cell.power = state.forgedCell.power;
      renderer.spawnIceParticles(r, c, 12);
      continue;
    }

    if (cell.ice === 1) {
      brokeIce = true;
      state.iceBroken++;
      renderer.spawnIceParticles(r, c, 14);
    } else {
      renderer.spawnParticles(r, c, cell.letter, 14);
    }

    if (key === forgedKey) {
      // Conserver cette case et la transformer en tuile bonus !
      state.grid[r][c] = createCell(r, pickFrenchLetter(state.grid, nextRandom), {
        power: state.forgedCell.power,
        ice: 0,
        scale: 0.35
      });
    } else {
      state.grid[r][c] = null;
    }
  }

  if (brokeIce) sound.iceBreak();
  if (brokeStone) sound.stoneBreak();
  if (defusedTimer > 0 && state.validatedWords[0]) {
    const perTimerPts = state.levelCfg?.timerBonusMove ? 600 : 1000;
    state.validatedWords[0].pts += defusedTimer * perTimerPts;
  }

  // Tuiles Brasier 🔥 : font fondre jusqu'à 2 glaces par brasier déclenché
  if ((state.flamesToMelt || 0) > 0) {
    const frozenCoords = [];
    for (let gr = 0; gr < GRID_SIZE; gr++) {
      for (let gc = 0; gc < GRID_SIZE; gc++) {
        const gCell = state.grid[gr][gc];
        if (gCell && (gCell.ice || 0) > 0) frozenCoords.push([gr, gc]);
      }
    }
    for (let i = frozenCoords.length - 1; i > 0; i--) {
      const j = Math.floor(nextRandom() * (i + 1));
      [frozenCoords[i], frozenCoords[j]] = [frozenCoords[j], frozenCoords[i]];
    }
    const maxMelt = Math.min(frozenCoords.length, state.flamesToMelt * 2);
    for (let m = 0; m < maxMelt; m++) {
      const [fr, fc] = frozenCoords[m];
      const fCell = state.grid[fr][fc];
      if (!fCell || fCell.ice <= 0) continue;
      fCell.ice--;
      fCell.scale = 0.72;
      if (fCell.ice === 0) state.iceBroken++;
      renderer.spawnIceParticles(fr, fc, 10);
    }
    if (maxMelt > 0) {
      sound.iceBreak();
      renderer.spawnPopup(`🔥 ${maxMelt} GLACE${maxMelt > 1 ? 'S' : ''} FONDUE${maxMelt > 1 ? 'S' : ''}`, 1.8, 2.5, '#ff8a00', 0.98);
    }
    state.flamesToMelt = 0;
  }

  state.clearingSet = null;
  state.forgedCell = null;

  // Gravité par colonne + remplissage fluide par le haut (avec cadeaux contextuels légers)
  const theme = state.levelCfg?.theme;
  const iceLeft = countRemainingIce();
  let hasExtraHint = false;
  let hasExtraShuffle = false;
  for (let gr = 0; gr < GRID_SIZE; gr++) {
    for (let gc = 0; gc < GRID_SIZE; gc++) {
      const gCell = state.grid[gr][gc];
      if (!gCell) continue;
      if (gCell.extraHint) hasExtraHint = true;
      if (gCell.extraShuffle) hasExtraShuffle = true;
    }
  }
  for (let c = 0; c < GRID_SIZE; c++) {
    let writeR = GRID_SIZE - 1;
    for (let r = GRID_SIZE - 1; r >= 0; r--) {
      if (state.grid[r][c]) {
        if (r !== writeR) {
          state.grid[writeR][c] = state.grid[r][c];
          state.grid[r][c] = null;
        }
        writeR--;
      }
    }
    let spawnIdx = 0;
    for (let r = writeR; r >= 0; r--) {
      spawnIdx++;
      const spawnOpts = { startY: -0.9 - spawnIdx * 0.95 };
      if (theme === 'ice' && iceLeft > 0 && nextRandom() < 0.025) {
        spawnOpts.flame = true;
      } else if (theme === 'rush' && nextRandom() < 0.015) {
        spawnOpts.extraMove = true;
      } else if (!hasExtraHint && nextRandom() < 0.028) {
        spawnOpts.extraHint = true;
        hasExtraHint = true;
      } else if (!hasExtraShuffle && nextRandom() < 0.028) {
        spawnOpts.extraShuffle = true;
        hasExtraShuffle = true;
      }
      state.grid[r][c] = createCell(r, pickFrenchLetter(state.grid, nextRandom), spawnOpts);
    }
  }

  // Décompte des tuiles Compte à rebours ⏳ restantes
  const explodedTimers = [];
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      const cell = state.grid[r][c];
      if (cell && (cell.timer || 0) > 0) {
        cell.timer--;
        if (cell.timer <= 0) {
          cell.timer = 0;
          explodedTimers.push([r, c]);
        }
      }
    }
  }

  if (explodedTimers.length > 0) {
    sound.bomb();
    renderer.triggerShake(13);
    if (state.combo > 0) state.combo = 0;
    for (const [tr, tc] of explodedTimers) {
      state.movesLeft = Math.max(0, state.movesLeft - 2);
      renderer.spawnShockwave(tr, tc, '#ff2a55');
      renderer.spawnPopup('💥 -2 COUPS', tr, tc, '#ff2a55', 1.02);

      // Geler jusqu'à 2 voisines non-pierre
      const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1]];
      let frozenAdded = 0;
      for (const [dr, dc] of dirs) {
        if (frozenAdded >= 2) break;
        const nr = tr + dr;
        const nc = tc + dc;
        if (nr >= 0 && nr < GRID_SIZE && nc >= 0 && nc < GRID_SIZE) {
          const nb = state.grid[nr][nc];
          if (nb && !nb.stone && (nb.ice || 0) === 0) {
            nb.ice = 1;
            nb.scale = 0.65;
            frozenAdded++;
          }
        }
      }
    }
  }

  state.phase = 'PLAYING';
  ensurePlayableGrid();
  updateHUD();
  markDirty();

  // Vérification victoire / objectif 1★ atteint / défaite
  if (isLevelWon()) {
    triggerLevelWin();
  } else {
    if (state.levelCfg.goalType === 'score' && state.score >= state.levelCfg.targetScore && !state.scoreGoalAnnounced) {
      state.scoreGoalAnnounced = true;
      renderer.spawnPopup('★ 1★ ATTEINT ! CONTINUE POUR ★★/★★★', 2.0, 2.5, '#00ff88', 1.12);
    }
    if (state.movesLeft <= 0) {
      triggerLevelFail();
    } else {
      saveActiveSession();
    }
  }
}

function triggerLevelWin() {
  state.phase = 'WIN';
  state.undoSnapshot = null;
  clearHint();
  clearActiveSession();
  disarmAbandonButton();
  sound.levelWin();

  const cfg = state.levelCfg;
  const savedMoves = state.movesLeft;
  const moveBonus = savedMoves * 300;
  state.score += moveBonus;
  updateHUD();

  const stars = computeLevelStars(state.score, savedMoves, cfg);

  // Sauvegarde progression (préserve strictement les clés existantes dans localStorage)
  if (cfg.level >= progress.highestUnlocked) {
    progress.highestUnlocked = cfg.level + 1;
  }
  progress.stars[cfg.level] = Math.max(progress.stars[cfg.level] || 0, stars);
  progress.bestScores[cfg.level] = Math.max(progress.bestScores[cfg.level] || 0, state.score);
  saveProgress();

  winTitle.textContent = `NIVEAU ${cfg.level} RÉUSSI !`;
  winStarsEl.innerHTML = [1, 2, 3]
    .map(i => `<span class="win-star ${i <= stars ? 'lit' : ''}">★</span>`)
    .join('');
  winScore.textContent = state.score.toLocaleString('fr-FR');
  winBonus.textContent = `+${moveBonus.toLocaleString('fr-FR')} (${savedMoves} coups)`;
  winBestWord.textContent = state.bestWord ? `${formatWordWithAccents(state.bestWord)} (+${state.bestWordPts.toLocaleString('fr-FR')})` : '—';
  const wc = state.validatedWords.length;
  winWordCount.textContent = `${wc} mot${wc > 1 ? 's' : ''}`;
  if (winTotalScore) {
    winTotalScore.textContent = getTotalBestScore().toLocaleString('fr-FR');
  }

  const nextCfg = getLevelConfig(cfg.level + 1);
  winNextTitle.textContent = `Suivant : Niveau ${nextCfg.level} — ${nextCfg.title}`;
  winNextMeta.textContent = getLevelChips(nextCfg).join('  •  ');
  winOverlay.classList.add('active');

  syncWinLeaderboardUI();
}

function triggerLevelFail() {
  state.phase = 'FAIL';
  state.undoSnapshot = null;
  clearHint();
  clearActiveSession();
  disarmAbandonButton();
  sound.gameOver();

  const cfg = state.levelCfg;
  failScore.textContent = `${state.score.toLocaleString('fr-FR')} / ${cfg.targetScore.toLocaleString('fr-FR')}`;
  failBestWord.textContent = state.bestWord ? `${formatWordWithAccents(state.bestWord)} (+${state.bestWordPts.toLocaleString('fr-FR')})` : '—';

  const missing = [];
  if (state.score < cfg.targetScore) {
    missing.push(`Il manquait ${(cfg.targetScore - state.score).toLocaleString('fr-FR')} pts`);
  }
  if (cfg.goalType === 'ice') {
    const iceLeft = countRemainingIce();
    if (iceLeft > 0) missing.push(`Glaces restantes : ${iceLeft} ❄️`);
  } else if (cfg.goalType === 'long4' && state.long4Count < cfg.goalCount) {
    missing.push(`Mots 4+ let. : ${state.long4Count}/${cfg.goalCount}`);
  } else if (cfg.goalType === 'long5' && state.long5Count < cfg.goalCount) {
    missing.push(`Mots 5+ let. : ${state.long5Count}/${cfg.goalCount}`);
  }
  failGoalInfo.textContent = missing.length ? missing.join(' • ') : 'Plus de coups disponibles !';
  failOverlay.classList.add('active');
}

// --- Outils Mélanger & Indice ---
shuffleBtn.addEventListener('click', () => {
  if (state.phase !== 'PLAYING' || state.shufflesLeft <= 0) return;
  state.shufflesLeft--;
  state.undoSnapshot = null;
  clearHint();
  disarmAbandonButton();
  shuffleGridLetters(false);
  ensurePlayableGrid(true);
  updateHUD();
  markDirty();
  saveActiveSession();
});

hintBtn.addEventListener('click', async () => {
  if (state.phase !== 'PLAYING' || state.hintLoading) return;

  // Si un indice a déjà été révélé pour ce plateau, réafficher gratuitement sa carte
  if (state.activeHintDef) {
    showHintDefCard(state.activeHintDef);
    sound.selectLetter(2);
    return;
  }

  if (state.hintsLeft <= 0) return;

  const minLen = state.levelCfg.minWordLen || 3;
  const candidates = findBestScoringWords(state.grid, {
    minLen,
    feverActive: state.feverActive,
    combo: state.combo,
    bonusScoreMult: state.levelCfg?.bonusScoreMult || 1,
    timerBonusMove: Boolean(state.levelCfg?.timerBonusMove),
    gridMaxLen: state.gridMaxLen,
    maxResults: 8
  });

  // Impasse totale absolue (aucun mot valide nulle part) : déblocage gratuit d'urgence
  if (candidates.length === 0) {
    shuffleGridLetters(false);
    ensurePlayableGrid(true);
    renderer.spawnPopup('🔀 PLATEAU BLOQUÉ', 2.0, 2.5, '#00f5ff', 1.1);
    saveActiveSession();
    return;
  }

  state.hintLoading = true;
  updateHUD();

  try {
    let foundDef = null;
    let chosenCand = null;
    let isOffline = false;

    for (const cand of candidates) {
      const res = await fetchHintDefinition(cand.word);
      if (state.phase !== 'PLAYING') return;
      if (res.offline) {
        isOffline = true;
        break;
      }
      if (res.ok) {
        foundDef = res;
        chosenCand = cand;
        break;
      }
    }

    if (foundDef && chosenCand) {
      state.hintsLeft = Math.max(0, state.hintsLeft - 1);
      clearHint();
      if (Number.isFinite(chosenCand.gridMaxLen) && chosenCand.gridMaxLen > state.gridMaxLen) {
        state.gridMaxLen = chosenCand.gridMaxLen;
      }
      state.activeHintDef = {
        len: chosenCand.word.length,
        points: chosenCand.points,
        bonusPts: chosenCand.bonusPts || 0,
        pos: foundDef.pos,
        text: foundDef.text,
        isRecord: chosenCand.isRecord
      };
      showHintDefCard(state.activeHintDef);
      sound.selectLetter(3);
      updateLivePill();
      markDirty();
      saveActiveSession();
    } else {
      clearTimeout(state.hintNoticeTimer);
      state.hintNotice = isOffline
        ? 'Connexion requise pour la définition (indice conservé)'
        : 'Définition indisponible pour cette grille (indice conservé)';
      sound.warn();
      updateLivePill();
      state.hintNoticeTimer = setTimeout(() => {
        state.hintNotice = '';
        if (state.tracePath.length === 0 && !state.activeHintDef) updateLivePill();
      }, 4500);
    }
  } finally {
    state.hintLoading = false;
    updateHUD();
  }
});

// --- Classement Top 10 Mondial (Supabase) ---
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function setPublishStatus(el, msg, isErr = false) {
  if (!el) return;
  el.textContent = msg;
  el.classList.toggle('err', isErr);
}

async function publishCurrentTotal(nameValue, statusEl, btnEl, refreshModal = false) {
  const cleanName = String(nameValue || '').trim();
  if (!cleanName) {
    setPublishStatus(statusEl, 'Entre d’abord ton prénom ou pseudo.', true);
    return false;
  }
  const totalScore = getTotalBestScore();
  if (totalScore <= 0) {
    setPublishStatus(statusEl, 'Termine au moins un niveau avant de publier.', true);
    return false;
  }

  if (btnEl) btnEl.disabled = true;
  setPublishStatus(statusEl, 'Envoi en cours…');
  try {
    await submitPlayerScore({
      name: cleanName,
      score: totalScore,
      stars: getTotalStars(),
      level: progress.highestUnlocked || 1
    });
    if (winPlayerInput && winPlayerInput.value !== cleanName) winPlayerInput.value = cleanName;
    if (lbPlayerInput && lbPlayerInput.value !== cleanName) lbPlayerInput.value = cleanName;
    setPublishStatus(statusEl, `✅ Score (${totalScore.toLocaleString('fr-FR')} pts) enregistré !`);
    if (refreshModal) {
      await loadLeaderboardRows();
    }
    return true;
  } catch {
    setPublishStatus(statusEl, 'Impossible de joindre le classement (réseau).', true);
    return false;
  } finally {
    if (btnEl) btnEl.disabled = false;
  }
}

function syncWinLeaderboardUI() {
  const profile = getPlayerProfile();
  if (winPlayerInput) winPlayerInput.value = profile.name || '';
  if (profile.name && getTotalBestScore() > 0) {
    publishCurrentTotal(profile.name, winPublishStatus, winPublishBtn, false);
  } else {
    setPublishStatus(winPublishStatus, 'Entre ton prénom pour apparaître dans le Top 10 !');
  }
}

async function loadLeaderboardRows() {
  if (!leaderboardList) return;
  leaderboardList.innerHTML = '<div class="lb-empty">Chargement du classement…</div>';
  try {
    const rows = await fetchTop10();
    if (!rows || rows.length === 0) {
      leaderboardList.innerHTML = '<div class="lb-empty">Aucun score enregistré pour l’instant. Sois le 1er ! 🏆</div>';
      return;
    }
    const myName = (getPlayerProfile().name || '').trim().toLowerCase();
    const medals = ['🥇', '🥈', '🥉'];
    leaderboardList.innerHTML = rows.map((row, idx) => {
      const rankClass = idx < 3 ? `top${idx + 1}` : '';
      const isMe = myName && String(row.player_name || '').trim().toLowerCase() === myName;
      const rankText = medals[idx] || String(idx + 1);
      return (
        `<div class="lb-row ${rankClass} ${isMe ? 'me' : ''}">` +
        `<span class="lb-rank">${rankText}</span>` +
        `<div class="lb-info">` +
        `<span class="lb-name">${escapeHtml(row.player_name)}</span>` +
        `<span class="lb-sub">Niv. ${row.level} • ⭐ ${row.stars}</span>` +
        `</div>` +
        `<span class="lb-score">${Number(row.score || 0).toLocaleString('fr-FR')} pts</span>` +
        `</div>`
      );
    }).join('');
  } catch {
    leaderboardList.innerHTML = '<div class="lb-empty">Classement indisponible sans connexion internet.</div>';
  }
}

function openLeaderboardModal() {
  if (!leaderboardModal) return;
  const profile = getPlayerProfile();
  if (lbMySummary) {
    lbMySummary.textContent = `Ton score : ${getTotalBestScore().toLocaleString('fr-FR')} pts • ⭐ ${getTotalStars()}`;
  }
  if (lbPlayerInput) lbPlayerInput.value = profile.name || '';
  setPublishStatus(lbPublishStatus, '');
  leaderboardModal.classList.add('open');
  loadLeaderboardRows();
}

function closeLeaderboardModal() {
  leaderboardModal?.classList.remove('open');
}

// --- Sélecteur de Niveaux ---
const resetLevelsBtn = document.getElementById('resetLevelsBtn');
let resetArmTimer = null;

function disarmResetButton() {
  clearTimeout(resetArmTimer);
  resetArmTimer = null;
  if (resetLevelsBtn) {
    resetLevelsBtn.classList.remove('armed');
    resetLevelsBtn.textContent = '🗑️ Réinitialiser les niveaux';
  }
}

function closeLevelsModal() {
  disarmResetButton();
  levelsModal.classList.remove('open');
}

function openLevelsModal() {
  disarmResetButton();
  levelsGrid.innerHTML = '';
  const totalStars = Object.values(progress.stars || {}).reduce((acc, s) => acc + (s || 0), 0);
  const totalScore = getTotalBestScore();
  if (levelsSummary) {
    levelsSummary.textContent = `🏆 ${totalScore.toLocaleString('fr-FR')} pts • ⭐ ${totalStars} étoiles • Niv. ${progress.highestUnlocked}`;
  }
  const maxShow = Math.max(16, progress.highestUnlocked + 4);
  for (let i = 1; i <= maxShow; i++) {
    const unlocked = i <= progress.highestUnlocked;
    const st = progress.stars[i] || 0;
    const bestScore = progress.bestScores?.[i] || 0;
    const cfg = getLevelConfig(i);
    const btn = document.createElement('button');
    btn.className = `lvl-tile ${unlocked ? 'unlocked' : 'locked'} ${i === state.levelNum ? 'current' : ''}`;
    btn.disabled = !unlocked;
    const starsHtml = unlocked
      ? [1, 2, 3].map(s => `<span class="${s <= st ? 'lit' : ''}">★</span>`).join('')
      : '🔒';
    const metaText = unlocked
      ? (bestScore ? `${bestScore.toLocaleString('fr-FR')} pts` : `🎯 ${cfg.targetScore.toLocaleString('fr-FR')}`)
      : 'Verrouillé';
    btn.innerHTML =
      `<span class="lvl-num">${i}</span>` +
      `<span class="lvl-name">${cfg.title}</span>` +
      `<span class="lvl-stars">${starsHtml}</span>` +
      `<span class="lvl-meta">${metaText}</span>`;
    if (unlocked) {
      btn.addEventListener('click', () => {
        closeLevelsModal();
        startLevel(i);
      });
    }
    levelsGrid.appendChild(btn);
  }
  levelsModal.classList.add('open');
}

resetLevelsBtn?.addEventListener('click', () => {
  if (!resetLevelsBtn.classList.contains('armed')) {
    resetLevelsBtn.classList.add('armed');
    resetLevelsBtn.textContent = '⚠️ Cliquer encore pour tout effacer';
    sound.warn();
    resetArmTimer = setTimeout(disarmResetButton, 3500);
    return;
  }

  disarmResetButton();
  progress.highestUnlocked = 1;
  progress.stars = {};
  progress.bestScores = {};
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch { }
  clearActiveSession();
  saveProgress();

  closeLevelsModal();
  state.levelNum = 1;
  updateIntroOverlay();
  startLevel(1);
  sound.shuffle();
  renderer.spawnPopup('🔄 PROGRESSION RÉINITIALISÉE', 2.5, 2.5, '#00f5ff', 1.05);
});

document.getElementById('leaderboardBtn')?.addEventListener('click', openLeaderboardModal);
document.getElementById('introLeaderboardBtn')?.addEventListener('click', openLeaderboardModal);
document.getElementById('closeLeaderboardBtn')?.addEventListener('click', closeLeaderboardModal);
document.getElementById('refreshLeaderboardBtn')?.addEventListener('click', loadLeaderboardRows);
leaderboardModal?.addEventListener('click', (e) => {
  if (e.target === leaderboardModal) closeLeaderboardModal();
});
winPublishBtn?.addEventListener('click', () => {
  publishCurrentTotal(winPlayerInput?.value, winPublishStatus, winPublishBtn, false);
});
winPlayerInput?.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    publishCurrentTotal(winPlayerInput?.value, winPublishStatus, winPublishBtn, false);
  }
});
lbPublishBtn?.addEventListener('click', () => {
  publishCurrentTotal(lbPlayerInput?.value, lbPublishStatus, lbPublishBtn, true);
});
lbPlayerInput?.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    publishCurrentTotal(lbPlayerInput?.value, lbPublishStatus, lbPublishBtn, true);
  }
});

document.getElementById('levelsBtn').addEventListener('click', openLevelsModal);
document.getElementById('introLevelsBtn').addEventListener('click', openLevelsModal);
document.getElementById('closeLevelsBtn').addEventListener('click', closeLevelsModal);
levelsModal.addEventListener('click', (e) => {
  if (e.target === levelsModal) closeLevelsModal();
});

// --- Boutons Overlays, Son & Aide ---
document.getElementById('playBtn').addEventListener('click', () => startLevel(state.levelNum));
undoBtn?.addEventListener('click', restoreUndoSnapshot);
abandonBtn?.addEventListener('click', () => {
  if (state.phase !== 'PLAYING') return;
  if (!abandonBtn.classList.contains('armed')) {
    abandonBtn.classList.add('armed');
    abandonBtn.textContent = '⚠️ Confirmer abandon ?';
    sound.warn();
    abandonArmTimer = setTimeout(disarmAbandonButton, 3500);
    return;
  }

  disarmAbandonButton();
  clearHint();
  clearActiveSession();
  state.phase = 'MENU';
  state.undoSnapshot = null;
  state.score = 0;
  state.movesLeft = state.levelCfg.moves;
  state.combo = 0;
  state.fever = 0;
  state.feverMovesLeft = 0;
  state.feverActive = false;
  state.validatedWords = [];
  state.isTracing = false;
  state.tracePath = [];
  state.clearingSet = null;
  state.forgedCell = null;
  state.grid = buildLevelGrid(state.levelCfg);
  boardFrame.classList.remove('fever-active');
  hideAllOverlays();
  renderWordsBar();
  updateLivePill();
  updateIntroOverlay();
  updateHUD();
  startOverlay.classList.add('active');
  sound.shuffle();
  markDirty();
});
finishLevelBtn?.addEventListener('click', () => {
  if (state.phase === 'PLAYING' && state.levelCfg.goalType === 'score' && state.score >= state.levelCfg.targetScore) {
    triggerLevelWin();
  }
});
document.getElementById('nextLevelBtn').addEventListener('click', () => startLevel(state.levelNum + 1));
document.getElementById('retryWinBtn').addEventListener('click', () => startLevel(state.levelNum));
document.getElementById('winLevelsBtn')?.addEventListener('click', openLevelsModal);
document.getElementById('retryFailBtn').addEventListener('click', () => startLevel(state.levelNum));
document.getElementById('failLevelsBtn').addEventListener('click', openLevelsModal);

const soundBtn = document.getElementById('soundBtn');
soundBtn.addEventListener('click', () => {
  const muted = sound.toggleMute();
  soundBtn.textContent = muted ? '🔇' : '🔊';
});

document.getElementById('helpBtn').addEventListener('click', () => helpModal.classList.add('open'));
document.getElementById('introHelpBtn').addEventListener('click', () => helpModal.classList.add('open'));
document.getElementById('closeHelpBtn').addEventListener('click', () => helpModal.classList.remove('open'));
helpModal.addEventListener('click', (e) => {
  if (e.target === helpModal) helpModal.classList.remove('open');
});

// --- Boucle de rendu optimisée à la demande (fluide sur vieilles tablettes) ---
function loop(now) {
  const dt = Math.min(45, Math.max(8, now - (state.lastTime || now)));
  state.lastTime = now;
  const dtScale = dt / 16.67;

  try {
    if (state.phase === 'CLEARING') {
      state.clearingProgress = Math.min(1, (now - state.clearingStart) / CLEAR_DURATION);
      state.dirty = true;
      if (state.clearingProgress >= 1) {
        finishClearing();
      }
    }

    const activeAnim = renderer.hasActiveAnimations(state.grid);
    const hasHint = Boolean(state.hintPath);
    const hasPulse = !activeAnim && !state.isTracing && renderer.hasIdlePulseTiles(state.grid);

    // Au repos : ~25 FPS uniquement pendant la fenêtre discrète (450 ms toutes les 10 s), 0 FPS le reste du temps
    const inPulse = hasPulse && renderer.isInPowerPulseWindow(now);
    const pulseEndFlush = state.wasInPulseWindow && !inPulse;
    state.wasInPulseWindow = inPulse;
    const pulseReady = (inPulse && (now - state.lastPulseDraw >= 40)) || pulseEndFlush;
    const hintReady = hasHint && (now - state.lastHintDraw >= 33);

    if (state.dirty || activeAnim || hintReady || state.isTracing || pulseReady) {
      if (activeAnim) renderer.updateEffects(dtScale);
      if (activeAnim) renderer.updateGridPhysics(state.grid, dtScale);
      renderer.render(state, now);
      state.dirty = false;
      if (pulseReady) state.lastPulseDraw = now;
      if (hintReady) state.lastHintDraw = now;
    }
  } catch (err) {
    console.error('Erreur Motris:', err);
    if (state.phase === 'CLEARING') {
      state.clearingSet = null;
      state.phase = 'PLAYING';
      state.dirty = true;
    }
  }
  requestAnimationFrame(loop);
}

const handleResize = () => {
  renderer.resize();
  if (hintDefCard?.classList.contains('visible')) positionHintDefCard();
  markDirty();
};
if (typeof ResizeObserver !== 'undefined') {
  new ResizeObserver(handleResize).observe(boardFrame);
}
window.addEventListener('resize', handleResize);
window.addEventListener('pagehide', saveActiveSession);

// Reprise de la partie en cours si existante, sinon écran d'accueil
if (!restoreActiveSession()) {
  state.grid = buildLevelGrid(state.levelCfg);
  updateGridRecord();
  updateIntroOverlay();
  updateHUD();
}
requestAnimationFrame(loop);
