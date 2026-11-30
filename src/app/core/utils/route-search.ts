import type { RouteSummary } from '../models/route.model';

/** Minúsculas, sin tildes y con espacios simples. */
export function normalizeText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[–—]/g, '-')
    .replace(/\s+/g, ' ')
    .trim();
}

/** "88-A", "88 a" y "88a" se comparan igual. */
const compactCode = (text: string) => normalizeText(text).replace(/[^a-z0-9]/g, '');

/** Palabras que la gente escribe antes del número y que no ayudan a buscar. */
const FILLER = new Set(['ruta', 'rutas', 'la', 'el', 'de', 'del', 'no', 'num', 'numero', 'n']);
const BUS_WORDS = new Set(['bus', 'buses', 'autobus', 'autobuses']);
const MICRO_WORDS = new Set(['micro', 'micros', 'microbus', 'microbuses']);

interface ParsedQuery {
  type: RouteSummary['type'] | null;
  words: string[];
}

function parseQuery(query: string): ParsedQuery {
  let type: ParsedQuery['type'] = null;
  const words: string[] = [];
  for (const word of normalizeText(query).replace(/[#.,]/g, ' ').split(' ')) {
    if (!word || FILLER.has(word)) continue;
    if (BUS_WORDS.has(word)) type = 'BUS';
    else if (MICRO_WORDS.has(word)) type = 'MICROBUS';
    else words.push(word);
  }
  return { type, words };
}

/**
 * Busca rutas por número o por lugares del nombre. Acepta "Ruta 88", "ruta 88-a", "88a",
 * "micro 4", "bus 90 b" o "hospital". Devuelve primero las que coinciden por número.
 */
export function searchRoutes<R extends RouteSummary>(routes: R[], query: string): R[] {
  const { type, words } = parseQuery(query);
  if (words.length === 0 && !type) return normalizeText(query) ? [] : routes;

  const code = compactCode(words.join(''));
  const scored: { route: R; score: number; index: number }[] = [];
  routes.forEach((route, index) => {
    if (type && route.type !== type) return;
    if (words.length === 0) {
      scored.push({ route, score: 3, index });
      return;
    }
    const routeCode = compactCode(route.code);
    const name = normalizeText(route.name);
    let score = -1;
    if (code && routeCode === code) score = 0;
    else if (code && /^\d/.test(code) && routeCode.startsWith(code)) score = 1;
    else if (words.every((word) => name.includes(word) || routeCode === compactCode(word)))
      score = 2;
    if (score >= 0) scored.push({ route, score, index });
  });
  return scored.sort((a, b) => a.score - b.score || a.index - b.index).map((entry) => entry.route);
}
