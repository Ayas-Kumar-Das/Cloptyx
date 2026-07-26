"use client";

import { Moon, Sun } from "@phosphor-icons/react";
import { useRef } from "react";
import { flushSync } from "react-dom";
import { useTheme } from "@/components/theme/ThemeProvider";

export function AnimatedThemeToggler() {
  const { resolvedTheme, toggleTheme } = useTheme();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const transitionRunning = useRef(false);

  async function handleToggle() {
    if (transitionRunning.current) return;
    const button = buttonRef.current;
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!button || !document.startViewTransition || prefersReducedMotion) {
      toggleTheme();
      return;
    }

    transitionRunning.current = true;
    document.documentElement.classList.add("theme-transitioning");
    const transition = document.startViewTransition(() => {
      flushSync(toggleTheme);
    });

    try {
      await transition.finished;
    } catch {
      // The theme has already changed; interrupted transitions need no retry.
    } finally {
      document.documentElement.classList.remove("theme-transitioning");
      transitionRunning.current = false;
    }
  }

  return (
    <button
      ref={buttonRef}
      type="button"
      aria-label={`Use ${resolvedTheme === "dark" ? "light" : "dark"} theme`}
      onClick={handleToggle}
      className="theme-toggle"
    >
      <span className="theme-toggle-track" aria-hidden="true">
        <span className="theme-toggle-thumb">
          {resolvedTheme === "dark"
            ? <Sun className="size-4" weight="fill" />
            : <Moon className="size-4" weight="fill" />}
        </span>
      </span>
    </button>
  );
}
