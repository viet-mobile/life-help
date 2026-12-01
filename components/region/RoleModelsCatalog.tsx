"use client";

import { useEffect, useMemo, useState } from "react";
import { useLocale } from "@/lib/i18n/LocaleContext";
import roleModelLabels89 from "@/lib/region/roleModelLabels89.json";

type Person = { name: string; role: string; story: string };
type RoleModel = { code: string; country: string; country_en?: string; male: Person; female: Person };
type RoleModelResponse = { items: RoleModel[]; translatedCount: number; fallbackCount: number };

export function RoleModelsCatalog() {
  const { locale, isBilingual, secondaryLocales } = useLocale();
  const [items, setItems] = useState<RoleModel[]>([]);
  const [fallbackCount, setFallbackCount] = useState(0);
  const [query, setQuery] = useState("");

  useEffect(() => {
    const requestedCountry = new URLSearchParams(window.location.search).get("country")?.toUpperCase();
    if (requestedCountry) setQuery(requestedCountry);
  }, []);

  useEffect(() => {
    let active = true;
    fetch(`/api/rolemodels?locale=${encodeURIComponent(locale)}`)
      .then((response) => response.ok ? response.json() as Promise<RoleModelResponse> : Promise.reject(new Error("Role model data unavailable")))
      .then((data) => { if (active) { setItems(data.items); setFallbackCount(data.fallbackCount); } })
      .catch(() => { if (active) setItems([]); });
    return () => { active = false; };
  }, [locale]);

  const visible = useMemo(() => {
    const q = query.trim().toLocaleLowerCase();
    return q ? items.filter((item) => `${item.code} ${item.country} ${item.country_en ?? ""}`.toLocaleLowerCase().includes(q)) : items;
  }, [items, query]);
  const secondary = isBilingual ? secondaryLocales.filter((code) => code !== locale).slice(0, 2) : [];

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 text-slate-900">
      <div className="mx-auto max-w-6xl space-y-6">
        <header className="space-y-2">
          <a href={locale === "ko" ? "/" : `/${locale}`} className="text-sm font-bold text-blue-700">← LIFE.HELP</a>
          <h1 className="text-2xl font-black sm:text-3xl">🌟 {(roleModelLabels89 as Record<string, { pill: string; title: string }>)[locale]?.title || "Role model stories from 190 countries"}</h1>
          {secondary.map((code) => <p key={code} className="text-sm text-slate-500">{code} · {locale === "ko" ? "각 나라의 인물과 이야기" : "Stories and profiles from each country"}</p>)}
          <p className="text-sm text-slate-600">{locale === "ko" ? `${items.length}개 국가의 인물 이야기를 확인할 수 있습니다.` : `Browse stories and profiles from ${items.length} countries.`}</p>
          {fallbackCount > 0 && <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">{locale === "ko" ? `일부 국가의 번역 자료가 없어 한국어 원문 ${fallbackCount}개국 자료를 함께 표시합니다.` : `Some country stories are not translated yet; showing the Korean source for ${fallbackCount} countries.`}</p>}
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={locale === "ko" ? "국가명 또는 국가 코드 검색" : "Search country or country code"} className="w-full max-w-md rounded-xl border border-slate-300 bg-white px-3 py-2" />
        </header>
        {items.length === 0 ? <p role="status" className="rounded-xl bg-white p-5">{locale === "ko" ? "이 언어의 롤모델 자료를 불러오지 못했습니다." : "Could not load role model stories for this language."}</p> : (
          <section className="grid gap-4 md:grid-cols-2">
            {visible.map((item) => (
              <article key={item.code} id={`country-${item.code}`} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <h2 className="text-lg font-extrabold">{item.country} <span className="font-mono text-sm text-slate-500">{item.code}</span></h2>
                {[item.male, item.female].map((person, index) => (
                  <div key={`${item.code}-${index}`} className="rounded-xl bg-slate-50 p-3">
                    <h3 className="font-bold">{person.name}</h3>
                    <p className="text-sm font-semibold text-blue-800">{person.role}</p>
                    <p className="mt-1 text-sm leading-6 text-slate-700">{person.story}</p>
                  </div>
                ))}
              </article>
            ))}
            {visible.length === 0 && <p className="rounded-xl bg-white p-5">{locale === "ko" ? "검색 결과가 없습니다." : "No matching country."}</p>}
          </section>
        )}
      </div>
    </main>
  );
}
