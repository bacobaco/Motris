// Récupération des vraies définitions françaises via Wiktionnaire (avec infinitif pour les verbes conjugués)

const defCache = new Map();
const infCache = new Map();

function normalizeNoAccents(str) {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase();
}

function parseFrenchExtract(rawExtract, displayTitle, preferVerb = false) {
  if (!rawExtract) return null;

  // Exiger explicitement la section "== Français ==" pour ne pas prendre un mot anglais/étranger
  const frMatch = rawExtract.match(/==\s*Français\s*==([\s\S]*?)(?=\n==\s*[^=]|$)/i);
  if (!frMatch) return null;
  const section = frMatch[1];

  // Découper par sous-sections "=== ... ==="
  const subRegex = /===\s*([^=]+?)\s*===/g;
  const parts = [];
  let match;
  while ((match = subRegex.exec(section)) !== null) {
    parts.push({ title: match[1].trim(), index: match.index, end: subRegex.lastIndex });
  }

  const skipTitles = /^(étymologie|prononciation|anagrammes|voir aussi|références|synonymes|antonymes|dérivés|traductions|notes|citations|homophones|paronymes|vocabulaire|apparentés)/i;

  const candidates = [];
  for (let i = 0; i < parts.length; i++) {
    const pos = parts[i].title;
    if (skipTitles.test(pos)) continue;

    const bodyStart = parts[i].end;
    const bodyEnd = i + 1 < parts.length ? parts[i + 1].index : section.length;
    const body = section.slice(bodyStart, bodyEnd);

    const lines = body
      .split('\n')
      .map(l => l.trim())
      .filter(l => l.length > 0 && !l.startsWith('===='));

    // Filtrer la ligne d'en-tête phonétique / genre (ex: "parler \paʁ.le\ transitif ... (voir la conjugaison)")
    // tout en conservant les lignes utiles du type "Pluriel de X." ou "Féminin singulier de X."
    const defLines = lines.filter(l => {
      if (/\\[^\\]+\\/.test(l)) return false;
      const isFormRef = /^(pluriel|singulier|féminin|masculin)\b.*\b(?:de|d['’]|du)\s+/i.test(l);
      if (!isFormRef && /^(masculin|féminin|invariable|singulier|pluriel|transitif|intransitif)\b/i.test(l) && l.length < 60) return false;
      const firstWord = l.split(/\s+/)[0].replace(/[.,;:!?]/g, '');
      if (normalizeNoAccents(firstWord) === normalizeNoAccents(displayTitle) && l.length < 130 && !l.includes('.')) return false;
      return l.length > 8;
    });

    if (defLines.length > 0) {
      let text = defLines[0];
      if (text.length > 210) text = text.slice(0, 207).trimEnd() + '…';
      candidates.push({ title: displayTitle, pos, text });
    }
  }

  if (candidates.length === 0) return null;
  if (preferVerb) {
    const verbEntry = candidates.find(c => /^verbe\b/i.test(c.pos));
    if (verbEntry) return verbEntry;
    const nonProper = candidates.find(c => !/^nom propre\b/i.test(c.pos));
    return nonProper || null;
  }
  return candidates[0];
}

function extractInfinitive(pos, text, displayTitle) {
  const isVerbForm = /^forme de verbe/i.test(pos)
    || /(?:personne|participe|impératif|indicatif|subjonctif|conditionnel|passé simple|imparfait|futur)/i.test(text);
  if (!isVerbForm) return null;

  let m = text.match(/du\s+verbe\s+(?:pronominal\s+)?(?:se\s+|s['’])?«?\s*([a-zàâäéèêëîïôöùûüçœæ-]+)\s*»?/i);
  if (!m) {
    m = text.match(/(?:de|d['’])\s+(?:se\s+|s['’])?«?\s*([a-zàâäéèêëîïôöùûüçœæ-]+)\s*»?\s*\.?\s*$/i);
  }
  if (!m) return null;

  const inf = m[1].toLowerCase();
  if (!inf || inf === displayTitle.toLowerCase()) return null;
  return inf;
}

function extractBaseForm(pos, text, displayTitle) {
  if (!/^forme\s+d/i.test(pos) && !/^(pluriel|singulier|féminin|masculin)\b/i.test(text)) return null;
  const m = text.match(/(?:pluriel|singulier|féminin|masculin)[^.]*?\b(?:de|d['’]|du)\s+(?:l['’])?«?\s*([a-zàâäéèêëîïôöùûüçœæ-]+)\s*»?\s*\.?\s*$/i);
  if (!m) return null;
  const base = m[1].toLowerCase();
  if (!base || base === displayTitle.toLowerCase()) return null;
  return base;
}

async function queryExtractByTitle(title) {
  const url = `https://fr.wiktionary.org/w/api.php?action=query&prop=extracts&explaintext=1&titles=${encodeURIComponent(title)}&format=json&origin=*`;
  const res = await fetch(url);
  if (!res.ok) {
    if (res.status === 429 || res.status >= 500) {
      throw new Error(`HTTP_${res.status}`);
    }
    return null;
  }
  const data = await res.json();
  const pages = data?.query?.pages;
  if (!pages) return null;
  const page = Object.values(pages)[0];
  if (!page || page.missing !== undefined || !page.extract) return null;
  return { title: page.title, extract: page.extract };
}

async function findAccentedCandidates(upperWord, lowercaseOnly = false) {
  const lower = upperWord.toLowerCase();
  const url = `https://fr.wiktionary.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(lower)}&srlimit=12&format=json&origin=*`;
  const res = await fetch(url);
  if (!res.ok) return [];
  const data = await res.json();
  const items = data?.query?.search || [];

  const matches = [];
  for (const item of items) {
    const t = item.title;
    if (lowercaseOnly && t !== t.toLowerCase()) continue;
    if (normalizeNoAccents(t) === upperWord && t !== lower) {
      matches.push(t);
    }
  }
  matches.sort((a, b) => {
    const aLower = a === a.toLowerCase() ? 0 : 1;
    const bLower = b === b.toLowerCase() ? 0 : 1;
    return aLower - bLower;
  });
  return matches.slice(0, 4);
}

async function resolveInfinitiveDefinition(infinitive) {
  const key = infinitive.toLowerCase();
  if (infCache.has(key)) return infCache.get(key);

  const p = (async () => {
    const direct = await queryExtractByTitle(key);
    const parsed = direct ? parseFrenchExtract(direct.extract, direct.title, true) : null;
    if (parsed) return { title: parsed.title, text: parsed.text };

    const candidates = await findAccentedCandidates(normalizeNoAccents(key), true);
    for (const cand of candidates) {
      const page = await queryExtractByTitle(cand);
      const candParsed = page ? parseFrenchExtract(page.extract, page.title, true) : null;
      if (candParsed) return { title: candParsed.title, text: candParsed.text };
    }
    return null;
  })();

  infCache.set(key, p);
  return p;
}

async function lookupSingleFrenchForm(upperWord) {
  const direct = await queryExtractByTitle(upperWord.toLowerCase());
  const parsed = direct ? parseFrenchExtract(direct.extract, direct.title) : null;
  if (parsed) return parsed;

  const candidates = await findAccentedCandidates(upperWord);
  for (const cand of candidates) {
    const page = await queryExtractByTitle(cand);
    const candParsed = page ? parseFrenchExtract(page.extract, page.title) : null;
    if (candParsed) return candParsed;
  }
  return null;
}

export async function fetchDefinition(word) {
  const key = word.toUpperCase();
  if (defCache.has(key)) return defCache.get(key);

  const promise = (async () => {
    try {
      let parsed = await lookupSingleFrenchForm(key);

      // Repli au singulier si le pluriel n'a pas sa propre fiche (ex: STUDS → stud)
      if (!parsed && key.length >= 4) {
        const singulars = [];
        if (key.endsWith('AUX')) {
          singulars.push(key.slice(0, -3) + 'AL', key.slice(0, -3) + 'AIL');
        } else if (key.endsWith('S') || key.endsWith('X')) {
          singulars.push(key.slice(0, -1));
        }
        for (const sing of singulars) {
          const singParsed = await lookupSingleFrenchForm(sing);
          if (singParsed) {
            parsed = {
              title: key.toLowerCase(),
              pos: `Pluriel de ${singParsed.title}`,
              text: singParsed.text
            };
            break;
          }
        }
      }

      if (parsed) {
        const inf = extractInfinitive(parsed.pos, parsed.text, parsed.title);
        if (inf) {
          const infDef = await resolveInfinitiveDefinition(inf);
          if (infDef) {
            parsed.infinitive = infDef;
          }
        }
        return parsed;
      }

      return {
        title: key.toLowerCase(),
        pos: 'Wiktionnaire',
        text: 'Définition introuvable sur le Wiktionnaire pour cette forme.',
        missing: true
      };
    } catch {
      defCache.delete(key);
      return {
        title: key.toLowerCase(),
        pos: 'Hors ligne',
        text: 'Définition indisponible sans connexion internet.',
        offline: true
      };
    }
  })();

  defCache.set(key, promise);
  return promise;
}

function maskWordInDefinition(text, ...wordsToMask) {
  if (!text) return '';
  const targets = new Set(
    wordsToMask
      .filter(Boolean)
      .map(w => normalizeNoAccents(String(w)))
      .filter(w => w.length >= 3)
  );
  if (targets.size === 0) return text;

  return text.replace(/[A-Za-zÀ-ÖØ-öø-ÿœæŒÆ-]+/g, (token) => {
    if (targets.has(normalizeNoAccents(token))) {
      return '••••';
    }
    return token;
  });
}

export async function fetchHintDefinition(word) {
  const def = await fetchDefinition(word);
  if (!def || def.offline) {
    return { ok: false, offline: true };
  }
  if (def.missing) {
    return { ok: false, missing: true };
  }

  // Verbe conjugué → renvoyer uniquement la définition de l'infinitif
  if (def.infinitive?.text) {
    return {
      ok: true,
      pos: 'Verbe conjugué',
      text: maskWordInDefinition(def.infinitive.text, word, def.infinitive.title)
    };
  }

  // Forme de verbe sans infinitif résolu : éviter de révéler "3e personne du verbe X"
  if (/^forme de verbe/i.test(def.pos) || extractInfinitive(def.pos, def.text, def.title || word)) {
    return { ok: false, unresolvedForm: true };
  }

  // Forme fléchie (pluriel / féminin) : résoudre le lemme de base pour ne pas révéler le mot
  const baseWord = extractBaseForm(def.pos, def.text, def.title || word);
  if (baseWord) {
    try {
      const baseParsed = await lookupSingleFrenchForm(normalizeNoAccents(baseWord));
      if (baseParsed?.text && !/^forme\s+d/i.test(baseParsed.pos)) {
        return {
          ok: true,
          pos: baseParsed.pos || 'Forme dérivée',
          text: maskWordInDefinition(baseParsed.text, word, baseWord)
        };
      }
    } catch {
      return { ok: false, offline: true };
    }
    return { ok: false, unresolvedForm: true };
  }

  return {
    ok: true,
    pos: def.pos || 'Français',
    text: maskWordInDefinition(def.text, word)
  };
}
