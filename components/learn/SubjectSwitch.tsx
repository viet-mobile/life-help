"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useLearner } from "./LearnerProvider";
import { type Site } from "@/lib/learn/types";
import { buildLearnUrl } from "@/lib/learn/hosts";
import { HangeulCalligraphyIcon } from "./HangeulCalligraphyIcon";
import { MenuChevronUpDown } from "./MenuChevronUpDown";

interface SubjectSwitchProps {
  currentSite: Site;
}

export function SubjectSwitch({ currentSite }: SubjectSwitchProps) {
  const { t, locale } = useLearner();
  const [isOpen, setIsOpen] = useState(false);
  const [host, setHost] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setHost(window.location.host);
    }
  }, []);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const subjects: { site: Site; label: string; icon: React.ReactNode }[] = [
    { site: "korean", label: t("site.korean.name" as never) || "한국어", icon: <HangeulCalligraphyIcon className="w-3.5 h-3.5 inline-block" /> },
    { site: "english", label: t("site.english.name" as never) || "영어", icon: "🔤" },
    { site: "math", label: t("site.math.name" as never) || "수학", icon: "➗" },
    { site: "physics", label: t("site.physics.name" as never) || "물리", icon: "🔬" },
    { site: "chemistry", label: t("site.chemistry.name" as never) || "화학", icon: "🧪" },
  ];

  return (
    <div ref={containerRef} className="relative inline-flex items-center">
      {/* Desktop & Wide Screens: Clean horizontal pills directly next to the 2 language selectors */}
      <div className="hidden md:flex items-center gap-1.5 shrink-0">
        {subjects.map((sub) => {
          const isCurrent = sub.site === currentSite;
          return (
            <Link
              key={sub.site}
              href={host ? buildLearnUrl(sub.site, host, locale) : `/study/${sub.site}/dashboard`}
              className={`droplet-btn px-3 h-[34px] inline-flex items-center justify-center text-xs font-bold transition shadow-2xs cursor-pointer whitespace-nowrap ${
                isCurrent
                  ? "bg-blue-600 text-white shadow-xs pointer-events-none"
                  : "bg-white/90 dark:bg-slate-800 hover:bg-white dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 hover:text-blue-700 dark:hover:text-blue-400 border border-slate-200 dark:border-slate-700"
              }`}
            >
              {sub.label}
            </Link>
          );
        })}
      </div>

      {/* Mobile & Compact Screens: 박스 디자인 코드(droplet-pill) 일률 적용 (어느 곳을 눌러도 열림, 색상선 제거) */}
      <div className="md:hidden inline-flex items-center shrink-0 max-w-full">
        <div
          className="droplet-pill relative inline-flex items-center justify-between shrink-0 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-2xs hover:border-slate-300 dark:hover:border-slate-600 transition px-2 sm:px-2.5 h-[34px] min-w-[72px] max-w-[125px] sm:max-w-[155px] cursor-pointer overflow-hidden outline-none ring-0 focus-within:ring-0 focus-within:outline-none"
          style={{
            height: "34px",
            boxSizing: "border-box",
            outline: "none",
            boxShadow: "none",
          }}
        >
          <div className="flex items-center gap-1 min-w-0 overflow-hidden flex-1 pointer-events-none select-none">
            <span className="text-xs shrink-0 select-none" aria-hidden="true">📚</span>
            <span className="text-slate-800 dark:text-slate-100 font-bold text-[0.8rem] truncate">
              {subjects.find((s) => s.site === currentSite)?.label || "과목"}
            </span>
          </div>

          {/* 메인 언어 및 병기 언어 메뉴와 100% 동일한 규격의 상하 화살표(ChevronUpDown) */}
          <MenuChevronUpDown className="ml-1 pointer-events-none select-none shrink-0" />

          {/* 버튼 영역 100%를 덮는 오버레이 셀렉트: 어디를 눌러도 열리고 색상 선이 나타나지 않음 */}
          <select
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer text-slate-800 dark:text-slate-100 outline-none ring-0 focus:outline-none focus:ring-0 border-0 z-10"
            value={currentSite}
            onChange={(e) => {
              const targetSite = e.target.value as Site;
              if (targetSite && targetSite !== currentSite) {
                const targetUrl = host ? buildLearnUrl(targetSite, host, locale) : `/study/${targetSite}/dashboard`;
                if (targetUrl.startsWith("http")) {
                  window.location.href = targetUrl;
                } else {
                  window.location.assign(targetUrl);
                }
              }
            }}
            aria-label="Select Subject"
            style={{
              border: 0,
              outline: "none",
              boxShadow: "none",
              background: "transparent",
            }}
          >
            {subjects.map((sub) => (
              <option key={sub.site} value={sub.site} className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100">
                {sub.label}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}
