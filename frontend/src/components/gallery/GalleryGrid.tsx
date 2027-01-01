"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import type { GalleryItem } from "@/lib/types";

export function GalleryGrid({ items }: { items: GalleryItem[] }) {
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);

  const close = useCallback(() => {
    setActiveIdx(null);
    triggerRef.current?.focus();
  }, []);

  const prev = useCallback(() => {
    setActiveIdx((i) => (i === null ? null : (i - 1 + items.length) % items.length));
  }, [items.length]);

  const next = useCallback(() => {
    setActiveIdx((i) => (i === null ? null : (i + 1) % items.length));
  }, [items.length]);

  useEffect(() => {
    if (activeIdx === null) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowLeft") prev();
      if (e.key === "ArrowRight") next();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [activeIdx, close, prev, next]);

  const current = activeIdx !== null ? items[activeIdx] : null;

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {items.map((item, idx) => (
          <button
            key={item.id}
            type="button"
            onClick={(e) => {
              triggerRef.current = e.currentTarget;
              setActiveIdx(idx);
            }}
            className="group text-left bg-surface border-2 border-charcoal rounded-[4px] overflow-hidden cursor-pointer hover:border-electric-blue transition-colors"
          >
            <div className="aspect-[16/10] bg-surface-muted overflow-hidden">
              <img
                src={item.image_url}
                alt={item.alt_text}
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              />
            </div>
            <div className="p-4">
              <p className="font-display font-semibold text-charcoal">{item.title}</p>
              {item.caption && <p className="text-xs text-ink-muted mt-1">{item.caption}</p>}
            </div>
          </button>
        ))}
      </div>

      {current && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={current.title}
          className="fixed inset-0 z-50 bg-charcoal/90 flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) close();
          }}
        >
          <div className="relative max-w-4xl w-full bg-surface border-2 border-sunny-yellow rounded-[4px] overflow-hidden">
            <button
              ref={closeRef}
              type="button"
              onClick={close}
              aria-label="Close lightbox"
              className="absolute top-3 right-3 z-10 h-10 w-10 flex items-center justify-center bg-charcoal/85 text-white rounded-[3px] hover:bg-charcoal cursor-pointer"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
            <img
              src={current.image_url}
              alt={current.alt_text}
              className="w-full max-h-[70vh] object-contain bg-charcoal"
            />
            <div className="p-4 flex items-center justify-between gap-4">
              <div>
                <p className="font-display font-bold text-charcoal">{current.title}</p>
                {current.caption && <p className="text-sm text-ink-muted mt-0.5">{current.caption}</p>}
              </div>
              {items.length > 1 && (
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={prev}
                    aria-label="Previous image"
                    className="h-10 w-10 flex items-center justify-center border-2 border-charcoal rounded-[3px] hover:bg-surface-muted cursor-pointer"
                  >
                    <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={next}
                    aria-label="Next image"
                    className="h-10 w-10 flex items-center justify-center border-2 border-charcoal rounded-[3px] hover:bg-surface-muted cursor-pointer"
                  >
                    <ChevronRight className="h-5 w-5" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
