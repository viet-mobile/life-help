"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import motionBySkill from "@/lib/learn/content/motion-by-skill.json";

const MOTION = motionBySkill as Record<string, string[]>;

/** Up to six 10-second concept videos for the skills a math lesson teaches (ChatGPT's math motion set, mapped by docs/math-motion-skill-map.json; high/medium confidence only).
 *  Language-neutral chrome (poster + "10s"): the viewer page localizes the titles itself. */
export function LessonMotion({ skillIds, locale, title = "" }: { skillIds: readonly string[]; locale: string; title?: string }) {
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const ids = [...new Set(skillIds.flatMap((s) => MOTION[s] ?? []))].slice(0, 6);
  if (ids.length === 0) return null;
  // Accessible name of a clip: the lesson title (already in the learner's language) plus its number; the viewer page names each clip with its own localized title and description.
  const label = (id: string) => `${title ? `${title} ` : ""}#${ids.indexOf(id) + 1}`;
  return (
    <section className="l-card l-stack" aria-labelledby="motion-h" data-testid="lesson-motion">
      <h2 id="motion-h" className="l-h2">🎬 10s</h2>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        {ids.map((id) => (
          <button key={id} type="button" className="l-link" data-testid={`motion-${id}`} aria-label={`▶ 10s · ${label(id)}`} title={label(id)} onClick={() => setOpen(id)}
            style={{ position: "relative", padding: 0, border: "2px solid currentColor", borderRadius: 12, overflow: "hidden", width: 132, background: "transparent", cursor: "pointer" }}>
            {/* eslint-disable-next-line @next/next/no-img-element -- static poster from the motion asset set */}
            <img src={`/math-motion/posters/${id}-240.png`} alt={label(id)} width={132} height={74} loading="lazy" style={{ display: "block", width: "100%", height: "auto" }} />
            <span aria-hidden="true" style={{ position: "absolute", right: 6, bottom: 4, fontWeight: 800, background: "rgba(11,30,76,.85)", color: "#fff", borderRadius: 8, padding: "0 6px" }}>▶ 10s</span>
          </button>
        ))}
      </div>
      {open && typeof document !== "undefined" && createPortal(
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`▶ 10s · ${label(open)}`}
          data-testid="motion-dialog"
          onClick={(e) => { if (e.target === e.currentTarget) setOpen(null); }}
          style={{ position: "fixed", inset: 0, width: "100vw", height: "100dvh", zIndex: 9999, background: "rgba(0,0,0,.78)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 16, boxSizing: "border-box" }}
        >
          <div style={{ width: "min(960px, 100%)", display: "flex", flexDirection: "column", gap: 8 }}>
            <button type="button" onClick={() => setOpen(null)} aria-label="✕" data-testid="motion-close" style={{ alignSelf: "flex-end", fontSize: 28, lineHeight: 1, color: "#fff", background: "transparent", border: 0, cursor: "pointer", padding: "4px 8px" }}>✕</button>
            <iframe title={`▶ 10s · ${label(open)}`} src={`/math-motion/index.html?lang=${encodeURIComponent(locale)}#${open}`} style={{ width: "100%", height: "min(82dvh, 720px)", border: 0, borderRadius: 12, background: "#fff" }} allow="fullscreen" />
          </div>
        </div>,
        document.body
      )}
    </section>
  );
}
