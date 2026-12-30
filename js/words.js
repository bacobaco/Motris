import { DICT_RAW } from '../data/dictionnaire.js?v=13';
import { COMMON_RAW } from '../data/mots_courants.js?v=42';
import { ACCENTS_RAW } from '../data/accents.js?v=60';

export const VOWELS = new Set(['A', 'E', 'I', 'O', 'U', 'Y']);
export const RARE_LETTERS = new Set(['K', 'W', 'X', 'Y', 'Z', 'Q', 'J', 'H']);

export const LETTER_POINTS = {
  A: 1, E: 1, I: 1, N: 1, O: 1, R: 1, S: 1, T: 1, U: 1, L: 1,
  D: 2, G: 2, M: 2,
  B: 3, C: 3, P: 3,
  F: 4, H: 4, V: 4,
  J: 8, Q: 8,
  K: 10, W: 10, X: 10, Y: 10, Z: 10
};

// Distributions pondérées pour garantir des grilles 6×6 riches en mots français
const VOWEL_POOL = 'EEEEEEEEEEEEAAAAAAAIIIIIIOOOOOOUUUUUY';
const CONSONANT_POOL = 'SSSSSSRRRRRRNNNNNNTTTTTTLLLLLDDDDCCCPPPPMMMMFFVVBBGGHHJQXZ';

export const WORD_SET = new Set(DICT_RAW.split(' '));
export const COMMON_WORD_SET = new Set(COMMON_RAW.split(' '));
let PREFIX_SET = null;
let ACCENT_MAP = null;

function ensureAccentMap() {
  if (ACCENT_MAP) return ACCENT_MAP;
  ACCENT_MAP = new Map();
  for (const accented of ACCENTS_RAW.split(' ')) {
    if (!accented) continue;
    const key = accented.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
    ACCENT_MAP.set(key, accented);
  }
  return ACCENT_MAP;
}

export function formatWordWithAccents(word) {
  if (!word) return '';
  const upper = word.toUpperCase();
  return ensureAccentMap().get(upper) || upper;
}

function ensurePrefixSet() {
  if (PREFIX_SET) return PREFIX_SET;
  PREFIX_SET = new Set();
  for (const w of WORD_SET) {
    if (w.length < 3 || w.length > 8) continue;
    const maxP = Math.min(w.length, 7);
    for (let len = 2; len <= maxP; len++) {
      PREFIX_SET.add(w.slice(0, len));
    }
  }
  return PREFIX_SET;
}

export function getLetterCategory(ch) {
  if (RARE_LETTERS.has(ch)) return 'rare';
  if (VOWELS.has(ch)) return 'vowel';
  return 'consonant';
}

export function isValidWord(word, minLen = 3) {
  return word.length >= minLen && word.length <= 8 && WORD_SET.has(word);
}

// Pioche une lettre française en maintenant ~42 % de voyelles sur le plateau
export function pickFrenchLetter(grid = null, rng = Math.random) {
  let vowelRatio = 0.42;
  if (grid) {
    let total = 0;
    let vowels = 0;
    for (let r = 0; r < grid.length; r++) {
      for (let c = 0; c < grid[r].length; c++) {
        const cell = grid[r][c];
        if (cell && !cell.stone && cell.letter) {
          total++;
          if (VOWELS.has(cell.letter)) vowels++;
        }
      }
    }
    if (total > 0) vowelRatio = vowels / total;
  }

  let pickVowelChance = 0.42;
  if (vowelRatio < 0.36) pickVowelChance = 0.72;
  else if (vowelRatio < 0.40) pickVowelChance = 0.56;
  else if (vowelRatio > 0.48) pickVowelChance = 0.24;

  const pool = rng() < pickVowelChance ? VOWEL_POOL : CONSONANT_POOL;
  return pool[Math.floor(rng() * pool.length)];
}

