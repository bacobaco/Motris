// Progression Motris 4.0 : courbe douce plafonnée et thèmes rotatifs variés

export const LEVEL_THEMES = {
  classic: {
    id: 'classic',
    badge: '⚡ Classique',
    color: '#00f5ff',
    desc: 'Mots dès 3 lettres, bonus équilibrés.'
  },
  treasure: {
    id: 'treasure',
    badge: '💎 Trésor ×3',
    color: '#ff2aff',
    desc: 'Cases ×2/×3 abondantes pour gros scores.'
  },
  ice: {
    id: 'ice',
    badge: '🔥 Banquise & Brasier',
    color: '#ff8a00',
    desc: 'Tuiles 🔥 Brasier incluses : font fondre 2 glaces.'
  },
  bonanza: {
    id: 'bonanza',
    badge: '💣 Pluie de Bonus',
    color: '#ffea00',
    desc: 'Bonus de départ + explosions à +50% points.'
  },
  rush: {
    id: 'rush',
    badge: '⏰ Chasse au Temps',
    color: '#00ff88',
    desc: 'Tuiles ⏰ +1 coup et bombes à désamorcer (+1 coup).'
  },
  long: {
    id: 'long',
    badge: '📏 Défi 4+ Lettres',
    color: '#a855f7',
    desc: 'Mots de 4+ lettres min., multiplicateurs renforcés.'
  }
};

function makeLevel(cfg) {
  const themeObj = LEVEL_THEMES[cfg.theme] || LEVEL_THEMES.classic;
  const target = cfg.targetScore;
  return {
    minWordLen: 3,
    iceCount: 0,
    doubleIceCount: 0,
    stoneCount: 0,
    timerCount: 0,
    timerStart: 5,
    timerBonusMove: cfg.theme === 'rush',
    multCount: 3,
    preBombs: 0,
    preLightnings: 0,
    prePrisms: 0,
    preFlames: 0,
    preExtraMoves: 0,
    bonusScoreMult: cfg.theme === 'bonanza' ? 1.5 : 1,
    goalCount: 0,
    ...cfg,
    theme: themeObj.id,
    themeBadge: themeObj.badge,
    themeColor: themeObj.color,
    themeDesc: themeObj.desc,
    star2: cfg.star2 || Math.round(target * 1.45),
    star3: cfg.star3 || Math.round(target * 2.1)
  };
}

const HANDCRAFTED_LEVELS = [
  makeLevel({
    level: 1,
    title: 'Échauffement Néon',
    theme: 'classic',
    moves: 13,
    targetScore: 1500,
    goalType: 'score',
    multCount: 4,
    preBombs: 1
  }),
  makeLevel({
    level: 2,
    title: 'Trésor Multiplicateur',
    theme: 'treasure',
    moves: 13,
    targetScore: 2600,
    goalType: 'score',
    multCount: 6
  }),
  makeLevel({
    level: 3,
    title: 'Banquise & Brasier',
    theme: 'ice',
    moves: 14,
    targetScore: 3000,
    goalType: 'ice',
    goalCount: 4,
    iceCount: 4,
    preFlames: 1,
    preBombs: 1,
    multCount: 3
  }),
  makeLevel({
    level: 4,
    title: 'Pluie de Bonus',
    theme: 'bonanza',
    moves: 13,
    targetScore: 4400,
    goalType: 'score',
    preBombs: 2,
    preLightnings: 1,
    multCount: 4
  }),
  makeLevel({
    level: 5,
    title: 'Défi 4+ Lettres',
    theme: 'long',
    moves: 14,
    targetScore: 4200,
    minWordLen: 4,
    goalType: 'long4',
    goalCount: 4,
    multCount: 5,
    preBombs: 1
  }),
  makeLevel({
    level: 6,
    title: 'Chasse au Temps',
    theme: 'rush',
    moves: 12,
    targetScore: 5200,
    goalType: 'score',
    preExtraMoves: 2,
    timerCount: 1,
    timerStart: 5,
    multCount: 4
  }),
  makeLevel({
    level: 7,
    title: 'Glaces Étoilées',
    theme: 'ice',
    moves: 14,
    targetScore: 6000,
    goalType: 'ice',
    goalCount: 6,
    iceCount: 6,
    doubleIceCount: 1,
    stoneCount: 1,
    preFlames: 2,
    preBombs: 1,
    multCount: 4
  }),
  makeLevel({
    level: 8,
    title: 'Prisme Arc-en-Ciel',
    theme: 'treasure',
    moves: 13,
    targetScore: 7600,
    goalType: 'score',
    prePrisms: 1,
    multCount: 7,
    stoneCount: 2
  }),
  makeLevel({
    level: 9,
    title: 'Forge des Mots',
    theme: 'long',
    moves: 14,
    targetScore: 8400,
    minWordLen: 4,
    goalType: 'long5',
    goalCount: 2,
    multCount: 5,
    preBombs: 1,
    preExtraMoves: 1
  }),
  makeLevel({
    level: 10,
    title: 'Boss Néon',
    theme: 'bonanza',
    moves: 14,
    targetScore: 10200,
    goalType: 'ice',
    goalCount: 5,
    iceCount: 5,
    doubleIceCount: 1,
    stoneCount: 2,
    preBombs: 1,
    preLightnings: 1,
    preFlames: 1,
    multCount: 5
  })
];

