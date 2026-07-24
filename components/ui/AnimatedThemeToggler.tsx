"use client";

import { Moon, Sun } from "@phosphor-icons/react";
import { flushSync } from "react-dom";
import { useRef } from "react";
import { useTheme } from "@/components/theme/ThemeProvider";

export function AnimatedThemeToggler() {
  const { resolvedTheme, toggleTheme } = useTheme();
  const buttonRef = useRef<HTMLButtonElement>(null);

  function handleToggle() {
    const button = buttonRef.current;
    const transition = document.startViewTransition;
    if (!button || !transition) {
      toggleTheme();
      return;
    }

    const bounds = button.getBoundingClientRect();
    const x = bounds.left + bounds.width / 2;
    const y = bounds.top + bounds.height / 2;
    const radius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y),
    );

    document.documentElement.dataset.themeTransition = "active";
    const viewTransition = transition.call(document, () => flushSync(toggleTheme));
    viewTransition.ready.then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        {
          duration: 520,
          easing: "cubic-bezier(.2,.8,.2,1)",
          pseudoElement: "::view-transition-new(root)",
        },
      );
    }).catch(() => undefined);
    viewTransition.finished.finally(() => {
      delete document.documentElement.dataset.themeTransition;
    }).catch(() => undefined);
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
