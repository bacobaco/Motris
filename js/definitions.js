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
    const defLines = lines.filter(l => {
      if (/\\[^\\]+\\/.test(l)) return false;
      if (/^(masculin|féminin|invariable|singulier|pluriel|transitif|intransitif)\b/i.test(l) && l.length < 60) return false;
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
  }
  return candidates[0];
}

function extractInfinitive(pos, text, displayTitle) {
  const isVerbForm = /^forme de verbe/i.test(pos)
    || /(?:personne|participe|impératif|indicatif|subjonctif|conditionnel|passé simple|imparfait|futur)/i.test(text);
  if (!isVerbForm) return null;

  let m = text.match(/du\s+verbe\s+(?:se\s+|s['’])?([a-zàâäéèêëîïôöùûüçœæ-]+)/i);
  if (!m) {
    m = text.match(/(?:de|d['’])\s+(?:se\s+|s['’])?([a-zàâäéèêëîïôöùûüçœæ-]+)\s*\.?\s*$/i);
  }
  if (!m) return null;

  const inf = m[1].toLowerCase();
  if (!inf || inf === displayTitle.toLowerCase()) return null;
  return inf;
}

async function queryExtractByTitle(title) {
  const url = `https://fr.wiktionary.org/w/api.php?action=query&prop=extracts&explaintext=1&exchars=3500&titles=${encodeURIComponent(title)}&format=json&origin=*`;
  const res = await fetch(url);
  if (!res.ok) return null;
  const data = await res.json();
  const pages = data?.query?.pages;
  if (!pages) return null;
  const page = Object.values(pages)[0];
  if (!page || page.missing !== undefined || !page.extract) return null;
  return { title: page.title, extract: page.extract };
}

async function findAccentedCandidates(upperWord) {
  const lower = upperWord.toLowerCase();
  const url = `https://fr.wiktionary.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(lower)}&srlimit=12&format=json&origin=*`;
  const res = await fetch(url);
  if (!res.ok) return [];
  const data = await res.json();
  const items = data?.query?.search || [];

  const matches = [];
  for (const item of items) {
    const t = item.title;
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

    const candidates = await findAccentedCandidates(normalizeNoAccents(key));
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
        text: 'Définition introuvable sur le Wiktionnaire pour cette forme.'
      };
    } catch {
      return {
        title: key.toLowerCase(),
        pos: 'Hors ligne',
        text: 'Définition indisponible sans connexion internet.'
      };
    }
  })();

  defCache.set(key, promise);
  return promise;
}
