"use client";

import { useMemo, useState } from "react";
import { locales, type Locale } from "@/messages";
import { services } from "@/lib/services";
import { localizedRoute } from "@/lib/i18n/localizedRoute";
import { STUDY_SUBJECTS } from "@/lib/home/studyHosts";
import { roleModelCountryCodes, roleModelCountryNames } from "@/lib/region/roleModelCountries";

const TARGET_ORIGIN = "https://korea.life.help";

type LinkEntry = {
  id: string;
  label: string;
  kind: "service" | "information" | "shortcut";
  detailPath: string;
  requestPath?: string;
  host?: string;
  path?: string;
  subject?: string;
  grade?: string;
  semester?: number;
};

const GRADES = ["E1", "E2", "E3", "E4", "E5", "E6", "M1", "M2", "M3", "H1", "H2", "H3"];
const subjectHosts: Record<string, string> = { korean: "korean", english: "english", math: "math", physics: "physics", chemistry: "chem" };

const LINK_ENTRIES: LinkEntry[] = [
  ...services.map((service) => ({
    id: service.slug,
    label: service.slug,
    kind: "service" as const,
    detailPath: `/services/${service.slug}`,
    requestPath: `/request?service=${encodeURIComponent(service.slug)}`,
  })),
  { id: "visa-docs", label: "visa-docs", kind: "information", detailPath: "/visa" },
  { id: "header-service-request", label: "상단 서비스 신청", kind: "shortcut", detailPath: "/request" },
  { id: "emergency-request", label: "긴급 지원 신청", kind: "shortcut", detailPath: "/request" },
];

const LEARNING_ENTRIES: LinkEntry[] = [
  ...STUDY_SUBJECTS.flatMap((subject) => GRADES.flatMap((grade) => [1, 2].map((semester) => ({
    id: `curriculum-${subject}-${grade}-s${semester}`,
    label: `${subject.toUpperCase()} ${grade} · ${semester}학기`,
    kind: "information" as const,
    detailPath: "/learn",
    path: `/learn?grade=${grade}&semester=${semester}`,
    host: `${subjectHosts[subject]}.life.help`, subject, grade, semester,
  })))),
  ...STUDY_SUBJECTS.map((subject) => ({
    id: `thinking-${subject}`, label: `${subject.toUpperCase()} 사고력 문제`, kind: "information" as const,
    detailPath: "/think", host: `${subjectHosts[subject]}.life.help`, subject,
  })),
  { id: "korean-conversation", label: "한국어 회화 광장", kind: "information", detailPath: "/course/korean-situational", host: "korean.life.help", subject: "korean" },
  { id: "korean-standards", label: "한국어 표준어 규정", kind: "information", detailPath: "/standards", host: "korean.life.help", subject: "korean" },
];

const INSIGHT_ENTRIES: LinkEntry[] = [
  ...STUDY_SUBJECTS.map((subject) => ({ id: `insight-${subject}`, label: `${subject.toUpperCase()} 생활 도움 정보`, kind: "information" as const, detailPath: `/insights/${subject}` })),
  { id: "insight-life", label: "생활정보 전체", kind: "information", detailPath: "/insights/life" },
  ...roleModelCountryCodes.map((code) => ({ id: `life-country-${code}`, label: `생활정보 · ${code} ${roleModelCountryNames[code]}`, kind: "information" as const, detailPath: `/insights/life?country=${code}` })),
  ...roleModelCountryCodes.map((code) => ({ id: `rolemodel-${code}`, label: `롤모델 스토리 · ${code} ${roleModelCountryNames[code]}`, kind: "information" as const, detailPath: `/rolemodels?country=${code}` })),
];

function externalUrl(path: string): string {
  return `${TARGET_ORIGIN}${path}`;
}

