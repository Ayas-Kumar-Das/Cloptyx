"use client";

import { useCallback, useRef } from "react";
import type { CSSProperties, HTMLAttributes, PointerEvent } from "react";
import { cn } from "@/lib/utils";

export function MagicBento({
  children,
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  const gridRef = useRef<HTMLDivElement>(null);

  const updateSpotlight = useCallback((event: PointerEvent<HTMLDivElement>) => {
    const grid = gridRef.current;
    if (!grid || event.pointerType === "touch") return;
    grid.querySelectorAll<HTMLElement>("[data-bento-card]").forEach((card) => {
      const bounds = card.getBoundingClientRect();
      card.style.setProperty("--bento-x", `${event.clientX - bounds.left}px`);
      card.style.setProperty("--bento-y", `${event.clientY - bounds.top}px`);
      const centerX = bounds.left + bounds.width / 2;
      const centerY = bounds.top + bounds.height / 2;
      const distance = Math.hypot(event.clientX - centerX, event.clientY - centerY);
      const intensity = Math.max(0, 1 - distance / 420);
      card.style.setProperty("--bento-glow", intensity.toFixed(3));
    });
  }, []);

  const clearSpotlight = useCallback(() => {
    gridRef.current?.querySelectorAll<HTMLElement>("[data-bento-card]").forEach((card) => {
      card.style.setProperty("--bento-glow", "0");
    });
  }, []);

  return (
    <div
      ref={gridRef}
      className={cn("magic-bento-grid", className)}
      onPointerMove={updateSpotlight}
      onPointerLeave={clearSpotlight}
      style={{ "--bento-color": "123 189 232" } as CSSProperties}
      {...props}
    >
      {children}
    </div>
  );
}