// Rotation des thèmes après le niveau 10 : variété constante, jamais 2 niveaux durs identiques d'affilée
const PROCEDURAL_CYCLE = [
  { theme: 'classic', title: 'Néon Classique', goalType: 'score' },
  { theme: 'ice', title: 'Banquise & Brasier', goalType: 'ice' },
  { theme: 'treasure', title: 'Trésor Multiplicateur', goalType: 'score' },
  { theme: 'rush', title: 'Chasse au Temps', goalType: 'score' },
  { theme: 'bonanza', title: 'Pluie de Bonus', goalType: 'long5' },
  { theme: 'long', title: 'Défi 4+ Lettres', goalType: 'long4' }
];

export function getLevelConfig(levelNum) {
  const n = Math.max(1, Math.floor(levelNum));
  if (n <= HANDCRAFTED_LEVELS.length) {
    return HANDCRAFTED_LEVELS[n - 1];
  }

  const extra = n - HANDCRAFTED_LEVELS.length; // 1, 2, ...
  const cycleIdx = (extra - 1) % PROCEDURAL_CYCLE.length;
  const spec = PROCEDURAL_CYCLE[cycleIdx];
  const tier = Math.floor((extra - 1) / PROCEDURAL_CYCLE.length); // monte doucement tous les 6 niveaux

  // Courbe asymptotique douce : 11 000 au niv. 11, ~15 500 au niv. 20, plafonnée < 20 500
  const baseTarget = Math.round(10500 + 9500 * (1 - Math.exp(-extra / 15)));
  const roundedTarget = Math.round(baseTarget / 200) * 200;

  let targetScore = roundedTarget;
  let moves = 13 + (spec.theme === 'ice' || spec.theme === 'long' ? 1 : 0);
  let minWordLen = 3;
  let goalType = spec.goalType;
  let goalCount = 0;
  let iceCount = 0;
  let doubleIceCount = 0;
  let stoneCount = Math.min(3, Math.floor((tier + 1) / 2));
  let timerCount = 0;
  let timerStart = 5;
  let multCount = 4;
  let preBombs = 0;
  let preLightnings = 0;
  let prePrisms = 0;
  let preFlames = 0;
  let preExtraMoves = 0;

  if (spec.theme === 'classic') {
    preBombs = 1;
    preExtraMoves = 1;
    multCount = 5;
  } else if (spec.theme === 'ice') {
    iceCount = Math.min(8, 5 + Math.floor(tier / 2));
    doubleIceCount = Math.min(3, 1 + Math.floor(tier / 3));
    goalCount = iceCount;
    preFlames = Math.min(2, 1 + Math.floor(tier / 2));
    preBombs = 1;
    targetScore = Math.round((roundedTarget * 0.9) / 200) * 200;
  } else if (spec.theme === 'treasure') {
    multCount = Math.min(9, 6 + Math.floor(tier / 2));
    prePrisms = 1;
    targetScore = Math.round((roundedTarget * 1.08) / 200) * 200;
  } else if (spec.theme === 'rush') {
    moves = 12;
    timerCount = Math.min(2, 1 + Math.floor(tier / 3));
    timerStart = 5;
    preExtraMoves = 2;
    preLightnings = 1;
    stoneCount = Math.min(2, stoneCount);
  } else if (spec.theme === 'bonanza') {
    goalType = n % 12 === 0 ? 'score' : 'long5';
    goalCount = goalType === 'long5' ? Math.min(3, 2 + Math.floor(tier / 3)) : 0;
    preBombs = 2;
    preLightnings = 1;
    prePrisms = tier >= 1 ? 1 : 0;
    multCount = 5;
  } else if (spec.theme === 'long') {
    minWordLen = 4;
    goalType = 'long4';
    goalCount = Math.min(7, 4 + Math.floor(tier / 2));
    multCount = 6;
    preBombs = 1;
    preExtraMoves = 1;
    stoneCount = Math.min(2, stoneCount);
    targetScore = Math.round((roundedTarget * 0.92) / 200) * 200;
  }

  return makeLevel({
    level: n,
    title: `${spec.title} ${tier > 0 ? '★'.repeat(Math.min(3, tier)) : ''}`.trim(),
    theme: spec.theme,
    moves,
    targetScore,
    minWordLen,
    goalType,
    goalCount,
    iceCount,
    doubleIceCount,
    stoneCount,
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
