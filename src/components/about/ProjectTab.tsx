"use client";

import { useState } from "react";
import { MarkdownContent } from "@/components/about/MarkdownContent";

interface Props {
  aboutV1: string;
  aboutV2: string;
}

export function ProjectTab({ aboutV1, aboutV2 }: Props) {
  const [variant, setVariant] = useState<"v1" | "v2">("v1");

  return (
    <div>
      <div
        role="radiogroup"
        aria-label="About copy variant"
        className="mb-6 inline-flex rounded-xl border border-border-default bg-surface-canvas p-1"
      >
        <button
          type="button"
          role="radio"
          aria-checked={variant === "v1"}
          onClick={() => setVariant("v1")}
          className={`min-h-[36px] rounded-lg px-3 py-1.5 text-sm font-medium ${
            variant === "v1"
              ? "bg-brand-primary text-brand-primary-fg"
              : "text-text-secondary hover:bg-surface-subtle hover:text-text-primary"
          }`}
        >
          Copy variant 1
        </button>
        <button
          type="button"
          role="radio"
          aria-checked={variant === "v2"}
          onClick={() => setVariant("v2")}
          className={`min-h-[36px] rounded-lg px-3 py-1.5 text-sm font-medium ${
            variant === "v2"
              ? "bg-brand-primary text-brand-primary-fg"
              : "text-text-secondary hover:bg-surface-subtle hover:text-text-primary"
          }`}
        >
          Copy variant 2
        </button>
      </div>
      <MarkdownContent content={variant === "v1" ? aboutV1 : aboutV2} />
    </div>
  );
}