// Calcul du score d'un tracé : base équilibrée, multiplicateurs plafonnés et progression maîtrisée
export const CHAIN_MULTS = [1, 1.2, 1.4, 1.7, 2.0, 2.5];

export function getChainMultiplier(chainStep = 0) {
  const idx = Math.max(0, Math.min(CHAIN_MULTS.length - 1, Math.floor(chainStep)));
  return CHAIN_MULTS[idx];
}

export function scoreTrace(cells, feverActive = false, chainMult = 1, extraMult = 1) {
  const len = cells.length;
  const baseByLen = {
    3: 180,
    4: 480,
    5: 1050,
    6: 2100,
    7: 3800,
    8: 6200
  };
  let base = baseByLen[Math.min(len, 8)] || (6200 + (len - 8) * 2200);
  let letterBonus = 0;
  let tileMult = 1;
  let hasRare = false;

  for (const cell of cells) {
    letterBonus += (LETTER_POINTS[cell.letter] || 1) * 40;
    if (RARE_LETTERS.has(cell.letter)) hasRare = true;
    if (cell.mult > 1) tileMult = Math.min(6, tileMult * cell.mult);
  }

  let total = base + letterBonus;
  if (hasRare) total = Math.round(total * 1.35);
  total *= tileMult;
  if (feverActive) total = Math.round(total * 1.5);
  const effectiveChain = Math.max(1, Math.min(2.5, Number(chainMult) || 1));
  if (effectiveChain > 1) total = Math.round(total * effectiveChain);
  const bonusMult = Math.max(1, Number(extraMult) || 1);
  if (bonusMult > 1) total = Math.round(total * bonusMult);

  return { points: total, tileMult, chainMult: effectiveChain, extraMult: bonusMult };
}

// Détecte la longueur maximale d'un mot valide jouable sur la grille 6×6 (< 1 ms en moyenne)
export function findLongestWordInfo(grid, minLen = 3) {
  const MAX_DICT_LEN = 8;
  const lockMinLen = Math.max(minLen + 1, 4);
  const prefixes = ensurePrefixSet();
  const size = grid.length;
  const visited = Array.from({ length: size }, () => Array(size).fill(false));
  const dirs = [
    [-1, -1], [-1, 0], [-1, 1],
    [0, -1], [0, 1],
    [1, -1], [1, 0], [1, 1]
  ];

  let bestWord = '';
  let nodes = 0;
  const MAX_NODES = 30000;

  function dfs(r, c, word, hasLocked) {
    if (bestWord.length >= MAX_DICT_LEN || nodes >= MAX_NODES) return;
    nodes++;

    const reqLen = hasLocked ? Math.max(minLen, lockMinLen) : minLen;
    if (word.length >= reqLen && word.length > bestWord.length && WORD_SET.has(word)) {
      bestWord = word;
    }
    if (word.length >= MAX_DICT_LEN) return;

    for (const [dr, dc] of dirs) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue;
      const nextCell = grid[nr][nc];
      if (visited[nr][nc] || !nextCell || nextCell.stone || !nextCell.letter) continue;

      const nextWord = word + nextCell.letter;
      if (nextWord.length <= 7 && !prefixes.has(nextWord)) continue;

      visited[nr][nc] = true;
      dfs(nr, nc, nextWord, hasLocked || Boolean(nextCell.locked));
      visited[nr][nc] = false;
      if (bestWord.length >= MAX_DICT_LEN || nodes >= MAX_NODES) return;
    }
  }

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const cell = grid[r][c];
      if (!cell || cell.stone || !cell.letter) continue;
      visited[r][c] = true;
      dfs(r, c, cell.letter, Boolean(cell.locked));
      visited[r][c] = false;
      if (bestWord.length >= MAX_DICT_LEN || nodes >= MAX_NODES) break;
    }
    if (bestWord.length >= MAX_DICT_LEN || nodes >= MAX_NODES) break;
  }

  return { maxLen: bestWord.length, sampleWord: bestWord };
}

