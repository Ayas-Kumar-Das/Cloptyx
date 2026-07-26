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
    const bounds = button.getBoundingClientRect();
    const x = bounds.left + bounds.width / 2;
    const y = bounds.top + bounds.height / 2;
    const radius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y),
    );
    const transition = document.startViewTransition(() => {
      flushSync(toggleTheme);
    });

    try {
      await transition.ready;
      await document.documentElement.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${radius}px at ${x}px ${y}px)`,
          ],
        },
        {
          duration: 360,
          easing: "cubic-bezier(.22,.72,.18,1)",
          pseudoElement: "::view-transition-new(root)",
        },
      ).finished;
    } catch {
      // The theme has already changed; interrupted reveal animations need no retry.
    } finally {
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
