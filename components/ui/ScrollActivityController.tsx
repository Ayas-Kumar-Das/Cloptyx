"use client";

import { useEffect } from "react";

const SCROLLBAR_HIDE_DELAY = 650;

export function ScrollActivityController() {
  useEffect(() => {
    const timers = new Map<HTMLElement, ReturnType<typeof setTimeout>>();

    function getScrollSurface(target: EventTarget | null) {
      if (target === document) return document.body;
      if (!(target instanceof Element)) return null;
      return target.classList.contains("app-scrollbar")
        ? target as HTMLElement
        : target.closest<HTMLElement>(".app-scrollbar");
    }

    function handleScroll(event: Event) {
      const surface = getScrollSurface(event.target);
      if (!surface) return;

      surface.classList.add("is-scrolling");
      const currentTimer = timers.get(surface);
      if (currentTimer) clearTimeout(currentTimer);
      timers.set(surface, setTimeout(() => {
        surface.classList.remove("is-scrolling");
        timers.delete(surface);
      }, SCROLLBAR_HIDE_DELAY));
    }

    document.addEventListener("scroll", handleScroll, true);
    return () => {
      document.removeEventListener("scroll", handleScroll, true);
      timers.forEach((timer, surface) => {
        clearTimeout(timer);
        surface.classList.remove("is-scrolling");
      });
      timers.clear();
    };
  }, []);

  return null;
}
