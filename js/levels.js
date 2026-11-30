// Configuration progressive et exigeante des niveaux pour Motris 3.0 (grille 6×6)

const HANDCRAFTED_LEVELS = [
  {
    level: 1,
    title: 'Échauffement Néon',
    moves: 10,
    targetScore: 4500,
    star2: 7000,
    star3: 10500,
    minWordLen: 3,
    goalType: 'score',
    goalCount: 0,
    iceCount: 0,
    doubleIceCount: 0,
    stoneCount: 0,
    timerCount: 0,
    timerStart: 5,
    multCount: 3,
    preBombs: 0,
    preLightnings: 0
  },
  {
    level: 2,
    title: 'Chasse aux Mots',
    moves: 11,
    targetScore: 7500,
    star2: 11500,
    star3: 16500,
    minWordLen: 3,
    goalType: 'long4',
    goalCount: 4,
    iceCount: 0,
    doubleIceCount: 0,
    stoneCount: 0,
    timerCount: 0,
    timerStart: 5,
    multCount: 4,
    preBombs: 1,
    preLightnings: 0
  },
  {
    level: 3,
    title: 'Brise-Glace',
    moves: 11,
    targetScore: 10000,
    star2: 15000,
    star3: 21000,
    minWordLen: 3,
    goalType: 'ice',
    goalCount: 5,
    iceCount: 5,
    doubleIceCount: 0,
    stoneCount: 0,
    timerCount: 0,
    timerStart: 5,
    multCount: 4,
    preBombs: 1,
    preLightnings: 0
  },
  {
    level: 4,
    title: 'Rochers & Mots',
    moves: 12,
    targetScore: 13000,
    star2: 19000,
    star3: 27000,
    minWordLen: 3,
    goalType: 'long5',
    goalCount: 3,
    iceCount: 0,
    doubleIceCount: 0,
    stoneCount: 3,
    timerCount: 0,
    timerStart: 5,
    multCount: 4,
    preBombs: 0,
    preLightnings: 1
  },
  {
    level: 5,
    title: 'Compte à Rebours',
    moves: 12,
    targetScore: 17000,
    star2: 24000,
    star3: 34000,
    minWordLen: 3,
    goalType: 'ice',
    goalCount: 6,
    iceCount: 6,
    doubleIceCount: 1,
    stoneCount: 2,
    timerCount: 1,
    timerStart: 5,
    multCount: 5,
    preBombs: 1,
    preLightnings: 1
  },
  {
    level: 6,
    title: '4 Lettres Minimum',
    moves: 12,
    targetScore: 21000,
    star2: 30000,
    star3: 42000,
    minWordLen: 4,
    goalType: 'long5',
    goalCount: 3,
    iceCount: 4,
    doubleIceCount: 2,
    stoneCount: 3,
    timerCount: 1,
    timerStart: 5,
    multCount: 5,
    preBombs: 1,
    preLightnings: 1
  },
  {
    level: 7,
    title: 'Banquise Électrique',
    moves: 13,
    targetScore: 25000,
    star2: 36000,
    star3: 50000,
    minWordLen: 4,
    goalType: 'ice',
    goalCount: 8,
    iceCount: 8,
    doubleIceCount: 3,
    stoneCount: 3,
    timerCount: 2,
    timerStart: 4,
    multCount: 5,
    preBombs: 1,
    preLightnings: 1
  },
  {
    level: 8,
    title: 'Vocabulaire d’Or',
    moves: 13,
    targetScore: 30000,
    star2: 43000,
    star3: 60000,
    minWordLen: 4,
    goalType: 'long5',
    goalCount: 4,
    iceCount: 5,
    doubleIceCount: 3,
    stoneCount: 4,
    timerCount: 2,
    timerStart: 4,
    multCount: 6,
    preBombs: 1,
    preLightnings: 1
  },
  {
    level: 9,
    title: 'Cœur de Cristal',
    moves: 14,
    targetScore: 35000,
    star2: 50000,
    star3: 70000,
    minWordLen: 4,
    goalType: 'ice',
    goalCount: 10,
    iceCount: 10,
    doubleIceCount: 4,
    stoneCount: 4,
    timerCount: 2,
    timerStart: 4,
    multCount: 6,
    preBombs: 2,
    preLightnings: 1
  },
  {
    level: 10,
    title: 'Supernova Finale',
    moves: 14,
    targetScore: 40000,
    star2: 58000,
    star3: 80000,
    minWordLen: 4,
    goalType: 'long5',
    goalCount: 5,
    iceCount: 8,
    doubleIceCount: 4,
    stoneCount: 4,
    timerCount: 2,
    timerStart: 4,
    multCount: 6,
    preBombs: 1,
    preLightnings: 2
  }
];

export function getLevelConfig(levelNum) {
  const n = Math.max(1, Math.floor(levelNum));
  if (n <= HANDCRAFTED_LEVELS.length) {
    return { ...HANDCRAFTED_LEVELS[n - 1] };
  }

  const extra = n - 10;
  const cycle = n % 3;
  const targetScore = 40000 + extra * 5500;
  const moves = Math.min(15, 13 + Math.floor(extra / 4));
  const stoneCount = Math.min(5, 4 + Math.floor(extra / 5));

  if (cycle === 1) {
    const iceCount = Math.min(12, 8 + Math.floor(extra / 2));
    return {
      level: n,
      title: `Glacier ${n}`,
      moves,
      targetScore,
      star2: Math.round(targetScore * 1.45),
      star3: Math.round(targetScore * 2.0),
      minWordLen: 4,
      goalType: 'ice',
      goalCount: iceCount,
      iceCount,
      doubleIceCount: Math.min(iceCount, 4 + Math.floor(extra / 2)),
      stoneCount,
      timerCount: 2,
      timerStart: 4,
      multCount: 6,
      preBombs: 1,
      preLightnings: 1
    };
  }

  if (cycle === 2) {
    const goalCount = Math.min(7, 4 + Math.floor(extra / 3));
    const iceCount = Math.min(8, 4 + Math.floor(extra / 3));
    return {
      level: n,
      title: `Maître des Mots ${n}`,
      moves,
      targetScore,
      star2: Math.round(targetScore * 1.45),
      star3: Math.round(targetScore * 2.0),
      minWordLen: 4,
      goalType: 'long5',
      goalCount,
      iceCount,
      doubleIceCount: Math.min(iceCount, 3 + Math.floor(extra / 3)),
      stoneCount,
      timerCount: 2,
      timerStart: 4,
      multCount: 6,
      preBombs: 1,
      preLightnings: 1
    };
  }

  const iceCount = Math.min(10, 5 + Math.floor(extra / 3));
  return {
    level: n,
    title: `Défi Néon ${n}`,
    moves,
    targetScore: Math.round(targetScore * 1.15),
    star2: Math.round(targetScore * 1.65),
    star3: Math.round(targetScore * 2.25),
    minWordLen: 4,
    goalType: 'score',
    goalCount: 0,
    iceCount,
    doubleIceCount: Math.min(iceCount, 3 + Math.floor(extra / 3)),
    stoneCount,
    timerCount: 2,
    timerStart: 4,
    multCount: 7,
    preBombs: 2,
    preLightnings: 1
  };
}
