'use client';

import { useRef, useState, useEffect, useCallback } from 'react';

export default function CardSlider({
  children,
  className = '',
  itemMinWidth = 220,
  gap = 14,
  autoPlayMs = 0,
  showDots = false,
  ariaLabel = 'Scrollable cards'
}) {
  const trackRef = useRef(null);
  const dragState = useRef({ active: false, startX: 0, scrollLeft: 0, moved: false });
  const [paused, setPaused] = useState(false);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(true);
  const [activeDot, setActiveDot] = useState(0);
  const [dotCount, setDotCount] = useState(1);

  const syncScrollState = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    setCanPrev(el.scrollLeft > 8);
    setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 8);
    const pages = Math.max(1, Math.ceil(el.scrollWidth / Math.max(1, el.clientWidth)));
    setDotCount(pages);
    const current = Math.min(pages - 1, Math.round(el.scrollLeft / Math.max(1, el.clientWidth)));
    setActiveDot(current);
  }, []);

  useEffect(() => {
    syncScrollState();
    window.addEventListener('resize', syncScrollState);
    return () => window.removeEventListener('resize', syncScrollState);
  }, [syncScrollState, children]);

  const scrollByPage = useCallback((dir) => {
    const el = trackRef.current;
    if (!el) return;
    const step = Math.max(itemMinWidth, Math.round(el.clientWidth * 0.78));
    if (dir > 0 && el.scrollLeft + el.clientWidth >= el.scrollWidth - 10) {
      el.scrollTo({ left: 0, behavior: 'smooth' });
    } else {
      el.scrollBy({ left: dir * step, behavior: 'smooth' });
    }
  }, [itemMinWidth]);

  useEffect(() => {
    if (!autoPlayMs || paused) return undefined;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return undefined;
    }
    const id = setInterval(() => scrollByPage(1), autoPlayMs);
    return () => clearInterval(id);
  }, [autoPlayMs, paused, scrollByPage]);

  return (
    <div
      className={`tp-slider-wrap ${className}`}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => {
        dragState.current.active = false;
        setPaused(false);
      }}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      aria-label={ariaLabel}
    >
      {canPrev && (
        <button
          type="button"
          className="tp-slider-arrow is-prev"
          aria-label="Scroll left"
          onClick={() => scrollByPage(-1)}
        >
          ‹
        </button>
      )}

      <div
        ref={trackRef}
        className="tp-slider-track"
        style={{ gap: `${gap}px`, '--tp-card-min': `${itemMinWidth}px` }}
        onScroll={syncScrollState}
        onWheel={(e) => {
          const el = trackRef.current;
          if (!el || el.scrollWidth <= el.clientWidth) return;
          if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
            el.scrollLeft += e.deltaY;
          }
        }}
        onMouseDown={(e) => {
          const el = trackRef.current;
          if (!el) return;
          dragState.current = { active: true, startX: e.pageX - el.offsetLeft, scrollLeft: el.scrollLeft, moved: false };
        }}
        onMouseMove={(e) => {
          const el = trackRef.current;
          if (!dragState.current.active || !el) return;
          const x = e.pageX - el.offsetLeft;
          const walk = x - dragState.current.startX;
          if (Math.abs(walk) > 6) dragState.current.moved = true;
          el.scrollLeft = dragState.current.scrollLeft - walk;
        }}
        onMouseUp={() => {
          dragState.current.active = false;
        }}
        onClickCapture={(e) => {
          if (dragState.current.moved) {
            e.preventDefault();
            e.stopPropagation();
            dragState.current.moved = false;
          }
        }}
      >
        {children}
      </div>

      {canNext && (
        <button
          type="button"
          className="tp-slider-arrow is-next"
          aria-label="Scroll right"
          onClick={() => scrollByPage(1)}
        >
          ›
        </button>
      )}

      {showDots && dotCount > 1 && (
        <div className="tp-slider-dots" role="tablist" aria-label="Slider pages">
          {Array.from({ length: dotCount }).map((_, idx) => (
            <button
              key={idx}
              type="button"
              className={`tp-slider-dot ${idx === activeDot ? 'active' : ''}`}
              aria-label={`Page ${idx + 1}`}
              onClick={() => {
                const el = trackRef.current;
                if (!el) return;
                el.scrollTo({ left: idx * el.clientWidth, behavior: 'smooth' });
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
