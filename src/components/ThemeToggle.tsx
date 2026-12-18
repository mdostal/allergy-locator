"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";

const ORDER = ["system", "light", "dark"] as const;
type ThemeChoice = (typeof ORDER)[number];

const LABELS: Record<ThemeChoice, string> = {
  system: "Auto",
  light: "Light",
  dark: "Dark",
};

export function ThemeToggle() {
  const { theme, resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  /* eslint-disable-next-line react-hooks/set-state-in-effect */
  useEffect(() => setMounted(true), []);

  if (!mounted) {
    return (
      <button
        type="button"
        disabled
        aria-label="Color theme"
        className="min-h-[40px] min-w-[78px] rounded-lg border border-border-default bg-surface-canvas px-3 py-1.5 text-xs font-medium text-text-muted"
      >
        Theme
      </button>
    );
  }

  const current: ThemeChoice =
    theme === "light" || theme === "dark" || theme === "system" ? theme : "system";
  const next = ORDER[(ORDER.indexOf(current) + 1) % ORDER.length];
  const resolvedLabel = resolvedTheme === "dark" ? "Dark" : "Light";

  function handleToggle(e: React.MouseEvent<HTMLButtonElement>) {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => { ready: Promise<void> };
    };

    if (!prefersReduced && typeof doc.startViewTransition === "function") {
      const rect = e.currentTarget.getBoundingClientRect();
      const x = e.clientX || rect.left + rect.width / 2;
      const y = e.clientY || rect.top + rect.height / 2;
      const endRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y),
      );
      const transition = doc.startViewTransition(() => setTheme(next));
      transition.ready
        .then(() => {
          document.documentElement.animate(
            {
              clipPath: [
                `circle(0px at ${x}px ${y}px)`,
                `circle(${endRadius}px at ${x}px ${y}px)`,
              ],
            },
            {
              duration: 320,
              easing: "cubic-bezier(0.22, 1, 0.36, 1)",
              pseudoElement: "::view-transition-new(root)",
            },
          );
        })
        .catch(() => {});
    } else {
      setTheme(next);
    }
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={`Color theme: ${LABELS[current]} (${resolvedLabel} active). Click to switch to ${LABELS[next]}.`}
      title={`Theme: ${LABELS[current]} (${resolvedLabel} active) — switch to ${LABELS[next]}`}
      className="ui-press inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-border-default bg-surface-canvas px-3 py-1.5 text-xs font-medium text-text-primary hover:bg-surface-subtle"
    >
      <span aria-hidden="true">{resolvedTheme === "dark" ? "☾" : "☀"}</span>
      <span>{LABELS[current]}</span>
    </button>
  );
}
