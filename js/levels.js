// Configuration progressive des niveaux pour Motris 3.0 (grille 6×6)

const HANDCRAFTED_LEVELS = [
  {
    level: 1,
    title: 'Échauffement Néon',
    moves: 12,
    targetScore: 2500,
    star2: 4000,
    star3: 6000,
    goalType: 'score',
    goalCount: 0,
    iceCount: 0,
    multCount: 3,
    preBombs: 0,
    preLightnings: 0
  },
  {
    level: 2,
    title: 'Chasse aux Mots',
    moves: 12,
    targetScore: 4200,
    star2: 6500,
    star3: 9500,
    goalType: 'long4',
    goalCount: 3,
    iceCount: 0,
    multCount: 4,
    preBombs: 1,
    preLightnings: 0
  },
  {
    level: 3,
    title: 'Brise-Glace',
    moves: 13,
    targetScore: 5000,
    star2: 7500,
    star3: 11000,
    goalType: 'ice',
    goalCount: 4,
    iceCount: 4,
    multCount: 4,
    preBombs: 1,
    preLightnings: 0
  },
  {
    level: 4,
    title: 'Mots Puissants',
    moves: 14,
    targetScore: 6500,
    star2: 9500,
    star3: 14000,
    goalType: 'long5',
    goalCount: 2,
    iceCount: 0,
    multCount: 4,
    preBombs: 0,
    preLightnings: 1
  },
  {
    level: 5,
    title: 'Tempête Polaire',
    moves: 14,
    targetScore: 8000,
    star2: 12000,
    star3: 17000,
    goalType: 'ice',
    goalCount: 6,
    iceCount: 6,
    multCount: 5,
    preBombs: 1,
    preLightnings: 1
  },
  {
    level: 6,
    title: 'Cascade Fluo',
    moves: 14,
    targetScore: 9500,
    star2: 14000,
    star3: 20000,
    goalType: 'long5',
    goalCount: 3,
    iceCount: 2,
    multCount: 5,
    preBombs: 1,
    preLightnings: 1
  },
  {
    level: 7,
    title: 'Banquise Électrique',
    moves: 15,
    targetScore: 11000,
    star2: 16500,
    star3: 23000,
    goalType: 'ice',
    goalCount: 8,
    iceCount: 8,
    multCount: 5,
    preBombs: 1,
    preLightnings: 1
  },
  {
    level: 8,
    title: 'Vocabulaire d’Or',
    moves: 15,
    targetScore: 13000,
    star2: 19000,
    star3: 27000,
    goalType: 'long5',
    goalCount: 4,
    iceCount: 3,
    multCount: 6,
    preBombs: 1,
    preLightnings: 1
  },
  {
    level: 9,
    title: 'Cœur de Cristal',
    moves: 15,
    targetScore: 15000,
    star2: 22000,
    star3: 31000,
    goalType: 'ice',
    goalCount: 10,
    iceCount: 10,
    multCount: 6,
    preBombs: 2,
    preLightnings: 1
  },
  {
    level: 10,
    title: 'Supernova Finale',
    moves: 16,
    targetScore: 18000,
    star2: 26000,
    star3: 36000,
    goalType: 'long5',
    goalCount: 4,
    iceCount: 6,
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
  const targetScore = 18000 + extra * 2800;
  const moves = Math.min(18, 15 + Math.floor(extra / 4));

  if (cycle === 1) {
    const iceCount = Math.min(14, 7 + Math.floor(extra / 2));
    return {
      level: n,
      title: `Glacier ${n}`,
      moves,
      targetScore,
      star2: Math.round(targetScore * 1.45),
      star3: Math.round(targetScore * 2.0),
      goalType: 'ice',
      goalCount: iceCount,
      iceCount,
      multCount: 6,
      preBombs: 1,
      preLightnings: 1
    };
  }

  if (cycle === 2) {
    const goalCount = Math.min(6, 3 + Math.floor(extra / 3));
    return {
      level: n,
      title: `Maître des Mots ${n}`,
      moves,
      targetScore,
      star2: Math.round(targetScore * 1.45),
      star3: Math.round(targetScore * 2.0),
      goalType: 'long5',
      goalCount,
      iceCount: Math.min(6, 2 + Math.floor(extra / 3)),
      multCount: 6,
      preBombs: 1,
      preLightnings: 1
    };
  }

  return {
    level: n,
    title: `Défi Néon ${n}`,
    moves,
    targetScore: Math.round(targetScore * 1.15),
    star2: Math.round(targetScore * 1.65),
    star3: Math.round(targetScore * 2.25),
    goalType: 'score',
    goalCount: 0,
    iceCount: Math.min(8, 4 + Math.floor(extra / 3)),
    multCount: 7,
    preBombs: 2,
    preLightnings: 1
  };
}
