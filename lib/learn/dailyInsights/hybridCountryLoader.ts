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
  unique_100?: Record<string, TipTranslationEntry>;
}

const FIELDS: (keyof TipTranslationEntry)[] = [
  "title",
  "summary",
  "principle",
  "example",
  "actionItem",
];

const templateCache: Record<string, Promise<TipOverlayMap | null>> = {};

function fetchTemplates(dir: "templates" | "templates_266", loc: string): Promise<TipOverlayMap | null> {
  const key = `${dir}/${loc}`;
  if (!templateCache[key]) {
    templateCache[key] = fetch(`/daily-tips/${dir}/${loc}.json`)
      .then((res) => (res.ok ? (res.json() as Promise<TipOverlayMap>) : null))
      .catch(() => null);
  }
  return templateCache[key];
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
 * Supports Gold v2 (266 master templates w/ 120 factual vars + unique_100)
 * and Legacy v1 (336 master templates + unique_30), falling back to /{loc}.json.
 */
export async function fetchCountryDailyOverlay(
  countrySlug: string,
  loc: string,
): Promise<TipOverlayMap | null> {
  try {
    const profRes = await fetch(`/daily-tips/countries/${countrySlug}/profiles/${loc}.json`);
    if (profRes.ok) {
      const prof = (await profRes.json()) as CountryLocaleProfile;
      const vars = prof.vars || {};
      const isV2 = Boolean(prof.unique_100 && Object.keys(prof.unique_100).length >= 100);
      const tplCount = isV2 ? 266 : 336;
      const uniqCount = isV2 ? 100 : 30;
      const uniqueMap = (isV2 ? prof.unique_100 : prof.unique_30) || {};

      const tplMap = await fetchTemplates(isV2 ? "templates_266" : "templates", loc);
      if (tplMap) {
        const assembled: TipOverlayMap = {};
        for (let i = 1; i <= tplCount; i++) {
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
        for (let i = 1; i <= uniqCount; i++) {
          const uid = `u-${String(i).padStart(3, "0")}`;
          const cid = `${countrySlug}-l-${String(tplCount + i).padStart(3, "0")}`;
          const src = uniqueMap[uid];
          if (src) {
            assembled[cid] = src;
          }
        }
        if (Object.keys(assembled).length > 0) {
          return assembled;
        }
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
