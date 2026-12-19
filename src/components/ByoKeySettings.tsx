"use client";

import { useEffect, useState } from "react";
import { getStoredApiKey, setStoredApiKey, clearStoredApiKey, looksLikeAnthropicKey } from "@/lib/byo-key";

export function ByoKeySettings() {
  const [input, setInput] = useState("");
  const [savedKey, setSavedKey] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    setSavedKey(getStoredApiKey());
    setMounted(true);
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  if (!mounted) {
    return <div className="h-24" aria-hidden />;
  }

  function handleSave() {
    if (!looksLikeAnthropicKey(input)) {
      setError("That doesn't look like an Anthropic API key (expected to start with sk-ant-).");
      return;
    }
    setStoredApiKey(input.trim());
    setSavedKey(input.trim());
    setInput("");
    setError(null);
  }

  function handleClear() {
    clearStoredApiKey();
    setSavedKey(null);
    setError(null);
  }

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border-default bg-surface-card p-5 text-sm shadow-sm">
      <h3 className="font-semibold text-text-primary">Your API key (coming soon)</h3>
      <p className="text-xs leading-relaxed text-text-muted">
        Upload a photo or PDF of your allergy test results, or describe your allergies in plain
        language, using your own Anthropic API key. This project never holds an API key, pays for
        no AI calls, and never sees or stores your key on any server — it stays in this browser
        only and is sent directly from your browser to Anthropic when you invoke those tools.
      </p>

      {savedKey ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-text-primary">
            Key saved: <span className="font-mono">{savedKey.slice(0, 11)}…</span>
          </p>
          <button
            type="button"
            onClick={handleClear}
            className="min-h-[36px] rounded-lg border border-border-default bg-surface-canvas px-3 py-1.5 text-xs font-medium text-text-primary hover:bg-surface-subtle"
          >
            Remove key
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          <input
            type="password"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="sk-ant-..."
            aria-label="Anthropic API key"
            className="min-h-[38px] rounded-lg border border-border-default bg-surface-canvas px-3 py-1.5 font-mono text-xs text-text-primary placeholder:text-text-muted"
          />
          {error && <p className="text-xs font-medium text-severity-high">{error}</p>}
          <button
            type="button"
            onClick={handleSave}
            disabled={!input.trim()}
            className="min-h-[36px] self-start rounded-lg bg-brand-primary px-3.5 py-1.5 text-xs font-medium text-brand-primary-fg hover:bg-brand-primary-hover disabled:cursor-not-allowed disabled:opacity-45"
          >
            Save key
          </button>
        </div>
      )}
    </div>
  );
}