export function estimateCascadeBonus(grid, path, opts = {}) {
  if (!path || path.length === 0) return { bonusPoints: 0, timerPoints: 0 };
  const size = grid.length;
  const bonusScoreMult = opts.bonusScoreMult || 1;
  const timerPts = opts.timerBonusMove ? 600 : 1000;
  const clearingSet = new Set(path.map(([r, c]) => `${r},${c}`));
  const queue = [...clearingSet];
  const triggered = new Set();
  const [lastR, lastC] = path[path.length - 1];
  const prismTargetLetter = grid[lastR]?.[lastC]?.letter || '';
  let bonusPoints = 0;
  let timerPoints = 0;

  while (queue.length > 0) {
    const key = queue.pop();
    if (triggered.has(key)) continue;
    triggered.add(key);

    const [r, c] = key.split(',').map(Number);
    const cell = grid[r]?.[c];
    if (!cell || cell.stone) continue;

    if ((cell.timer || 0) > 0) timerPoints += timerPts;
    if (cell.locked) bonusPoints += Math.round(200 * bonusScoreMult);
    if (cell.extraMove) bonusPoints += Math.round(250 * bonusScoreMult);
    if (cell.extraHint) bonusPoints += Math.round(150 * bonusScoreMult);
    if (cell.extraShuffle) bonusPoints += Math.round(150 * bonusScoreMult);
    if (cell.flame) bonusPoints += Math.round(300 * bonusScoreMult);

    if (cell.power === 'bomb') {
      bonusPoints += Math.round(400 * bonusScoreMult);
      for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < size && nc >= 0 && nc < size && grid[nr][nc]) {
          const nk = `${nr},${nc}`;
          if (!clearingSet.has(nk)) {
            clearingSet.add(nk);
            queue.push(nk);
          }
        }
      }
    } else if (cell.power === 'lightning') {
      bonusPoints += Math.round(750 * bonusScoreMult);
      for (let i = 0; i < size; i++) {
        const rk = `${r},${i}`;
        const ck = `${i},${c}`;
        if (grid[r][i] && !clearingSet.has(rk)) { clearingSet.add(rk); queue.push(rk); }
        if (grid[i][c] && !clearingSet.has(ck)) { clearingSet.add(ck); queue.push(ck); }
      }
    } else if (cell.power === 'prism' || cell.power === 'supernova') {
      bonusPoints += Math.round(1200 * bonusScoreMult);
      const targetLet = prismTargetLetter || cell.letter;
      for (let gr = 0; gr < size; gr++) {
        for (let gc = 0; gc < size; gc++) {
          const gCell = grid[gr][gc];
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
  return { bonusPoints, timerPoints };
}

// Trouve les mots valides rapportant le maximum de points sur la grille 6×6
export function findBestScoringWords(grid, options = {}) {
  const opts = {
    minLen: options.minLen ?? 3,
    feverActive: Boolean(options.feverActive),
    combo: Number(options.combo) || 0,
    bonusScoreMult: Number(options.bonusScoreMult) || 1,
    timerBonusMove: Boolean(options.timerBonusMove),
    maxResults: options.maxResults ?? 10
  };
  const lockMinLen = Math.max(opts.minLen + 1, 4);
  const prefixes = ensurePrefixSet();
  const size = grid.length;
  const visited = Array.from({ length: size }, () => Array(size).fill(false));
  const path = [];
  const rawPaths = [];
  let maxLenFound = 0;
  let nodes = 0;
  const MAX_NODES = 100000;
  const dirs = [
    [-1, -1], [-1, 0], [-1, 1],
    [0, -1], [0, 1],
    [1, -1], [1, 0], [1, 1]
  ];

  function dfs(r, c, word, hasLocked) {
    if (nodes >= MAX_NODES) return;
    nodes++;

    const reqLen = hasLocked ? Math.max(opts.minLen, lockMinLen) : opts.minLen;
    if (word.length >= reqLen && WORD_SET.has(word)) {
      if (word.length > maxLenFound) maxLenFound = word.length;
      rawPaths.push({ word, path: path.map(([pr, pc]) => [pr, pc]) });
    }
    if (word.length >= 8) return;

    for (const [dr, dc] of dirs) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue;
      const nextCell = grid[nr][nc];
      if (visited[nr][nc] || !nextCell || nextCell.stone || !nextCell.letter) continue;

      const nextWord = word + nextCell.letter;
      if (nextWord.length <= 7 && !prefixes.has(nextWord)) continue;

      visited[nr][nc] = true;
      path.push([nr, nc]);
      dfs(nr, nc, nextWord, hasLocked || Boolean(nextCell.locked));
      path.pop();
      visited[nr][nc] = false;
      if (nodes >= MAX_NODES) return;
    }
  }

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const cell = grid[r][c];
      if (!cell || cell.stone || !cell.letter) continue;
      visited[r][c] = true;
      path.push([r, c]);
      dfs(r, c, cell.letter, Boolean(cell.locked));
      path.pop();
      visited[r][c] = false;
      if (nodes >= MAX_NODES) break;
    }
    if (nodes >= MAX_NODES) break;
  }

  const gridMaxLen = Math.max(options.gridMaxLen || 0, maxLenFound);
  const minRecLen = Math.max(opts.minLen + 2, 5);
  const bestByWord = new Map();

  for (const entry of rawPaths) {
    const { word, path: wPath } = entry;
    const cells = wPath.map(([r, c]) => grid[r][c]);
    const isRecord = gridMaxLen >= minRecLen && word.length >= gridMaxLen;
    const isChainUp = isRecord || word.length >= opts.minLen + 2 || cells.some(c => Boolean(c.locked || (c.timer || 0) > 0));
    const isChainHold = word.length >= opts.minLen + 1 || cells.some(c => Boolean(c.power || c.flame || c.extraMove || c.extraHint || c.extraShuffle || (c.ice || 0) > 0));
    const nextStep = isRecord
      ? Math.min(5, opts.combo + 2)
      : isChainUp
        ? Math.min(5, opts.combo + 1)
        : isChainHold
          ? opts.combo
          : 0;
    const chainMult = getChainMultiplier(nextStep);
    const { points: tracePts } = scoreTrace(cells, opts.feverActive, chainMult, isRecord ? 1.75 : 1);
    const { bonusPoints, timerPoints } = estimateCascadeBonus(grid, wPath, opts);
    const extraPts = bonusPoints + timerPoints;
    const totalPts = tracePts + extraPts;

    const prev = bestByWord.get(word);
    if (!prev || totalPts > prev.points) {
      bestByWord.set(word, {
        word,
        path: wPath,
        points: totalPts,
        tracePts,
        bonusPts: extraPts,
        gridMaxLen,
        isRecord,
        isCommon: COMMON_WORD_SET.has(word)
      });
    }
  }

  return Array.from(bestByWord.values())
    .sort((a, b) => (
      b.points - a.points
      || b.word.length - a.word.length
      || (b.isCommon ? 1 : 0) - (a.isCommon ? 1 : 0)
    ))
    .slice(0, opts.maxResults);
}

