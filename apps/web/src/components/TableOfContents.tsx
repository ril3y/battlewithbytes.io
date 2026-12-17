"use client";

import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { ChevronDown, List } from "lucide-react";

interface TocItem {
  id: string;
  text: string;
  level: 2 | 3;
}

interface TableOfContentsProps {
  /** id of the element whose h2 and h3 headings are listed. */
  contentId: string;
  /** Fewer headings than this and nothing is shown. */
  minItems?: number;
}

/** Room for the fixed site header above a heading that was jumped to. */
const HEADER_OFFSET = 96;

/**
 * "On this page" for a long article, built from the headings that are
 * actually on the page (rehype-slug gives each one an id).
 *
 * On a wide screen it sits beside the article and follows the reader,
 * marking the section being read. The parent must be `relative`. On a
 * narrower screen it is a collapsed list above the article.
 */
export default function TableOfContents({ contentId, minItems = 4 }: TableOfContentsProps) {
  const [items, setItems] = useState<TocItem[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [open, setOpen] = useState(false);
  const sideList = useRef<HTMLDivElement>(null);
  const jumpRun = useRef(0);

  useEffect(() => {
    const content = document.getElementById(contentId);
    if (!content) {
      setItems([]);
      return;
    }
    const headings = Array.from(content.querySelectorAll<HTMLElement>("h2[id], h3[id]"));
    setItems(
      headings.map((h) => ({
        id: h.id,
        text: h.textContent?.trim() ?? "",
        level: h.tagName === "H2" ? 2 : 3,
      })),
    );
    if (headings.length === 0) return;

    let frame = 0;
    const update = () => {
      frame = 0;
      // The section being read: the last heading that has passed the top.
      let current = headings[0].id;
      for (const h of headings) {
        if (h.getBoundingClientRect().top - HEADER_OFFSET <= 8) current = h.id;
        else break;
      }
      setActiveId(current);
      const rect = content.getBoundingClientRect();
      const span = rect.height - window.innerHeight + HEADER_OFFSET;
      setProgress(span > 0 ? Math.min(1, Math.max(0, (HEADER_OFFSET - rect.top) / span)) : 1);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    // Images loading in change the article's height with no window resize.
    const resized = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(onScroll);
    resized?.observe(content);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      resized?.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, [contentId]);

  // On a short screen the side list scrolls by itself: keep the current entry in view.
  useEffect(() => {
    const box = sideList.current;
    const current = box?.querySelector<HTMLElement>('[aria-current="location"]');
    if (!box || !current) return;
    const b = box.getBoundingClientRect();
    const c = current.getBoundingClientRect();
    if (c.top < b.top) box.scrollTop -= b.top - c.top + 8;
    else if (c.bottom > b.bottom) box.scrollTop += c.bottom - b.bottom + 8;
  }, [activeId]);

  if (items.length < minItems) return null;

  const jump = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    // Leave open-in-new-tab and similar clicks to the browser.
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const target = document.getElementById(id);
    if (!target) return;
    e.preventDefault();
    // Close the narrow-screen list first: while open it pushes the article
    // down, so a position measured before it closes would be wrong.
    flushSync(() => setOpen(false));
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const go = (smooth: boolean) =>
      window.scrollTo({
        top: target.getBoundingClientRect().top + window.scrollY - HEADER_OFFSET,
        behavior: smooth ? "smooth" : "auto",
      });
    go(!reduce);
    // Images that load on the way change the page's height, so the heading
    // can end up somewhere else than where it was measured. Once the scroll
    // stops, check and correct, a few times at most.
    const run = ++jumpRun.current;
    let tries = 0;
    const settle = () => {
      if (run !== jumpRun.current || tries++ >= 4) return;
      if (Math.abs(target.getBoundingClientRect().top - HEADER_OFFSET) <= 4) return;
      go(false);
      window.setTimeout(settle, 250);
    };
    const hasScrollEnd = "onscrollend" in (window as object);
    if (hasScrollEnd) window.addEventListener("scrollend", settle, { once: true });
    else window.setTimeout(settle, 900);
    history.replaceState(null, "", `#${id}`);
    // The link may be gone now; put keyboard focus on the heading it led to.
    if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
    target.focus({ preventScroll: true });
  };

  // Sections (h2) with their sub-sections (h3) under them.
  const sections: { head: TocItem; subs: TocItem[] }[] = [];
  for (const item of items) {
    if (item.level === 2 || sections.length === 0) sections.push({ head: item, subs: [] });
    else sections[sections.length - 1].subs.push(item);
  }
  const activeSection = sections.findIndex((s) => s.head.id === activeId || s.subs.some((x) => x.id === activeId));

  const link = (item: TocItem, state: "active" | "read" | "ahead", sub: boolean) => (
    <a
      href={`#${item.id}`}
      data-ui
      title={item.text}
      onClick={(e) => jump(e, item.id)}
      aria-current={item.id === activeId ? "location" : undefined}
      className={`block min-w-0 flex-1 truncate no-underline transition-colors ${sub ? "text-xs" : "text-[0.8125rem]"} ${
        state === "active"
          ? "text-violet"
          : state === "read"
            ? "text-ink-faint hover:text-ink"
            : "text-ink-muted hover:text-ink"
      }`}
    >
      {item.text}
    </a>
  );

  const list = (
    <ol className="space-y-1">
      {sections.map((section, i) => {
        const here = i === activeSection;
        const state = here ? "active" : i < activeSection ? "read" : "ahead";
        return (
          <li key={section.head.id}>
            <div
              className={`flex items-baseline gap-3 rounded-md px-2 py-1.5 transition-colors ${
                here ? "bg-surface-2" : ""
              }`}
            >
              <span
                aria-hidden
                className={`w-5 shrink-0 text-[0.6875rem] tabular-nums ${
                  here ? "text-accent" : "text-ink-faint"
                }`}
              >
                {String(i + 1).padStart(2, "0")}
              </span>
              {link(section.head, state, false)}
            </div>
            {section.subs.length > 0 && (
              <ul className="mb-1 ml-[1.15rem] mt-1 space-y-0.5 border-l border-line pl-4">
                {section.subs.map((sub) => (
                  <li key={sub.id} className="flex items-baseline gap-2 py-0.5">
                    <span
                      aria-hidden
                      className={`h-1 w-1 shrink-0 -translate-y-0.5 rounded-full ${
                        sub.id === activeId ? "bg-accent" : "bg-line-strong"
                      }`}
                    />
                    {link(sub, sub.id === activeId ? "active" : state === "read" ? "read" : "ahead", true)}
                  </li>
                ))}
              </ul>
            )}
          </li>
        );
      })}
    </ol>
  );

  return (
    <>
      {/* Narrow screens: a collapsed list above the article. */}
      <nav aria-label="On this page" className="mb-6 rounded-lg border border-line bg-surface/60 font-mono min-[1520px]:hidden">
        <button
          type="button"
          data-ui
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="flex w-full items-center gap-2 px-4 py-3 text-left text-sm text-ink"
        >
          <List className="h-4 w-4 text-ink-faint" aria-hidden />
          <span className="flex-1">On this page</span>
          <span className="text-xs text-ink-faint">
            {Math.max(1, activeSection + 1)} of {sections.length}
          </span>
          <ChevronDown className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden />
        </button>
        {open && <div className="max-h-[60vh] overflow-y-auto px-4 pb-4">{list}</div>}
      </nav>

      {/* Wide screens: beside the article, following the reader. */}
      <aside className="absolute left-full top-0 ml-8 hidden h-full w-64 min-[1520px]:block">
        <nav aria-label="On this page" className="sticky top-28 font-mono">
          <p className="mb-3 flex items-center gap-2 px-2 text-xs uppercase tracking-widest text-ink-faint">
            <List className="h-3.5 w-3.5 text-ink-faint" aria-hidden />
            <span className="flex-1">On this page</span>
            <span className="tabular-nums text-ink-muted">{Math.round(progress * 100)}%</span>
          </p>
          <div className="mx-2 mb-3 h-px bg-line" aria-hidden>
            <div className="h-px bg-accent transition-[width] duration-150" style={{ width: `${progress * 100}%` }} />
          </div>
          <div ref={sideList} className="max-h-[calc(100vh-12rem)] overflow-y-auto pr-1">{list}</div>
        </nav>
      </aside>
    </>
  );
}
