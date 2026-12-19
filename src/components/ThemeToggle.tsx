"use client";

import { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { useTheme } from "next-themes";
import { runThemeWipe } from "@/lib/motion";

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
    // The dostal-tools motion kit's wipe. next-themes applies the theme in an effect: flush it so the
    // wipe sees the new theme straight away. Reduced motion (OS or data-motion) just changes the theme.
    runThemeWipe(() => flushSync(() => setTheme(next)), e);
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
