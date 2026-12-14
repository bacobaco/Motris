// Progression Motris 5.0 : difficulté réellement croissante, verrous 🔒 et thèmes rotatifs exigeants

export const LEVEL_THEMES = {
  classic: {
    id: 'classic',
    badge: '⚡ Classique',
    color: '#00f5ff',
    desc: 'Mots dès 3 lettres, plateau tactique équilibré.'
  },
  treasure: {
    id: 'treasure',
    badge: '💎 Trésor ×3',
    color: '#ff2aff',
    desc: 'Cases ×2/×3 stratégiques avec verrous et rochers.'
  },
  ice: {
    id: 'ice',
    badge: '🔥 Banquise & Brasier',
    color: '#ff8a00',
    desc: 'Glaces simples et doubles à briser avec tuiles 🔥 Brasier.'
  },
  bonanza: {
    id: 'bonanza',
    badge: '💣 Pluie de Bonus',
    color: '#ffea00',
    desc: 'Bonus de départ + explosions à +50 % points.'
  },
  rush: {
    id: 'rush',
    badge: '⏳ Sous Pression',
    color: '#ff4d6d',
    desc: 'Bombes ⏳ rapides et coups limités — désamorce à temps !'
  },
  long: {
    id: 'long',
    badge: '📏 Défi 4+ Lettres',
    color: '#a855f7',
    desc: 'Mots de 4+ lettres requis, verrous à 5+ lettres.'
  }
};

function makeLevel(cfg) {
  const themeObj = LEVEL_THEMES[cfg.theme] || LEVEL_THEMES.classic;
  const target = cfg.targetScore;
  const n = cfg.level;
  const defaultShuffles = n >= 30 ? 1 : 2;
  const defaultHints = n >= 15 ? 1 : 2;

  return {
    minWordLen: 3,
    iceCount: 0,
    doubleIceCount: 0,
    stoneCount: 0,
    lockedCount: 0,
    timerCount: 0,
    timerStart: 5,
    timerBonusMove: false,
    multCount: 2,
    preBombs: 0,
    preLightnings: 0,
    prePrisms: 0,
    preFlames: 0,
    preExtraMoves: 0,
    shuffles: defaultShuffles,
    hints: defaultHints,
    bonusScoreMult: cfg.theme === 'bonanza' ? 1.5 : 1,
    goalCount: 0,
    ...cfg,
    theme: themeObj.id,
    themeBadge: themeObj.badge,
    themeColor: themeObj.color,
    themeDesc: themeObj.desc,
    star2: cfg.star2 || Math.round(target * 1.45),
    star3: cfg.star3 || Math.round(target * 2.05)
  };
}

const HANDCRAFTED_LEVELS = [
  makeLevel({
    level: 1,
    title: 'Échauffement Néon',
    theme: 'classic',
    moves: 13,
    targetScore: 2200,
    goalType: 'score',
    multCount: 3,
    preBombs: 1
  }),
  makeLevel({
    level: 2,
    title: 'Multiplicateurs',
    theme: 'treasure',
    moves: 12,
    targetScore: 3400,
    goalType: 'score',
    multCount: 4
  }),
  makeLevel({
    level: 3,
    title: 'Banquise & Brasier',
    theme: 'ice',
    moves: 13,
    targetScore: 4200,
    goalType: 'ice',
    goalCount: 4,
    iceCount: 4,
    preFlames: 1,
    multCount: 3
  }),
  makeLevel({
    level: 4,
    title: 'Pluie de Bonus',
    theme: 'bonanza',
    moves: 12,
    targetScore: 5800,
    goalType: 'score',
    preBombs: 2,
    preLightnings: 1,
    multCount: 3
  }),
  makeLevel({
    level: 5,
    title: 'Défi 4+ Lettres',
    theme: 'long',
    moves: 12,
    targetScore: 6800,
    minWordLen: 4,
    goalType: 'long4',
    goalCount: 5,
    multCount: 4,
    preBombs: 1
  }),
  makeLevel({
    level: 6,
    title: 'Compte à Rebours',
    theme: 'rush',
    moves: 11,
    targetScore: 8200,
    goalType: 'score',
    timerCount: 1,
    timerStart: 4,
    preExtraMoves: 1,
    stoneCount: 1,
    multCount: 3
  }),
  makeLevel({
    level: 7,
    title: 'Premiers Verrous',
    theme: 'classic',
    moves: 12,
    targetScore: 9800,
    goalType: 'score',
    lockedCount: 3,
    stoneCount: 2,
    multCount: 3
  }),
  makeLevel({
    level: 8,
    title: 'Glaces Épaisses',
    theme: 'ice',
    moves: 12,
    targetScore: 11200,
    goalType: 'ice',
    goalCount: 6,
    iceCount: 6,
    doubleIceCount: 2,
    lockedCount: 2,
    stoneCount: 2,
    preFlames: 1,
    multCount: 3
  }),
  makeLevel({
    level: 9,
    title: 'Forge des Longs Mots',
    theme: 'long',
    moves: 12,
    targetScore: 13200,
    minWordLen: 4,
    goalType: 'long5',
    goalCount: 3,
    lockedCount: 2,
    stoneCount: 2,
    multCount: 4
  }),
  makeLevel({
    level: 10,
    title: 'Boss Néon I',
    theme: 'bonanza',
    moves: 11,
    targetScore: 16000,
    goalType: 'ice',
    goalCount: 6,
    iceCount: 6,
    doubleIceCount: 2,
    lockedCount: 3,
    stoneCount: 3,
    timerCount: 1,
    timerStart: 4,
    preBombs: 1,
    preLightnings: 1,
    multCount: 4
  })
];

