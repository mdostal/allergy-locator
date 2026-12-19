"use client";

import { useState } from "react";
import { getStoredApiKey } from "@/lib/byo-key";
import { interpretAllergyQuery } from "@/lib/chat/allergy-chat";
import type { UrlState } from "@/lib/url-state";

interface Props {
  onApply: (state: UrlState) => void;
}

type Status = "idle" | "thinking" | "error";

export function ChatSearch({ onApply }: Props) {
  const [query, setQuery] = useState("");
  const [reply, setReply] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>("idle");

  async function handleAsk() {
    const trimmed = query.trim();
    if (!trimmed) return;

    const apiKey = getStoredApiKey();
    if (!apiKey) {
      setError("Ask needs your own Anthropic API key. Save one in About → Methodology, then try again.");
      return;
    }

    setError(null);
    setReply(null);
    setStatus("thinking");
    try {
      const result = await interpretAllergyQuery(trimmed, apiKey);
      onApply(result.state);
      setReply(result.reply);
      setStatus("idle");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong understanding that.");
      setStatus("error");
    }
  }

  return (
    <div className="flex flex-col gap-2 text-sm">
      <h3 className="font-semibold text-text-primary">Ask in plain language</h3>
      <p className="text-xs leading-relaxed text-text-muted">
        e.g. &ldquo;I&rsquo;m badly allergic to ragweed and a bit to grass, show me June&rdquo;. Sets your
        allergy view — geographic modeling only — see disclaimer below. Uses your own saved API key
        (About &rarr; Methodology).
      </p>
      <div className="flex gap-2">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleAsk()}
          placeholder="Describe your allergies..."
          aria-label="Describe your allergies in plain language"
          className="min-h-[36px] min-w-0 flex-1 rounded-lg border border-border-default bg-surface-canvas px-2.5 py-1.5 text-xs text-text-primary placeholder:text-text-muted"
        />
        <button
          type="button"
          onClick={handleAsk}
          disabled={status === "thinking" || !query.trim()}
          className="min-h-[36px] shrink-0 rounded-lg bg-brand-primary px-3 py-1.5 text-xs font-medium text-brand-primary-fg hover:bg-brand-primary-hover disabled:cursor-not-allowed disabled:opacity-45"
        >
          {status === "thinking" ? "Thinking…" : "Ask"}
        </button>
      </div>
      {error && <p className="text-xs font-medium text-severity-high">{error}</p>}
      {reply && <p className="text-xs text-text-secondary">{reply}</p>}
    </div>
  );
}
