"use client";

import { useEffect, useRef, useState } from "react";

const SPEEDS = { Slow: 900, Normal: 500, Fast: 200 } as const;
type Speed = keyof typeof SPEEDS;

interface Props {
  month: number | null;
  onMonthChange: (month: number) => void;
}

export function YearPlayback({ month, onMonthChange }: Props) {
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<Speed>("Normal");
  const monthRef = useRef(month);
  useEffect(() => {
    monthRef.current = month;
  }, [month]);

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      const current = monthRef.current ?? 0;
      onMonthChange(current >= 12 ? 1 : current + 1);
    }, SPEEDS[speed]);
    return () => clearInterval(id);
  }, [playing, speed, onMonthChange]);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={() => setPlaying((p) => !p)}
        aria-label={playing ? "Pause year playback" : "Play the year"}
        aria-pressed={playing}
        className={`ui-press inline-flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-semibold ${
          playing
            ? "border-brand-primary bg-brand-primary text-brand-primary-fg"
            : "border-border-default bg-surface-card text-text-primary hover:border-border-strong hover:bg-surface-subtle"
        }`}
      >
        <span aria-hidden="true">{playing ? "⏸" : "▶"}</span>
        <span>{playing ? "Pause" : "Play the year"}</span>
      </button>
      <select
        aria-label="Playback speed"
        value={speed}
        onChange={(e) => setSpeed(e.target.value as Speed)}
        className="min-h-[36px] shrink-0 rounded-lg border border-border-default bg-surface-card px-2 py-1.5 text-xs font-medium text-text-primary hover:border-border-strong"
      >
        {(Object.keys(SPEEDS) as Speed[]).map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </select>
    </div>
  );
}
