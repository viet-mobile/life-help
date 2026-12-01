"use client";

import { useEffect, useMemo, useState } from "react";
import { useLocale } from "@/lib/i18n/LocaleContext";
import { localizedRoute } from "@/lib/i18n/localizedRoute";
import { locales, type Locale } from "@/messages/registry";
import roleModelLabels89 from "@/lib/region/roleModelLabels89.json";

type Person = { name: string; role: string; story: string };
type RoleModel = { code: string; country: string; country_en?: string; male: Person; female: Person };
type RoleModelResponse = { items: RoleModel[]; translatedCount: number; fallbackCount: number };
type LabelEntry = { pill: string; title: string };

const LABELS_MAP = roleModelLabels89 as Record<string, LabelEntry>;

export function RoleModelsCatalog() {
  const { locale, isBilingual, secondaryLocales, t } = useLocale();
  const [items, setItems] = useState<RoleModel[]>([]);
  const [secondaryMaps, setSecondaryMaps] = useState<Record<string, Record<string, RoleModel>>>({});
  const [fallbackCount, setFallbackCount] = useState(0);
  const [query, setQuery] = useState("");

  useEffect(() => {
    const requestedCountry = new URLSearchParams(window.location.search).get("country")?.toUpperCase();
    if (requestedCountry) setQuery(requestedCountry);
  }, []);

  const secondary = useMemo(
    () => (isBilingual ? secondaryLocales.filter((code) => code !== locale).slice(0, 3) : []),
    [isBilingual, secondaryLocales, locale],
  );

  useEffect(() => {
    let active = true;
    fetch(`/api/rolemodels?locale=${encodeURIComponent(locale)}`)
      .then((response) => (response.ok ? (response.json() as Promise<RoleModelResponse>) : Promise.reject(new Error("Role model data unavailable"))))
      .then((data) => {
        if (active) {
          setItems(data.items);
          setFallbackCount(data.fallbackCount);
        }
      })
      .catch(() => {
        if (active) setItems([]);
      });
    return () => {
      active = false;
    };
  }, [locale]);

  useEffect(() => {
    if (secondary.length === 0) {
      setSecondaryMaps({});
      return;
    }
    let active = true;
    Promise.all(
      secondary.map(async (secCode) => {
        try {
          const res = await fetch(`/api/rolemodels?locale=${encodeURIComponent(secCode)}`);
          if (!res.ok) return [secCode, {}] as const;
          const data = (await res.json()) as RoleModelResponse;
          const byCode: Record<string, RoleModel> = {};
          for (const entry of data.items) byCode[entry.code] = entry;
          return [secCode, byCode] as const;
        } catch {
          return [secCode, {}] as const;
        }
      }),
    ).then((entries) => {
      if (active) setSecondaryMaps(Object.fromEntries(entries));
    });
    return () => {
      active = false;
    };
  }, [secondary]);

  const visible = useMemo(() => {
    const q = query.trim().toLocaleLowerCase();
    if (!q) return items;
    return items.filter((item) => {
      const secCountries = secondary.map((secCode) => secondaryMaps[secCode]?.[item.code]?.country ?? "").join(" ");
      return `${item.code} ${item.country} ${item.country_en ?? ""} ${secCountries}`.toLocaleLowerCase().includes(q);
    });
  }, [items, query, secondary, secondaryMaps]);

  const homeHref = localizedRoute(
    "/",
    locale as Locale,
    secondary.filter((c): c is Locale => (locales as readonly string[]).includes(c)),
  );

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 text-slate-900">
      <div className="mx-auto max-w-6xl space-y-6">
        <header className="space-y-2">
          <a href={homeHref} className="text-sm font-bold text-blue-700 hover:underline">
            ← LIFE.HELP
          </a>
          <h1 className="text-2xl font-black sm:text-3xl">
            🌟 {LABELS_MAP[locale]?.title || "Role model stories from 190 countries"}
          </h1>
          {secondary.map((code) => {
            const secTitle = LABELS_MAP[code]?.title;
            if (!secTitle || secTitle === LABELS_MAP[locale]?.title) return null;
            return (
              <p key={code} className="text-base font-bold text-indigo-700">
                <span className="mr-1.5 rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] font-mono uppercase text-indigo-700">{code}</span>
                {secTitle}
              </p>
            );
          })}
          <p className="text-sm text-slate-600">
            {t("common.countries_count") !== "common.countries_count"
              ? t("common.countries_count")
              : locale === "ko"
                ? `${items.length}개 국가의 인물 이야기를 확인할 수 있습니다.`
                : `${items.length} countries`}
          </p>
          {fallbackCount > 0 && (
            <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
              {locale === "ko"
                ? `일부 국가의 번역 자료가 없어 한국어 원문 ${fallbackCount}개국 자료를 함께 표시합니다.`
                : `Fallback to Korean source for ${fallbackCount} countries.`}
            </p>
          )}
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={locale === "ko" ? "국가명 또는 국가 코드 검색 (예: KR, VN, US)" : "Search (KR, VN, US...)"}
            className="w-full max-w-md rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm shadow-2xs"
          />
        </header>

        {items.length === 0 ? (
          <p role="status" className="rounded-xl bg-white p-5">
            {locale === "ko" ? "이 언어의 롤모델 자료를 불러오지 못했습니다." : "Loading..."}
          </p>
        ) : (
          <section className="grid gap-4 md:grid-cols-2">
            {visible.map((item) => {
              const secCountryLabels = secondary
                .map((secCode) => {
                  const sc = secondaryMaps[secCode]?.[item.code]?.country;
                  return sc && sc !== item.country ? { code: secCode, country: sc } : null;
                })
                .filter((x): x is { code: string; country: string } => x !== null);

              return (
                <article key={item.code} id={`country-${item.code}`} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                  <div>
                    <h2 className="text-lg font-extrabold">
                      {item.country} <span className="font-mono text-sm text-slate-500">{item.code}</span>
                    </h2>
                    {secCountryLabels.length > 0 && (
                      <div className="mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5 text-sm font-semibold text-indigo-700">
                        {secCountryLabels.map((sc) => (
                          <span key={sc.code}>
                            {secCountryLabels.length > 1 && <span className="mr-1 font-mono text-[10px] uppercase text-slate-400">[{sc.code}]</span>}
                            {sc.country}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {([0, 1] as const).map((idx) => {
                    const person = idx === 0 ? item.male : item.female;
                    const secPeople = secondary
                      .map((secCode) => {
                        const secItem = secondaryMaps[secCode]?.[item.code];
                        const sp = secItem ? (idx === 0 ? secItem.male : secItem.female) : null;
                        return sp ? { code: secCode, person: sp } : null;
                      })
                      .filter((x): x is { code: string; person: Person } => x !== null);

                    return (
                      <div key={`${item.code}-${idx}`} className="rounded-xl bg-slate-50 p-3.5 space-y-2">
                        <div>
                          <h3 className="font-bold text-slate-900">
                            {person.name}
                            {secPeople.map(({ code, person: sp }) =>
                              sp.name && sp.name !== person.name ? (
                                <span key={code} className="ml-2 text-sm font-semibold text-indigo-700">
                                  · {sp.name}
                                </span>
                              ) : null,
                            )}
                          </h3>
                          <p className="text-sm font-semibold text-blue-800">{person.role}</p>
                          {secPeople.map(({ code, person: sp }) =>
                            sp.role && sp.role !== person.role ? (
                              <p key={code} className="text-xs font-medium text-indigo-600">
                                {secPeople.length > 1 && <span className="mr-1 font-mono uppercase">[{code}]</span>}
                                {sp.role}
                              </p>
                            ) : null,
                          )}
                        </div>

                        <p className="text-sm leading-6 text-slate-700">{person.story}</p>

                        {secPeople.map(({ code, person: sp }) =>
                          sp.story && sp.story !== person.story ? (
                            <p key={code} className="border-t border-slate-200/80 pt-2 text-xs leading-5 text-slate-500">
                              {secPeople.length > 1 && <span className="mr-1 font-mono font-bold uppercase text-indigo-600">[{code}]</span>}
                              {sp.story}
                            </p>
                          ) : null,
                        )}
                      </div>
                    );
                  })}
                </article>
              );
            })}
            {visible.length === 0 && (
              <p className="rounded-xl bg-white p-5">{locale === "ko" ? "검색 결과가 없습니다." : "No matching country."}</p>
            )}
          </section>
        )}
      </div>
    </main>
  );
}