// Rotation dynamique après le niveau 10 : variété constante et difficulté croissante
const PROCEDURAL_CYCLE = [
  { theme: 'treasure', title: 'Trésor Verrouillé', goalType: 'score' },
  { theme: 'ice', title: 'Banquise Profonde', goalType: 'ice' },
  { theme: 'long', title: 'Défi 4+ Lettres', goalType: 'long4' },
  { theme: 'rush', title: 'Sous Pression', goalType: 'score' },
  { theme: 'bonanza', title: 'Pluie de Bonus', goalType: 'long5' },
  { theme: 'classic', title: 'Maîtrise Néon', goalType: 'score' }
];

export function getLevelConfig(levelNum) {
  const n = Math.max(1, Math.floor(levelNum));
  if (n <= HANDCRAFTED_LEVELS.length) {
    return HANDCRAFTED_LEVELS[n - 1];
  }

  const extra = n - HANDCRAFTED_LEVELS.length; // 1, 2, ...
  const cycleIdx = (extra - 1) % PROCEDURAL_CYCLE.length;
  const spec = PROCEDURAL_CYCLE[cycleIdx];
  const tier = Math.floor((extra - 1) / PROCEDURAL_CYCLE.length); // +1 palier tous les 6 niveaux

  // Progression continue et exigeante : ~18k au niv. 11, ~38k au niv. 20, ~66k au niv. 30, ~120k+ au niv. 50
  const rawTarget = 16500 + extra * 1900 + Math.round(Math.pow(extra, 1.32) * 320);
  const roundedTarget = Math.round(rawTarget / 250) * 250;

  // Nombre de coups se resserre progressivement (de 11 vers 8–9)
  let moves = Math.max(8, 11 - Math.floor(tier / 2));
  let targetScore = roundedTarget;
  let minWordLen = 3;
  let goalType = spec.goalType;
  let goalCount = 0;
  let iceCount = 0;
  let doubleIceCount = 0;
  let stoneCount = Math.min(5, 2 + Math.floor((tier + 1) / 2));
  let lockedCount = Math.min(5, 2 + Math.floor(tier / 2));
  let timerCount = n >= 16 ? Math.min(3, 1 + Math.floor(tier / 2)) : 1;
  let timerStart = n >= 28 ? 3 : 4;
  let multCount = Math.min(4, 2 + Math.floor(tier / 3));
  let preBombs = 0;
  let preLightnings = 0;
  let prePrisms = 0;
  let preFlames = 0;
  let preExtraMoves = 0;

  if (spec.theme === 'treasure') {
    multCount = Math.min(5, 3 + Math.floor(tier / 2));
    lockedCount = Math.min(5, lockedCount + 1);
    targetScore = Math.round((roundedTarget * 1.12) / 250) * 250;
  } else if (spec.theme === 'ice') {
    moves = Math.max(9, moves + 1);
    iceCount = Math.min(10, 6 + Math.floor(tier / 2));
    doubleIceCount = Math.min(5, 2 + Math.floor(tier / 2));
    goalCount = iceCount;
    preFlames = tier < 3 ? 1 : 0;
    timerCount = n >= 22 ? 1 : 0;
    targetScore = Math.round((roundedTarget * 0.92) / 250) * 250;
  } else if (spec.theme === 'long') {
    minWordLen = 4;
    goalType = n % 9 === 0 ? 'long5' : 'long4';
    goalCount = goalType === 'long5'
      ? Math.min(5, 3 + Math.floor(tier / 2))
      : Math.min(8, 5 + Math.floor(tier / 2));
    moves = Math.max(9, moves + 1);
    lockedCount = Math.min(4, lockedCount);
    stoneCount = Math.min(4, stoneCount);
    multCount = 3;
    targetScore = Math.round((roundedTarget * 0.94) / 250) * 250;
  } else if (spec.theme === 'rush') {
    moves = Math.max(8, 10 - Math.floor(tier / 3));
    timerCount = Math.min(3, 2 + Math.floor(tier / 3));
    timerStart = n >= 24 ? 3 : 4;
    preExtraMoves = tier === 0 ? 1 : 0;
    stoneCount = Math.min(4, stoneCount);
    targetScore = Math.round((roundedTarget * 0.96) / 250) * 250;
  } else if (spec.theme === 'bonanza') {
    goalType = n % 12 === 0 ? 'score' : 'long5';
    goalCount = goalType === 'long5' ? Math.min(5, 3 + Math.floor(tier / 2)) : 0;
    preBombs = 1;
    preLightnings = 1;
    prePrisms = tier >= 1 ? 1 : 0;
    lockedCount = Math.min(5, lockedCount + 1);
    targetScore = Math.round((roundedTarget * 1.15) / 250) * 250;
  } else if (spec.theme === 'classic') {
    // Niveaux experts mixtes à partir du niveau 22
    if (n >= 22) {
      iceCount = Math.min(6, 3 + Math.floor(tier / 3));
      doubleIceCount = Math.min(2, Math.floor(tier / 3));
    }
    preBombs = tier === 0 ? 1 : 0;
  }

  return makeLevel({
    level: n,
    title: `${spec.title} ${tier > 0 ? '★'.repeat(Math.min(4, tier)) : ''}`.trim(),
    theme: spec.theme,
    moves,
    targetScore,
    minWordLen,
    goalType,
    goalCount,
    iceCount,
    doubleIceCount,
    stoneCount,
    lockedCount,
    timerCount,
    timerStart,
    multCount,
    preBombs,
    preLightnings,
    prePrisms,
    preFlames,
    preExtraMoves
  });
}
