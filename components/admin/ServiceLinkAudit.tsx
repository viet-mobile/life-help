"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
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

type LinkCheckResult = { url: string; status: number; ok: boolean; error?: string };

type TranslationSource = "messages" | "learn" | "standards" | "standards-ui" | "daily-tips";
type TranslationEntry = { key: string; value: string; en: string; ko: string; suspect: boolean };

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
  { id: "header-service-request", label: "header-service-request (상단 서비스 신청)", kind: "shortcut", detailPath: "/request", requestPath: "/request" },
  { id: "emergency-request", label: "emergency-request (긴급 지원 신청)", kind: "shortcut", detailPath: "/request", requestPath: "/request" },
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
  { id: "korean-conversation", label: "한국어 회화 광장", kind: "information", detailPath: "/learn", host: "korean.life.help", subject: "korean" },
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
  const [activeTab, setActiveTab] = useState<"matrix" | "translations">("matrix");

  // Matrix tab state
  const [localeFilter, setLocaleFilter] = useState<"all" | Locale>("all");
  const [secondaryLocale, setSecondaryLocale] = useState<"" | Locale>("");
  const [serviceFilter, setServiceFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState<"korea-matrix" | "all" | "learning" | "information">("korea-matrix");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const [checkingLinks, setCheckingLinks] = useState(false);
  const [linkStatusMap, setLinkStatusMap] = useState<Record<string, LinkCheckResult>>({});

  // Translations editor tab state
  const [editLocale, setEditLocale] = useState<Locale>("gu");
  const [editSource, setEditSource] = useState<TranslationSource>("messages");
  const [editQuery, setEditQuery] = useState("");
  const [onlySuspect, setOnlySuspect] = useState(false);
  const [transLoading, setTransLoading] = useState(false);
  const [transEntries, setTransEntries] = useState<TranslationEntry[]>([]);
  const [transStats, setTransStats] = useState<{ totalKeys: number; matchedCount: number; suspectCount: number }>({ totalKeys: 0, matchedCount: 0, suspectCount: 0 });
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [savingTrans, setSavingTrans] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  const rows = useMemo(() => {
    const selectedLocales = localeFilter === "all" ? locales : [localeFilter];
    const entries =
      categoryFilter === "korea-matrix"
        ? LINK_ENTRIES
        : categoryFilter === "learning"
        ? LEARNING_ENTRIES
        : categoryFilter === "information"
        ? INSIGHT_ENTRIES
        : [...LINK_ENTRIES, ...LEARNING_ENTRIES, ...INSIGHT_ENTRIES];
    return selectedLocales.flatMap((locale) => entries
      .filter((entry) => serviceFilter === "all" || serviceFilter === entry.id)
      .map((entry) => {
        const secondary = secondaryLocale && secondaryLocale !== locale ? [secondaryLocale] : [];
        const detailPath = localizedRoute(entry.path ?? entry.detailPath, locale, secondary);
        const requestPath = entry.requestPath ? localizedRoute(entry.requestPath, locale, secondary) : null;
        const bilingualTemplateDetail = localizedRoute(entry.path ?? entry.detailPath, locale, ["{secondary}" as Locale]).replace("%7Bsecondary%7D", "{secondary}");
        const bilingualTemplateReq = entry.requestPath
          ? localizedRoute(entry.requestPath, locale, ["{secondary}" as Locale]).replace("%7Bsecondary%7D", "{secondary}")
          : null;
        const origin = entry.host ? `https://${entry.host}` : TARGET_ORIGIN;
        return {
          locale,
          entry,
          detailUrl: `${origin}${detailPath}`,
          requestUrl: requestPath ? externalUrl(requestPath) : null,
          bilingualDetailTemplate: `${origin}${bilingualTemplateDetail}`,
          bilingualReqTemplate: bilingualTemplateReq ? externalUrl(bilingualTemplateReq) : null,
        };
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

  const runVisibleLinkCheck = async () => {
    const urls = Array.from(new Set(visibleRows.slice(0, 25).map((r) => r.detailUrl)));
    if (urls.length === 0) return;
    setCheckingLinks(true);
    try {
      const res = await fetch("/api/admin/link-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ urls }),
      });
      if (res.ok) {
        const data = (await res.json()) as { results?: LinkCheckResult[] };
        const next: Record<string, LinkCheckResult> = {};
        for (const r of data.results || []) next[r.url] = r;
        setLinkStatusMap((prev) => ({ ...prev, ...next }));
      }
    } finally {
      setCheckingLinks(false);
    }
  };

  const loadTranslations = useCallback(async () => {
    setTransLoading(true);
    setSaveMessage(null);
    try {
      const params = new URLSearchParams({
        locale: editLocale,
        source: editSource,
        q: editQuery,
        untranslated: onlySuspect ? "1" : "0",
        limit: "150",
      });
      const res = await fetch(`/api/admin/translations?${params.toString()}`);
      if (res.ok) {
        const data = (await res.json()) as {
          totalKeys: number;
          matchedCount: number;
          suspectCount: number;
          entries: TranslationEntry[];
        };
        setTransEntries(data.entries || []);
        setTransStats({ totalKeys: data.totalKeys, matchedCount: data.matchedCount, suspectCount: data.suspectCount });
        setDrafts({});
      } else {
        setSaveMessage("번역 데이터를 불러오지 못했습니다.");
      }
    } catch {
      setSaveMessage("네트워크 오류가 발생했습니다.");
    } finally {
      setTransLoading(false);
    }
  }, [editLocale, editSource, editQuery, onlySuspect]);

  useEffect(() => {
    if (activeTab === "translations") {
      void loadTranslations();
    }
  }, [activeTab, loadTranslations]);

  const handleSaveTranslations = async () => {
    const dirtyEntries = Object.entries(drafts);
    if (dirtyEntries.length === 0) return;
    setSavingTrans(true);
    setSaveMessage(null);
    try {
      const res = await fetch("/api/admin/translations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locale: editLocale, source: editSource, updates: drafts }),
      });
      const data = (await res.json()) as { ok?: boolean; updatedCount?: number; error?: string; readonlyRuntime?: boolean; patch?: unknown };
      if (res.ok && data.ok) {
        setSaveMessage(`✅ ${data.updatedCount}개 항목을 저장했습니다 (${editLocale} / ${editSource}).`);
        setDrafts({});
        void loadTranslations();
      } else if (data.readonlyRuntime && data.patch) {
        const blob = new Blob([JSON.stringify(data.patch, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `patch-${editSource}-${editLocale}.json`;
        a.click();
        URL.revokeObjectURL(url);
        setSaveMessage("⚠️ 프로덕션 워커는 읽기 전용 파일시스템이므로 수정 패치 JSON을 다운로드했습니다.");
      } else {
        setSaveMessage(`❌ 저장 실패: ${data.error || "Unknown error"}`);
      }
    } catch {
      setSaveMessage("❌ 저장 중 오류가 발생했습니다.");
    } finally {
      setSavingTrans(false);
    }
  };

  const dirtyCount = Object.keys(drafts).length;

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-900 px-4 py-5 sm:px-8">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          <div>
            <a href="/admin" className="text-sm font-bold text-cyan-300 hover:text-white">← 관리자 대시보드</a>
            <h1 className="mt-2 text-xl font-black sm:text-2xl">🇰🇷 Korea Portal Link Matrix &amp; 다국어 검수·수정</h1>
            <p className="mt-1 text-sm text-slate-400">{locales.length}개 공식 언어 · Korea Portal Link Matrix(13종) · 학습/생활정보/롤모델 링크 점검 및 언어별 번역 직접 수정</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab("matrix")}
              className={`rounded-lg px-3.5 py-2 text-xs font-bold transition ${activeTab === "matrix" ? "bg-cyan-600 text-white" : "border border-slate-700 bg-slate-950 text-slate-300 hover:bg-slate-800"}`}
            >
              🔗 Korea Portal Link Matrix
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("translations")}
              className={`rounded-lg px-3.5 py-2 text-xs font-bold transition ${activeTab === "translations" ? "bg-indigo-600 text-white" : "border border-slate-700 bg-slate-950 text-slate-300 hover:bg-slate-800"}`}
            >
              ✏️ 언어별 번역 검수·수정
            </button>
          </div>
        </div>
      </header>

      {activeTab === "matrix" ? (
        <section className="mx-auto max-w-7xl space-y-4 p-4 sm:p-8">
          <div className="grid gap-3 rounded-2xl border border-slate-800 bg-slate-900 p-4 md:grid-cols-5">
            <label className="grid gap-1 text-xs font-bold text-slate-400">
              주 언어
              <select value={localeFilter} onChange={(event) => { setLocaleFilter(event.target.value as "all" | Locale); setPage(0); }} className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white">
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
              <select value={categoryFilter} onChange={(event) => { setCategoryFilter(event.target.value as "korea-matrix" | "all" | "learning" | "information"); setPage(0); }} className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white">
                <option value="korea-matrix">Korea Portal Link Matrix (13종)</option>
                <option value="learning">학습 과정 링크</option>
                <option value="information">생활정보·롤모델</option>
                <option value="all">전체 링크 통합</option>
              </select>
            </label>
            <label className="grid gap-1 text-xs font-bold text-slate-400">
              항목
              <select value={serviceFilter} onChange={(event) => { setServiceFilter(event.target.value); setPage(0); }} className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white">
                <option value="all">모든 항목</option>
                {[...LINK_ENTRIES, ...LEARNING_ENTRIES, ...INSIGHT_ENTRIES].map((entry) => <option key={entry.id} value={entry.id}>{entry.label}</option>)}
              </select>
            </label>
            <label className="grid gap-1 text-xs font-bold text-slate-400">
              링크 검색
              <input value={query} onChange={(event) => { setQuery(event.target.value); setPage(0); }} placeholder="언어 코드, 서비스, URL" className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder:text-slate-600" />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <p className="text-slate-300">총 <strong className="text-white">{filteredRows.length}</strong>개 링크 조합 · {filteredRows.length ? page + 1 : 0}/{Math.max(1, Math.ceil(filteredRows.length / pageSize))}쪽</p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={checkingLinks || visibleRows.length === 0}
                onClick={runVisibleLinkCheck}
                className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-600 disabled:opacity-40"
              >
                {checkingLinks ? "점검 중..." : "🔍 상위 25개 링크 상태 점검"}
              </button>
              <button disabled={page === 0} onClick={() => setPage((value) => Math.max(0, value - 1))} className="rounded border border-slate-700 px-3 py-1 disabled:opacity-40">이전</button>
              <button disabled={(page + 1) * pageSize >= filteredRows.length} onClick={() => setPage((value) => value + 1)} className="rounded border border-slate-700 px-3 py-1 disabled:opacity-40">다음</button>
            </div>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900">
            <table className="min-w-[1100px] w-full text-left text-sm">
              <thead className="sticky top-0 bg-slate-800 text-xs uppercase text-slate-300">
                <tr>
                  <th className="px-3 py-3">언어</th>
                  <th className="px-3 py-3">버튼/서비스</th>
                  <th className="px-3 py-3">종류</th>
                  <th className="px-3 py-3">메인/상세 URL</th>
                  <th className="px-3 py-3">신청 URL</th>
                  <th className="px-3 py-3">병기 템플릿</th>
                  <th className="px-3 py-3">상태 / 검수</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {visibleRows.map(({ locale, entry, detailUrl, requestUrl, bilingualDetailTemplate }) => {
                  const status = linkStatusMap[detailUrl];
                  return (
                    <tr key={`${locale}-${entry.id}`} className="hover:bg-slate-800/60">
                      <td className="px-3 py-3 font-mono font-bold text-cyan-200">{locale}{secondaryLocale && secondaryLocale !== locale ? ` + ${secondaryLocale}` : ""}</td>
                      <td className="px-3 py-3 font-semibold text-white">{entry.label}</td>
                      <td className="px-3 py-3 text-slate-400">{entry.kind === "information" ? "정보" : entry.kind === "shortcut" ? "전역 신청" : "서비스"}</td>
                      <td className="max-w-[20rem] px-3 py-3"><a href={detailUrl} target="_blank" rel="noreferrer" className="break-all font-mono text-xs text-blue-300 underline decoration-blue-500/40 underline-offset-2 hover:text-white">{detailUrl}</a></td>
                      <td className="max-w-[20rem] px-3 py-3">{requestUrl ? <a href={requestUrl} target="_blank" rel="noreferrer" className="break-all font-mono text-xs text-emerald-300 underline decoration-emerald-500/40 underline-offset-2 hover:text-white">{requestUrl}</a> : <span className="text-slate-600">—</span>}</td>
                      <td className="max-w-[20rem] px-3 py-3 font-mono text-[11px] text-slate-400 break-all">{bilingualDetailTemplate}</td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          {status && (
                            <span className={`rounded px-1.5 py-0.5 text-[11px] font-bold ${status.ok ? "bg-emerald-950 text-emerald-300 border border-emerald-700" : "bg-rose-950 text-rose-300 border border-rose-700"}`}>
                              {status.status || "ERR"}
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => { setEditLocale(locale); setActiveTab("translations"); }}
                            className="rounded border border-indigo-700 bg-indigo-950/60 px-2 py-1 text-[11px] font-bold text-indigo-200 hover:bg-indigo-800"
                          >
                            번역 수정
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filteredRows.length === 0 && <tr><td colSpan={7} className="px-4 py-10 text-center text-slate-500">검색 결과가 없습니다.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        <section className="mx-auto max-w-7xl space-y-4 p-4 sm:p-8">
          <div className="grid gap-3 rounded-2xl border border-slate-800 bg-slate-900 p-4 md:grid-cols-4">
            <label className="grid gap-1 text-xs font-bold text-slate-400">
              대상 언어 (89개)
              <select value={editLocale} onChange={(e) => setEditLocale(e.target.value as Locale)} className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white">
                {locales.map((loc) => <option key={loc} value={loc}>{loc}</option>)}
              </select>
            </label>
            <label className="grid gap-1 text-xs font-bold text-slate-400">
              데이터 소스
              <select value={editSource} onChange={(e) => setEditSource(e.target.value as TranslationSource)} className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white">
                <option value="messages">메인 포털 UI (messages)</option>
                <option value="learn">학습 캠퍼스 UI (learn locales)</option>
                <option value="standards">한국어 표준어 규정 56조항</option>
                <option value="standards-ui">표준어 규정 UI 라벨</option>
                <option value="daily-tips">생활정보 · 과목 팁 (daily-tips)</option>
              </select>
            </label>
            <label className="grid gap-1 text-xs font-bold text-slate-400">
              키/내용 검색
              <input value={editQuery} onChange={(e) => setEditQuery(e.target.value)} placeholder="예: p1-a1, situational, title..." className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder:text-slate-600" />
            </label>
            <div className="flex flex-col justify-end gap-2">
              <label className="flex items-center gap-2 text-xs font-bold text-amber-300 cursor-pointer">
                <input type="checkbox" checked={onlySuspect} onChange={(e) => setOnlySuspect(e.target.checked)} />
                미번역 · 영문 동일 항목만 보기
              </label>
              <div className="flex gap-2">
                <button type="button" onClick={loadTranslations} className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-bold text-white hover:bg-slate-700">
                  🔄 새로고침
                </button>
                <button
                  type="button"
                  disabled={dirtyCount === 0 || savingTrans}
                  onClick={handleSaveTranslations}
                  className="rounded-lg bg-indigo-600 px-3 py-2 text-xs font-bold text-white hover:bg-indigo-500 disabled:opacity-40"
                >
                  {savingTrans ? "저장 중..." : `💾 저장 (${dirtyCount})`}
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
            <span>전체 키: <strong className="text-white">{transStats.totalKeys}</strong> · 검색됨: <strong className="text-white">{transStats.matchedCount}</strong> · 미번역 의심: <strong className="text-amber-300">{transStats.suspectCount}</strong> (상위 150개 표시)</span>
            {saveMessage && <span className="font-bold text-cyan-300">{saveMessage}</span>}
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900">
            <table className="min-w-[1000px] w-full text-left text-xs">
              <thead className="sticky top-0 bg-slate-800 uppercase text-slate-300">
                <tr>
                  <th className="w-56 px-3 py-3">Key</th>
                  <th className="w-64 px-3 py-3">한국어 (ko)</th>
                  <th className="w-64 px-3 py-3">영어 (en)</th>
                  <th className="px-3 py-3">선택 언어 ({editLocale}) — 직접 수정</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {transLoading ? (
                  <tr><td colSpan={4} className="px-4 py-10 text-center text-slate-400">불러오는 중...</td></tr>
                ) : transEntries.map((item) => {
                  const curVal = drafts[item.key] !== undefined ? drafts[item.key] : item.value;
                  const isDirty = drafts[item.key] !== undefined;
                  return (
                    <tr key={item.key} className={item.suspect ? "bg-amber-950/20" : "hover:bg-slate-800/40"}>
                      <td className="px-3 py-2.5 align-top font-mono text-[11px] text-cyan-300 break-all">
                        {item.key}
                        {item.suspect && <span className="mt-1 inline-block rounded bg-amber-900/60 px-1.5 py-0.5 text-[10px] text-amber-200">⚠️ 미번역 의심</span>}
                      </td>
                      <td className="px-3 py-2.5 align-top text-slate-300 whitespace-pre-wrap">{item.ko || "—"}</td>
                      <td className="px-3 py-2.5 align-top text-slate-400 whitespace-pre-wrap">{item.en || "—"}</td>
                      <td className="px-3 py-2.5 align-top">
                        <textarea
                          rows={curVal.length > 90 ? 3 : 2}
                          value={curVal}
                          onChange={(e) => setDrafts((prev) => ({ ...prev, [item.key]: e.target.value }))}
                          className={`w-full rounded-lg border px-2.5 py-1.5 text-xs text-white focus:outline-none ${isDirty ? "border-indigo-500 bg-indigo-950/40" : "border-slate-700 bg-slate-950"}`}
                        />
                      </td>
                    </tr>
                  );
                })}
                {!transLoading && transEntries.length === 0 && (
                  <tr><td colSpan={4} className="px-4 py-10 text-center text-slate-500">일치하는 번역 항목이 없습니다.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </main>
  );
}