export default function ServiceLinkAudit() {
  const [localeFilter, setLocaleFilter] = useState<"all" | Locale>("all");
  const [secondaryLocale, setSecondaryLocale] = useState<"" | Locale>("");
  const [serviceFilter, setServiceFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState<"all" | "service" | "learning" | "information">("all");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);

  const rows = useMemo(() => {
    const selectedLocales = localeFilter === "all" ? locales : [localeFilter];
    const entries = categoryFilter === "service" ? LINK_ENTRIES : categoryFilter === "learning" ? LEARNING_ENTRIES : categoryFilter === "information" ? INSIGHT_ENTRIES : [...LINK_ENTRIES, ...LEARNING_ENTRIES, ...INSIGHT_ENTRIES];
    return selectedLocales.flatMap((locale) => entries
      .filter((entry) => serviceFilter === "all" || serviceFilter === entry.id)
      .map((entry) => {
        const secondary = secondaryLocale && secondaryLocale !== locale ? [secondaryLocale] : [];
        const detailPath = localizedRoute(entry.path ?? entry.detailPath, locale, secondary);
        const requestPath = entry.requestPath ? localizedRoute(entry.requestPath, locale, secondary) : null;
        const origin = entry.host ? `https://${entry.host}` : TARGET_ORIGIN;
        return { locale, entry, detailUrl: `${origin}${detailPath}`, requestUrl: requestPath ? externalUrl(requestPath) : null };
      }));
  }, [localeFilter, secondaryLocale, serviceFilter, categoryFilter]);

  const filteredRows = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return rows;
    return rows.filter(({ locale, entry, detailUrl, requestUrl }) =>
      `${locale} ${entry.id} ${entry.label} ${detailUrl} ${requestUrl || ""}`.toLowerCase().includes(normalized),
    );
  }, [query, rows]);
  const pageSize = 100;
  const visibleRows = filteredRows.slice(page * pageSize, (page + 1) * pageSize);

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-900 px-4 py-5 sm:px-8">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          <div>
            <a href="/admin" className="text-sm font-bold text-cyan-300 hover:text-white">← 관리자 대시보드</a>
            <h1 className="mt-2 text-xl font-black sm:text-2xl">🌐 서비스 링크 검사</h1>
            <p className="mt-1 text-sm text-slate-400">{locales.length}개 언어 · 서비스·학습·생활정보·190개국 롤모델 링크 검사</p>
          </div>
          <span className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-mono text-slate-300">korea.life.help</span>
        </div>
      </header>

      <section className="mx-auto max-w-7xl space-y-4 p-4 sm:p-8">
        <div className="grid gap-3 rounded-2xl border border-slate-800 bg-slate-900 p-4 md:grid-cols-4">
          <label className="grid gap-1 text-xs font-bold text-slate-400">
            주 언어
            <select value={localeFilter} onChange={(event) => setLocaleFilter(event.target.value as "all" | Locale)} className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white">
              <option value="all">전체 언어 ({locales.length})</option>
              {locales.map((locale) => <option key={locale} value={locale}>{locale}</option>)}
            </select>
          </label>
          <label className="grid gap-1 text-xs font-bold text-slate-400">
            병기 언어
            <select value={secondaryLocale} onChange={(event) => setSecondaryLocale(event.target.value as "" | Locale)} className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white">
              <option value="">없음</option>
              {locales.map((locale) => <option key={locale} value={locale}>{locale}</option>)}
            </select>
          </label>
          <label className="grid gap-1 text-xs font-bold text-slate-400">
            링크 분류
            <select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value as "all" | "service" | "learning" | "information")} className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white">
              <option value="all">전체 링크</option><option value="service">서비스 링크</option><option value="learning">학습 과정 링크</option><option value="information">생활정보·롤모델</option>
            </select>
          </label>
          <label className="grid gap-1 text-xs font-bold text-slate-400">
            항목
            <select value={serviceFilter} onChange={(event) => setServiceFilter(event.target.value)} className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white">
              <option value="all">모든 항목</option>
              {[...LINK_ENTRIES, ...LEARNING_ENTRIES, ...INSIGHT_ENTRIES].map((entry) => <option key={entry.id} value={entry.id}>{entry.label}</option>)}
            </select>
          </label>
          <label className="grid gap-1 text-xs font-bold text-slate-400">
            링크 검색
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="언어 코드, 서비스, URL" className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder:text-slate-600" />
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <p className="text-slate-300">총 <strong className="text-white">{filteredRows.length}</strong>개 링크 조합 · {filteredRows.length ? page + 1 : 0}/{Math.max(1, Math.ceil(filteredRows.length / pageSize))}쪽</p>
          <div className="flex gap-2"><button disabled={page === 0} onClick={() => setPage((value) => Math.max(0, value - 1))} className="rounded border border-slate-700 px-3 py-1 disabled:opacity-40">이전</button><button disabled={(page + 1) * pageSize >= filteredRows.length} onClick={() => setPage((value) => value + 1)} className="rounded border border-slate-700 px-3 py-1 disabled:opacity-40">다음</button></div>
          <p className="text-xs text-slate-500">링크를 열면 검사 대상 서비스로 이동합니다.</p>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900">
          <table className="min-w-[1000px] w-full text-left text-sm">
            <thead className="sticky top-0 bg-slate-800 text-xs uppercase text-slate-300">
              <tr>
                <th className="px-3 py-3">언어</th>
                <th className="px-3 py-3">서비스/버튼</th>
                <th className="px-3 py-3">종류</th>
                <th className="px-3 py-3">상세/메인 링크</th>
                <th className="px-3 py-3">신청 링크</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {visibleRows.map(({ locale, entry, detailUrl, requestUrl }) => (
                <tr key={`${locale}-${entry.id}`} className="hover:bg-slate-800/60">
                  <td className="px-3 py-3 font-mono font-bold text-cyan-200">{locale}{secondaryLocale && secondaryLocale !== locale ? ` + ${secondaryLocale}` : ""}</td>
                  <td className="px-3 py-3 font-semibold text-white">{entry.label}</td>
                  <td className="px-3 py-3 text-slate-400">{entry.kind === "information" ? "정보 페이지" : entry.kind === "shortcut" ? "바로가기" : "서비스"}</td>
                  <td className="max-w-[28rem] px-3 py-3"><a href={detailUrl} target="_blank" rel="noreferrer" className="break-all font-mono text-xs text-blue-300 underline decoration-blue-500/40 underline-offset-2 hover:text-white">{detailUrl}</a></td>
                  <td className="max-w-[28rem] px-3 py-3">{requestUrl ? <a href={requestUrl} target="_blank" rel="noreferrer" className="break-all font-mono text-xs text-emerald-300 underline decoration-emerald-500/40 underline-offset-2 hover:text-white">{requestUrl}</a> : <span className="text-slate-600">해당 없음</span>}</td>
                </tr>
              ))}
              {filteredRows.length === 0 && <tr><td colSpan={5} className="px-4 py-10 text-center text-slate-500">검색 결과가 없습니다.</td></tr>}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-slate-500">학습 링크는 과목별 사이트의 해당 학년·학기 학습 경로로 연결되며, 사고력 문제는 과목별 사고력 허브로 이동합니다. 병기 언어는 경로에서 주 언어 뒤에 선택한 코드로 표시됩니다.</p>
      </section>
    </main>
  );
}
