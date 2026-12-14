// Classement Top 10 mondial via Supabase (sans compte joueur requis)

const SUPABASE_URL = 'https://fknqjxfwhadhtzcoijlj.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_o8WxyWOdc0q6z3uSK_YwvA_Vnd-MVj_';
const PLAYER_STORAGE_KEY = 'motris5_player';

// Nettoyage unique des anciennes clés v3/v4 lors du passage à Motris 5.0
try {
  localStorage.removeItem('motris3_player');
  localStorage.removeItem('motris4_player');
} catch { }

function createPlayerId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return 'p_' + crypto.randomUUID();
  }
  return 'p_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 10);
}

export function getPlayerProfile() {
  try {
    const raw = localStorage.getItem(PLAYER_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.id === 'string' && parsed.id.length >= 6) {
        return {
          id: parsed.id,
          name: typeof parsed.name === 'string' ? parsed.name : ''
        };
      }
    }
  } catch { }

  const profile = { id: createPlayerId(), name: '' };
  try {
    localStorage.setItem(PLAYER_STORAGE_KEY, JSON.stringify(profile));
  } catch { }
  return profile;
}

export function savePlayerName(rawName) {
  const clean = String(rawName || '')
    .replace(/[\r\n\t]+/g, ' ')
    .trim()
    .slice(0, 18);
  const profile = getPlayerProfile();
  profile.name = clean;
  try {
    localStorage.setItem(PLAYER_STORAGE_KEY, JSON.stringify(profile));
  } catch { }
  return profile;
}

export async function fetchTop10() {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/get_motris_top10_v5`, {
    method: 'GET',
    headers: {
      apikey: SUPABASE_PUBLISHABLE_KEY
    }
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  const rows = await res.json();
  return Array.isArray(rows) ? rows : [];
}

export async function submitPlayerScore({ score, stars, level, name }) {
  const cleanName = String(name || '').trim().slice(0, 18);
  if (!cleanName || score <= 0) return { skipped: true };

  const profile = savePlayerName(cleanName);
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/submit_motris_score_v5`, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_PUBLISHABLE_KEY,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      p_player_id: profile.id,
      p_name: profile.name,
      p_score: Math.max(0, Math.round(score)),
      p_stars: Math.max(0, Math.round(stars)),
      p_level: Math.max(1, Math.round(level))
    })
  });

  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  return { ok: true, profile };
}
