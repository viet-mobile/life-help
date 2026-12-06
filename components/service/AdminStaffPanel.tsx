"use client";

import { useEffect, useState } from "react";
import { ApiError, adminApi } from "@/lib/service/client";
import type { StaffRole, StaffStatus, SvcStaff } from "@/lib/service/clientTypes";
import { useLocale } from "@/lib/i18n/LocaleContext";

export function AdminStaffPanel() {
  const { locale } = useLocale();
  const ko = locale === "ko";
  const [staff, setStaff] = useState<SvcStaff[]>([]);
  const [name, setName] = useState("");
  const [role, setRole] = useState<StaffRole>("COUNSELOR");
  const [countries, setCountries] = useState("KR");
  const [languages, setLanguages] = useState("ko, vi");
  const [issued, setIssued] = useState<{ name: string; code: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const load = async () => {
    try {
      setStaff(await adminApi.staff());
    } catch {
      /* session check handled by parent */
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || !name.trim()) return;
    setBusy(true);
    setErr(null);
    try {
      const allowedCountries = countries.split(/[,\s]+/).map((s) => s.trim().toUpperCase()).filter(Boolean);
      const allowedLanguages = languages.split(/[,\s]+/).map((s) => s.trim()).filter(Boolean);
      const out = await adminApi.createStaff({ displayName: name.trim(), role, allowedCountries, allowedLanguages });
      setIssued({ name: out.staff.displayName, code: out.credential });
      setName("");
      await load();
    } catch (e2) {
      setErr(e2 instanceof ApiError ? e2.code : "ERROR");
    } finally {
      setBusy(false);
    }
  };

  const setStatus = async (id: string, status: StaffStatus) => {
    setBusy(true);
    try {
      await adminApi.updateStaff(id, { status });
      await load();
    } catch {
      setErr("ERROR");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-2xl border border-indigo-500/30 bg-slate-900/80 p-4 space-y-3" data-testid="admin-staff-panel">
      <div>
        <h3 className="text-sm font-black text-indigo-300">
          🎧 {ko ? "국가별 관리자 · 언어별 상담원 계정 관리" : "Country Admins & Language Counselors"}
        </h3>
        <p className="mt-0.5 text-[11px] text-slate-400">
          {ko
            ? "국가 운영 관리자(헬퍼 승인·배정·상담) 또는 언어별 상담원(담당 언어 채팅·중재)을 발급해 /chat/counselor 포털에서 근무하게 합니다."
            : "Issue scoped COUNTRY_ADMIN or COUNSELOR credentials for /chat/counselor."}
        </p>
      </div>

      {issued && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/40 p-3 space-y-1.5" data-testid="staff-issued-card">
          <p className="text-xs font-black text-emerald-300">
            🔑 {issued.name} — {ko ? "접속 코드 (1회만 표시, 지금 복사해 전달하세요)" : "Access Code (shown once)"}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <code dir="ltr" className="flex-1 break-all rounded-lg bg-slate-950 px-3 py-1.5 font-mono text-xs text-white select-all">
              {issued.code}
            </code>
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard?.writeText(issued.code);
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              }}
              className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-black text-white cursor-pointer"
            >
              {copied ? (ko ? "복사됨" : "Copied") : (ko ? "코드 복사" : "Copy")}
            </button>
          </div>
        </div>
      )}

      {err && <p className="rounded-lg bg-red-950/60 p-2 text-xs font-bold text-red-200">{err}</p>}

      <form onSubmit={create} className="grid gap-2 sm:grid-cols-5 items-center">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          placeholder={ko ? "담당자 이름" : "Staff name"}
          className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs text-white outline-none"
        />
        <select
          value={role}
          onChange={(e) => setRole(e.target.value as StaffRole)}
          className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-bold text-white outline-none"
        >
          <option value="COUNSELOR">{ko ? "언어 상담원 (COUNSELOR)" : "Language Counselor"}</option>
          <option value="COUNTRY_ADMIN">{ko ? "국가 관리자 (COUNTRY_ADMIN)" : "Country Admin"}</option>
        </select>
        <input
          value={countries}
          onChange={(e) => setCountries(e.target.value)}
          dir="ltr"
          placeholder={ko ? "국가 (예: KR, 빈칸=전체)" : "Countries (e.g. KR)"}
          className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 font-mono text-xs text-white outline-none"
        />
        <input
          value={languages}
          onChange={(e) => setLanguages(e.target.value)}
          dir="ltr"
          placeholder={ko ? "언어 (예: ko, vi, 빈칸=전체)" : "Languages (e.g. ko, vi)"}
          className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 font-mono text-xs text-white outline-none"
        />
        <button
          type="submit"
          disabled={busy}
          data-testid="admin-create-staff"
          className="rounded-xl bg-indigo-600 hover:bg-indigo-500 px-4 py-2 text-xs font-black text-white cursor-pointer disabled:opacity-50"
        >
          {ko ? "계정 발급" : "Issue Staff"}
        </button>
      </form>

      {staff.length > 0 && (
        <ul className="space-y-1.5">
          {staff.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-black text-white">{s.displayName}</span>
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-black ${s.role === "COUNTRY_ADMIN" ? "bg-blue-900/80 text-blue-200" : "bg-purple-900/80 text-purple-200"}`}>
                  {s.role === "COUNTRY_ADMIN" ? (ko ? "국가 관리자" : "COUNTRY_ADMIN") : (ko ? "언어 상담원" : "COUNSELOR")}
                </span>
                <span className="font-mono text-[11px] text-slate-400">
                  🌐 {s.allowedCountries.length ? s.allowedCountries.join(",") : "ALL"} · 💬 {s.allowedLanguages.length ? s.allowedLanguages.join(",") : "ALL"}
                </span>
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-black ${s.status === "ACTIVE" ? "bg-emerald-900/70 text-emerald-300" : "bg-slate-800 text-slate-400"}`}>
                  {s.status}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                {s.status === "ACTIVE" ? (
                  <button type="button" disabled={busy} onClick={() => void setStatus(s.id, "SUSPENDED")} className="rounded-lg bg-slate-700 px-2.5 py-1 text-[11px] font-bold text-slate-200 cursor-pointer">
                    {ko ? "정지" : "Suspend"}
                  </button>
                ) : (
                  <button type="button" disabled={busy} onClick={() => void setStatus(s.id, "ACTIVE")} className="rounded-lg bg-emerald-700 px-2.5 py-1 text-[11px] font-bold text-white cursor-pointer">
                    {ko ? "활성화" : "Activate"}
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