// DFS 8 directions pour trouver un vrai mot sur la grille 6×6 (cible l'objectif secondaire si précisé)
export function findHintWord(grid, options = 4) {
  const opts = typeof options === 'number'
    ? { minLen: 3, preferredMinLen: options, preferIce: false, maxLen: 6 }
    : {
      minLen: options.minLen ?? 3,
      preferredMinLen: Math.max(options.minLen ?? 3, options.preferredMinLen ?? 4),
      preferIce: Boolean(options.preferIce),
      maxLen: options.maxLen ?? 6
    };

  const prefixes = ensurePrefixSet();
  const size = grid.length;
  const visited = Array.from({ length: size }, () => Array(size).fill(false));
  const path = [];

  let bestCommonGoal = null;
  let commonIceFallback = null;
  let nearIceCommon = null;
  let anyCommonFallback = null;

  let bestAnyGoal = null;
  let anyIceFallback = null;
  let nearIceAny = null;
  let anyFallback = null;

  let nodes = 0;
  const MAX_NODES = 45000;

  const dirs = [
    [-1, -1], [-1, 0], [-1, 1],
    [0, -1], [0, 1],
    [1, -1], [1, 0], [1, 1]
  ];

  const shuffleArr = (arr) => {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
  };

  const isIce = Array.from({ length: size }, () => Array(size).fill(false));
  const powerHitsIce = Array.from({ length: size }, () => Array(size).fill(null));
  const isNearIce = Array.from({ length: size }, () => Array(size).fill(false));

  if (opts.preferIce) {
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        isIce[r][c] = (grid[r][c]?.ice || 0) > 0;
      }
    }

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const cell = grid[r][c];
        if (!cell || cell.stone) continue;

        if (!isIce[r][c]) {
          for (const [dr, dc] of dirs) {
            const nr = r + dr;
            const nc = c + dc;
            if (nr >= 0 && nr < size && nc >= 0 && nc < size && isIce[nr][nc]) {
              isNearIce[r][c] = true;
              break;
            }
          }
        }

        if (cell.power === 'bomb') {
          for (let dr = -1; dr <= 1 && !powerHitsIce[r][c]; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
              const nr = r + dr;
              const nc = c + dc;
              if (nr >= 0 && nr < size && nc >= 0 && nc < size && isIce[nr][nc]) {
                powerHitsIce[r][c] = 'bomb';
                break;
              }
            }
          }
        } else if (cell.power === 'lightning') {
          for (let k = 0; k < size; k++) {
            if (isIce[r][k] || isIce[k][c]) {
              powerHitsIce[r][c] = 'lightning';
              break;
            }
          }
        } else if (cell.power === 'prism' || cell.power === 'supernova') {
          powerHitsIce[r][c] = 'prism';
        } else if (cell.flame) {
          powerHitsIce[r][c] = 'flame';
        }
      }
    }
  }

  let starts = [];
  if (opts.preferIce) {
    const directTargets = [];
    const nearTargets = [];
    const otherStarts = [];

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const cell = grid[r][c];
        if (!cell || cell.stone) continue;
        if (isIce[r][c] || powerHitsIce[r][c]) {
          directTargets.push([r, c]);
        } else {
          let nearDirect = isNearIce[r][c];
          if (!nearDirect) {
            for (const [dr, dc] of dirs) {
              const nr = r + dr;
              const nc = c + dc;
              if (nr >= 0 && nr < size && nc >= 0 && nc < size && powerHitsIce[nr][nc]) {
                nearDirect = true;
                break;
              }
            }
          }
          if (nearDirect) nearTargets.push([r, c]);
          else otherStarts.push([r, c]);
        }
      }
    }
    shuffleArr(directTargets);
    shuffleArr(nearTargets);
    shuffleArr(otherStarts);
    starts = [...directTargets, ...nearTargets, ...otherStarts];
  } else {
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (grid[r][c] && !grid[r][c].stone) starts.push([r, c]);
      }
    }
    shuffleArr(starts);
  }

  function dfs(r, c, word, hasDirectIce, hitPower, touchesNearIce, hasLocked) {
    if (bestCommonGoal || nodes >= MAX_NODES) return;
    nodes++;

    const reqLen = hasLocked ? Math.max(opts.minLen, opts.minLen + 1, 4) : opts.minLen;
    if (word.length >= reqLen && WORD_SET.has(word)) {
      const copy = path.map(([pr, pc]) => [pr, pc]);
      const isCommon = COMMON_WORD_SET.has(word);
      const isLong = word.length >= Math.max(opts.minLen, 4);

      if (opts.preferIce) {
        const hitsIce = hasDirectIce || Boolean(hitPower);
        const viaPower = hasDirectIce ? null : hitPower;
        if (hitsIce && isLong) {
          const hitObj = { word, path: copy, matchesGoal: true, hitsIce: true, viaPower, nearIce: false };
          if (isCommon) {
            bestCommonGoal = hitObj;
            return;
          }
          if (!bestAnyGoal) bestAnyGoal = hitObj;
        } else if (hitsIce) {
          const iceObj = { word, path: copy, matchesGoal: true, hitsIce: true, viaPower, nearIce: false };
          if (isCommon && !commonIceFallback) commonIceFallback = iceObj;
          else if (!anyIceFallback) anyIceFallback = iceObj;
        }

        if (touchesNearIce) {
          const nearObj = { word, path: copy, matchesGoal: false, hitsIce: false, viaPower: null, nearIce: true, _isLong: isLong };
          if (isCommon) {
            if (!nearIceCommon || (!nearIceCommon._isLong && isLong)) nearIceCommon = nearObj;
          } else if (!nearIceAny || (!nearIceAny._isLong && isLong)) {
            nearIceAny = nearObj;
          }
        }

        const fbObj = { word, path: copy, matchesGoal: false, hitsIce: false, viaPower: null, nearIce: false };
        if (isCommon && !anyCommonFallback) anyCommonFallback = fbObj;
        else if (!anyFallback) anyFallback = fbObj;
      } else {
        if (word.length >= opts.preferredMinLen) {
          const goalObj = { word, path: copy, matchesGoal: true, hitsIce: hasDirectIce, viaPower: null, nearIce: false };
          if (isCommon) {
            bestCommonGoal = goalObj;
            return;
          }
          if (!bestAnyGoal) bestAnyGoal = goalObj;
        } else {
          const fbObj = { word, path: copy, matchesGoal: false, hitsIce: hasDirectIce, viaPower: null, nearIce: false };
          if (isCommon && !anyCommonFallback) anyCommonFallback = fbObj;
          else if (!anyFallback) anyFallback = fbObj;
        }
      }
    }

    if (word.length >= opts.maxLen) return;

    for (const [dr, dc] of dirs) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue;
      const nextCell = grid[nr][nc];
      if (visited[nr][nc] || !nextCell || nextCell.stone) continue;

      const nextWord = word + nextCell.letter;
      if (nextWord.length <= 7 && !prefixes.has(nextWord)) continue;

      visited[nr][nc] = true;
      path.push([nr, nc]);
      dfs(
        nr,
        nc,
        nextWord,
        hasDirectIce || isIce[nr][nc],
        hitPower || powerHitsIce[nr][nc],
        touchesNearIce || isNearIce[nr][nc],
        hasLocked || Boolean(nextCell.locked)
      );
      path.pop();
      visited[nr][nc] = false;
      if (bestCommonGoal || nodes >= MAX_NODES) return;
    }
  }

  for (const [sr, sc] of starts) {
    const cell = grid[sr][sc];
    const ch = cell.letter;
    visited[sr][sc] = true;
    path.push([sr, sc]);
    dfs(sr, sc, ch, isIce[sr][sc], powerHitsIce[sr][sc], isNearIce[sr][sc], Boolean(cell.locked));
    path.pop();
    visited[sr][sc] = false;
    if (bestCommonGoal || nodes >= MAX_NODES) break;
  }

  if (opts.preferIce) {
    return (
      bestCommonGoal
      || commonIceFallback
      || bestAnyGoal
      || anyIceFallback
      || nearIceCommon
      || nearIceAny
      || anyCommonFallback
      || anyFallback
    );
  }
  return bestCommonGoal || bestAnyGoal || anyCommonFallback || anyFallback;
}
