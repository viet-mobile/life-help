"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useLocale } from "@/lib/i18n/LocaleContext";
import { ApiError, staffApi } from "@/lib/service/client";
import type { SvcHelper, SvcInviteCode, SvcMessage, SvcRequest, SvcStaff } from "@/lib/service/clientTypes";
import { getService } from "@/lib/services";

export default function CounselorPortalPage() {
  const { locale, t } = useLocale();
  const ko = locale === "ko";

  const [staff, setStaff] = useState<SvcStaff | null>(null);
  const [loading, setLoading] = useState(true);
  const [cred, setCred] = useState("");
  const [authErr, setAuthErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [tab, setTab] = useState<"requests" | "helpers">("requests");
  const [requests, setRequests] = useState<SvcRequest[]>([]);
  const [helpers, setHelpers] = useState<SvcHelper[]>([]);
  const [inviteCodes, setInviteCodes] = useState<SvcInviteCode[]>([]);
  const [inviteLabel, setInviteLabel] = useState("");
  const [inviteBusy, setInviteBusy] = useState(false);
  const [openReqId, setOpenReqId] = useState<string | null>(null);
  const [messages, setMessages] = useState<SvcMessage[]>([]);
  const [msgText, setMsgText] = useState("");
  const lastSeq = useRef(0);

  const loadMe = useCallback(async () => {
    try {
      const me = await staffApi.me();
      setStaff(me);
    } catch {
      setStaff(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadMe();
  }, [loadMe]);

  const loadWorkspace = useCallback(async (me: SvcStaff) => {
    try {
      const reqs = await staffApi.requests();
      setRequests(reqs);
      if (me.role === "COUNTRY_ADMIN") {
        setHelpers(await staffApi.helpers());
        setInviteCodes(await staffApi.inviteCodes());
      }
    } catch {
      /* ignore transient */
    }
  }, []);

  useEffect(() => {
    if (!staff) return;
    void loadWorkspace(staff);
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") void loadWorkspace(staff);
    }, 10_000);
    return () => clearInterval(timer);
  }, [staff, loadWorkspace]);

  const loadMessages = useCallback(async (reqId: string, reset = false) => {
    if (reset) {
      lastSeq.current = 0;
      setMessages([]);
    }
    try {
      const next = await staffApi.messages(reqId, lastSeq.current, locale);
      if (next.length > 0) {
        lastSeq.current = next[next.length - 1].seq;
        setMessages((prev) => (reset ? next : [...prev, ...next.filter((m) => !prev.some((p) => p.id === m.id))]));
      }
    } catch {
      /* ignore */
    }
  }, [locale]);

  useEffect(() => {
    if (!staff || !openReqId) return;
    void loadMessages(openReqId, true);
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") void loadMessages(openReqId, false);
    }, 3_000);
    return () => clearInterval(timer);
  }, [staff, openReqId, loadMessages]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || !cred.trim()) return;
    setBusy(true);
    setAuthErr(null);
    try {
      const me = await staffApi.login(cred.trim());
      setStaff(me);
      setCred("");
    } catch (e2) {
      setAuthErr(e2 instanceof ApiError && e2.status === 403 ? (ko ? "유효하지 않거나 만료된 상담원/관리자 코드입니다." : "Invalid or expired staff code.") : (ko ? "로그인에 실패했습니다." : "Sign in failed."));
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = async () => {
    await staffApi.logout();
    setStaff(null);
    setOpenReqId(null);
  };

  const sendMsg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!openReqId || !msgText.trim()) return;
    const text = msgText.trim();
    setMsgText("");
    try {
      const m = await staffApi.sendMessage(openReqId, text, locale, crypto.randomUUID());
      lastSeq.current = Math.max(lastSeq.current, m.seq);
      setMessages((prev) => (prev.some((x) => x.id === m.id) ? prev : [...prev, m]));
    } catch {
      setMsgText(text);
    }
  };

  if (loading) {
    return <main className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-6 text-sm">{ko ? "불러오는 중..." : "Loading..."}</main>;
  }

  if (!staff) {
    return (
      <main className="min-h-screen bg-slate-950 text-white flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md rounded-3xl border border-slate-800 bg-slate-900 p-6 sm:p-8 shadow-2xl space-y-5">
          <div>
            <span className="inline-block rounded-full bg-indigo-500/20 border border-indigo-500/40 px-3 py-1 text-xs font-black text-indigo-300">
              🎧 {ko ? "상담원 · 국가/언어 관리자 포털" : "Counselor & Regional Admin Portal"}
            </span>
            <h1 className="mt-3 text-2xl font-black text-white">
              {ko ? "스태프 접속 코드 로그인" : "Staff Sign In"}
            </h1>
            <p className="mt-1 text-xs text-slate-400">
              {ko
                ? "최고 관리자(/admin)가 발급한 국가 관리자 또는 언어 상담원 접속 코드를 입력하세요."
                : "Enter the access code issued by Super Admin for your assigned country or language scope."}
            </p>
          </div>
          {authErr && <p role="alert" className="rounded-xl bg-red-950/70 border border-red-800 p-3 text-xs font-bold text-red-200">{authErr}</p>}
          <form onSubmit={handleLogin} className="space-y-3">
            <input
              data-testid="staff-code-input"
              required
              value={cred}
              onChange={(e) => setCred(e.target.value)}
              dir="ltr"
              autoComplete="off"
              spellCheck={false}
              placeholder={ko ? "64자리 접속 코드 입력" : "64-char access code"}
              className="w-full rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 font-mono text-xs text-white outline-none focus:border-indigo-500"
            />
            <button
              type="submit"
              disabled={busy}
              data-testid="staff-login-submit"
              className="w-full rounded-xl bg-indigo-600 hover:bg-indigo-500 py-3 text-sm font-black text-white cursor-pointer disabled:opacity-50"
            >
              {busy ? (ko ? "확인 중..." : "Signing in...") : (ko ? "포털 입장" : "Sign In")}
            </button>
          </form>
          <div className="pt-2 text-center">
            <Link href="/" className="text-xs font-bold text-slate-400 hover:text-white">
              ← {ko ? "메인 홈으로" : "Back to Home"}
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-950 text-white px-4 py-6">
      <div className="mx-auto max-w-5xl space-y-5">
        <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900 p-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-black text-white">🎧 {staff.displayName}</h1>
              <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-black ${staff.role === "COUNTRY_ADMIN" ? "bg-blue-600 text-white" : "bg-purple-600 text-white"}`}>
                {staff.role === "COUNTRY_ADMIN" ? (ko ? "국가 운영 관리자" : "COUNTRY_ADMIN") : (ko ? "언어 상담원" : "COUNSELOR")}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-400 font-mono">
              🌐 {ko ? "담당 국가" : "Countries"}: {staff.allowedCountries.length ? staff.allowedCountries.join(", ") : "ALL"} · 💬 {ko ? "담당 언어" : "Languages"}: {staff.allowedLanguages.length ? staff.allowedLanguages.join(", ") : "ALL"}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {staff.role === "COUNTRY_ADMIN" && (
              <>
                <button type="button" onClick={() => setTab("requests")} className={`rounded-xl px-3 py-1.5 text-xs font-black cursor-pointer ${tab === "requests" ? "bg-indigo-600 text-white" : "bg-slate-800 text-slate-300"}`}>
                  {ko ? `상담·요청 (${requests.length})` : `Requests (${requests.length})`}
                </button>
                <button type="button" onClick={() => setTab("helpers")} className={`rounded-xl px-3 py-1.5 text-xs font-black cursor-pointer ${tab === "helpers" ? "bg-indigo-600 text-white" : "bg-slate-800 text-slate-300"}`}>
                  {ko ? `헬퍼 관리 (${helpers.length})` : `Helpers (${helpers.length})`}
                </button>
              </>
            )}
            <button type="button" onClick={() => void handleLogout()} className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-bold text-slate-300 hover:text-white cursor-pointer">
              {ko ? "로그아웃" : "Sign out"}
            </button>
          </div>
        </header>

        {tab === "requests" ? (
          <div className="grid gap-4 lg:grid-cols-2">
            <section className="space-y-2.5">
              <h2 className="text-sm font-black text-slate-300">{ko ? "담당 범위 내 고객 요청" : "Scoped Customer Requests"}</h2>
              {requests.length === 0 ? (
                <p className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6 text-center text-xs text-slate-400">
                  {ko ? "담당 국가/언어에 해당하는 요청이 아직 없습니다." : "No requests in your scope yet."}
                </p>
              ) : (
                requests.map((r) => {
                  const srv = getService(r.serviceSlug);
                  const isSelected = openReqId === r.id;
                  return (
                    <div
                      key={r.id}
                      onClick={() => setOpenReqId(r.id)}
                      className={`rounded-2xl border p-4 cursor-pointer transition ${isSelected ? "border-indigo-500 bg-indigo-950/30" : "border-slate-800 bg-slate-900/70 hover:border-slate-700"}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-black text-white">
                          {srv?.icon ?? "🛠️"} {srv ? t(`service.${srv.key}`) : r.serviceSlug}
                        </span>
                        <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] font-black text-slate-200">{r.status}</span>
                      </div>
                      <p className="mt-1 text-xs text-slate-300 line-clamp-2">{r.description}</p>
                      <p className="mt-1.5 text-[11px] text-slate-400">
                        📍 {r.country} {r.sido} {r.gungu} · 🌐 {r.sourceLocale}
                        {r.durationPlan ? ` · 🗓️ ${r.durationPlan}` : ""}
                      </p>
                    </div>
                  );
                })
              )}
            </section>

            <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 flex flex-col min-h-[420px]">
              <h2 className="text-sm font-black text-slate-200 border-b border-slate-800 pb-2">
                💬 {openReqId ? (ko ? "1:1 상담 · 중재 채팅" : "1:1 Mediation Chat") : (ko ? "왼쪽에서 요청을 선택하세요" : "Select a request")}
              </h2>
              {openReqId ? (
                <>
                  <div className="flex-1 overflow-y-auto space-y-2 py-3 max-h-96">
                    {messages.length === 0 ? (
                      <p className="text-xs text-slate-500 text-center py-8">{ko ? "아직 메시지가 없습니다." : "No messages yet."}</p>
                    ) : (
                      messages.map((m) => (
                        <div key={m.id} className={`rounded-xl p-2.5 text-xs ${m.own ? "bg-indigo-600/30 border border-indigo-500/40 ml-6" : "bg-slate-800 mr-6"}`}>
                          <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1">
                            <span className="font-bold">{m.senderKind} ({m.sourceLocale})</span>
                            <span>{new Date(m.createdAt).toLocaleTimeString()}</span>
                          </div>
                          <p className="text-white whitespace-pre-wrap">{m.body}</p>
                          {m.translation?.text && m.translation.text !== m.body && (
                            <p className="mt-1 text-[11px] text-indigo-200 border-t border-slate-700/60 pt-1">🌐 {m.translation.text}</p>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                  <form onSubmit={sendMsg} className="mt-2 flex gap-2">
                    <input
                      value={msgText}
                      onChange={(e) => setMsgText(e.target.value)}
                      placeholder={ko ? "상담원/관리자 메시지 입력..." : "Write a message..."}
                      className="flex-1 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs text-white outline-none"
                    />
                    <button type="submit" className="rounded-xl bg-indigo-600 hover:bg-indigo-500 px-4 py-2 text-xs font-black text-white cursor-pointer">
                      {ko ? "전송" : "Send"}
                    </button>
                  </form>
                </>
              ) : (
                <div className="flex-1 flex items-center justify-center text-xs text-slate-500">
                  {ko ? "요청을 선택하면 고객·헬퍼와의 중재 채팅을 볼 수 있습니다." : "Pick a request to open mediation chat."}
                </div>
              )}
            </section>
          </div>
        ) : (
          <section className="space-y-4" data-testid="country-admin-helpers">
            <div className="rounded-2xl border border-amber-500/30 bg-slate-900/80 p-4 space-y-3" data-testid="country-admin-invite-codes">
              <div>
                <h2 className="text-sm font-black text-amber-300">🎟️ {ko ? "국가 관리자 헬퍼 초대 코드 발급" : "Issue Helper Invite Codes"}</h2>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  {ko ? "혼동 방지를 위해 I, O, 1, 0을 제외한 7자리 초대 코드가 랜덤 생성됩니다." : "7-character invite codes (excluding I, O, 1, 0) are randomly generated."}
                </p>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (inviteBusy) return;
                  setInviteBusy(true);
                  void staffApi.createInviteCode({ label: inviteLabel.trim() || undefined }).then(() => {
                    setInviteLabel("");
                    return staffApi.inviteCodes().then(setInviteCodes);
                  }).finally(() => setInviteBusy(false));
                }}
                className="flex flex-wrap gap-2"
              >
                <input
                  value={inviteLabel}
                  onChange={(e) => setInviteLabel(e.target.value)}
                  placeholder={ko ? "메모 (예: 서울 파트너)" : "Label"}
                  className="flex-1 min-w-40 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs text-white outline-none"
                />
                <button type="submit" disabled={inviteBusy} className="rounded-xl bg-amber-600 hover:bg-amber-500 px-4 py-2 text-xs font-black text-white cursor-pointer disabled:opacity-50">
                  {ko ? "7자리 코드 발급" : "Issue 7-Char Code"}
                </button>
              </form>
              {inviteCodes.length > 0 && (
                <ul className="space-y-1.5">
                  {inviteCodes.map((c) => (
                    <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2 text-xs">
                      <span className="font-mono font-black text-white">{c.code} {c.label ? <span className="font-sans font-normal text-slate-400">({c.label})</span> : null}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-slate-400">{c.usedCount}x</span>
                        <button
                          type="button"
                          onClick={() => void staffApi.toggleInviteCode(c.id, !c.isActive).then(() => staffApi.inviteCodes().then(setInviteCodes))}
                          className={`rounded-lg px-2.5 py-1 text-[11px] font-bold cursor-pointer ${c.isActive ? "bg-slate-700 text-slate-200" : "bg-emerald-700 text-white"}`}
                        >
                          {c.isActive ? (ko ? "비활성화" : "Disable") : (ko ? "활성화" : "Enable")}
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <h2 className="text-sm font-black text-slate-300">{ko ? "담당 국가/언어 헬퍼 승인 관리" : "Scoped Helper Approvals"}</h2>
            {helpers.map((h) => (
              <div key={h.id} className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-black text-white">{h.displayName} <span className="ml-2 text-xs text-amber-300">[{h.status}]</span></p>
                  <p className="text-xs text-slate-400">🌐 {h.primaryLocale} · 📍 {h.regions.map((r) => `${r.country} ${r.sido ?? ""}`).join(", ")}</p>
                </div>
                <div className="flex gap-2">
                  {h.status === "PENDING" && (
                    <button
                      type="button"
                      onClick={() => void staffApi.setHelperStatus(h.id, "APPROVED").then(() => loadWorkspace(staff))}
                      className="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-black text-white cursor-pointer"
                    >
                      {ko ? "승인" : "Approve"}
                    </button>
                  )}
                  {h.status === "APPROVED" && (
                    <button
                      type="button"
                      onClick={() => void staffApi.setHelperStatus(h.id, "SUSPENDED").then(() => loadWorkspace(staff))}
                      className="rounded-xl bg-orange-600 px-3 py-1.5 text-xs font-black text-white cursor-pointer"
                    >
                      {ko ? "정지" : "Suspend"}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </section>
        )}
      </div>
    </main>
  );
}
