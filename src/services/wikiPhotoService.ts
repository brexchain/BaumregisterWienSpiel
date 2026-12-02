import { WikiMediaResult } from '../types/vienna';

const wikiCache = new Map<string, WikiMediaResult>();

async function queryWikiSummary(
  lang: 'de' | 'en',
  title: string
): Promise<WikiMediaResult | null> {
  const cleanTitle = title.trim().replace(/\s+/g, '_');
  if (!cleanTitle) return null;
  const endpoint = `https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(
    cleanTitle
  )}`;
  try {
    const res = await fetch(endpoint, {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (data.type === 'disambiguation') return null;
    return {
      title: data.title || title,
      thumbnailUrl: data.thumbnail?.source || null,
      originalUrl: data.originalimage?.source || null,
      extract: data.extract || null,
      wikiUrl: data.content_urls?.desktop?.page || null,
      lang,
    };
  } catch {
    return null;
  }
}

export async function fetchTreeWikiMedia(
  latinName: string,
  germanName: string,
  genus: string
): Promise<WikiMediaResult> {
  const cacheKey = `${latinName.toLowerCase()}|${genus}`;
  const cached = wikiCache.get(cacheKey);
  if (cached) return cached;

  // Build candidate titles: exact binomial -> German name -> genus
  const binomial = latinName
    .replace(/\b(var\.|subsp\.|cv\.|spec\.|x|×)\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .slice(0, 2)
    .join(' ');

  const candidates: Array<{ lang: 'de' | 'en'; title: string }> = [];
  if (binomial) {
    candidates.push({ lang: 'en', title: binomial });
    candidates.push({ lang: 'de', title: binomial });
  }
  if (germanName && germanName !== latinName) {
    candidates.push({ lang: 'de', title: germanName });
  }
  if (genus && genus !== 'unknown') {
    const capGenus = genus.charAt(0).toUpperCase() + genus.slice(1);
    candidates.push({ lang: 'en', title: capGenus });
    candidates.push({ lang: 'de', title: capGenus });
  }

  let bestWithoutImage: WikiMediaResult | null = null;
  for (const c of candidates) {
    const result = await queryWikiSummary(c.lang, c.title);
    if (result) {
      if (result.thumbnailUrl) {
        wikiCache.set(cacheKey, result);
        return result;
      }
      if (!bestWithoutImage) bestWithoutImage = result;
    }
  }

  const finalResult: WikiMediaResult = bestWithoutImage ?? {
    title: latinName,
    thumbnailUrl: null,
    originalUrl: null,
    extract: null,
    wikiUrl: null,
    lang: 'fallback',
  };
  wikiCache.set(cacheKey, finalResult);
  return finalResult;
}

export async function fetchLandmarkWikiMedia(
  name: string,
  queryHint?: string
): Promise<WikiMediaResult> {
  const cleanName = name.trim();
  const cacheKey = `landmark|${cleanName.toLowerCase()}|${(queryHint || '').toLowerCase()}`;
  const cached = wikiCache.get(cacheKey);
  if (cached) return cached;

  const candidates: Array<{ lang: 'de' | 'en'; title: string }> = [];
  if (queryHint && queryHint.trim()) {
    candidates.push({ lang: 'de', title: queryHint.trim() });
    candidates.push({ lang: 'en', title: queryHint.trim() });
  }
  if (cleanName) {
    candidates.push({ lang: 'de', title: cleanName });
    candidates.push({ lang: 'en', title: cleanName });
  }

  let bestWithoutImage: WikiMediaResult | null = null;
  for (const c of candidates) {
    const result = await queryWikiSummary(c.lang, c.title);
    if (result) {
      if (result.thumbnailUrl) {
        wikiCache.set(cacheKey, result);
        return result;
      }
      if (!bestWithoutImage) bestWithoutImage = result;
    }
  }

  const fallback: WikiMediaResult = bestWithoutImage ?? {
    title: cleanName,
    thumbnailUrl: null,
    originalUrl: null,
    extract: null,
    wikiUrl: null,
    lang: 'fallback',
  };
  wikiCache.set(cacheKey, fallback);
  return fallback;
}

