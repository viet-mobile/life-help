export type TipTranslationEntry = {
  title?: string;
  summary?: string;
  principle?: string;
  example?: string;
  actionItem?: string;
};

export type TipOverlayMap = Record<string, TipTranslationEntry>;

interface CountryLocaleProfile {
  vars?: Record<string, string>;
  unique_30?: Record<string, TipTranslationEntry>;
}

const FIELDS: (keyof TipTranslationEntry)[] = [
  "title",
  "summary",
  "principle",
  "example",
  "actionItem",
];

const templateCache: Record<string, Promise<TipOverlayMap | null>> = {};

function fetchTemplates(loc: string): Promise<TipOverlayMap | null> {
  if (!templateCache[loc]) {
    templateCache[loc] = fetch(`/daily-tips/templates/${loc}.json`)
      .then((res) => (res.ok ? (res.json() as Promise<TipOverlayMap>) : null))
      .catch(() => null);
  }
  return templateCache[loc];
}

function substituteVars(text: string, vars: Record<string, string>): string {
  let out = text;
  for (const [k, v] of Object.entries(vars)) {
    out = out.split(`{${k}}`).join(v);
  }
  return out;
}

/**
 * Loads localized 366-item overlay for a country portal.
 * Prefers hybrid assembly (master templates + country profile) so all 190 countries
 * share the 88-language master template bank without 190x file duplication,
 * falling back to legacy per-country /{loc}.json when hybrid profile is absent.
 */
export async function fetchCountryDailyOverlay(
  countrySlug: string,
  loc: string,
): Promise<TipOverlayMap | null> {
  try {
    const [profRes, tplMap] = await Promise.all([
      fetch(`/daily-tips/countries/${countrySlug}/profiles/${loc}.json`),
      fetchTemplates(loc),
    ]);

    if (profRes.ok && tplMap) {
      const prof = (await profRes.json()) as CountryLocaleProfile;
      const vars = prof.vars || {};
      const uniqueMap = prof.unique_30 || {};
      const assembled: TipOverlayMap = {};

      for (let i = 1; i <= 336; i++) {
        const tid = `tpl-${String(i).padStart(3, "0")}`;
        const cid = `${countrySlug}-l-${String(i).padStart(3, "0")}`;
        const src = tplMap[tid];
        if (!src) continue;
        const item: TipTranslationEntry = {};
        for (const f of FIELDS) {
          const val = src[f];
          if (typeof val === "string") {
            item[f] = substituteVars(val, vars);
          }
        }
        assembled[cid] = item;
      }

      for (let i = 1; i <= 30; i++) {
        const uid = `u-${String(i).padStart(3, "0")}`;
        const cid = `${countrySlug}-l-${String(336 + i).padStart(3, "0")}`;
        const src = uniqueMap[uid];
        if (src) {
          assembled[cid] = src;
        }
      }

      if (Object.keys(assembled).length > 0) {
        return assembled;
      }
    }
  } catch {
    // Fall back to legacy static file below
  }

  try {
    const legacyRes = await fetch(`/daily-tips/countries/${countrySlug}/${loc}.json`);
    if (!legacyRes.ok) return null;
    const data = (await legacyRes.json()) as unknown;
    if (data && typeof data === "object" && !Array.isArray(data)) {
      return data as TipOverlayMap;
    }
  } catch {
    return null;
  }
  return null;
}
