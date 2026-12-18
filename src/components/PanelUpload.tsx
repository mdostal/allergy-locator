"use client";

import { useState } from "react";
import { ALLERGENS } from "@/lib/allergens/registry";
import { parseCsv, mergeSensitivities, type ParsedRow } from "@/lib/panel-import/parse-csv";
import { extractPanelFromFile, verifyExtraction } from "@/lib/panel-import/claude-client";
import { getStoredApiKey } from "@/lib/byo-key";

interface Props {
  onApply: (sensitivities: Record<string, number>) => void;
}

type Status = "idle" | "extracting" | "verifying" | "error";

export function PanelUpload({ onApply }: Props) {
  const [rows, setRows] = useState<ParsedRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [verified, setVerified] = useState(false);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setError(null);
    setVerified(false);

    if (/\.(csv|txt)$/i.test(file.name)) {
      const text = await file.text();
      const parsed = parseCsv(text);
      if (parsed.length === 0) {
        setError("Couldn't find any rows in that file -- expected an allergen name and a value per line.");
        return;
      }
      setRows(parsed);
      return;
    }

    if (!/\.(pdf|jpe?g|png|heic|webp)$/i.test(file.name)) {
      setError("Upload a CSV/text export, or a photo/PDF of your test results.");
      return;
    }

    const apiKey = getStoredApiKey();
    if (!apiKey) {
      setError(
        "Reading a photo or PDF needs your own Anthropic API key. Save one in About → Methodology, then try again.",
      );
      return;
    }

    try {
      setStatus("extracting");
      const draft = await extractPanelFromFile(file, apiKey);
      setRows(draft);

      setStatus("verifying");
      const checked = await verifyExtraction(file, apiKey, draft);
      setRows(checked);
      setVerified(true);
      setStatus("idle");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong reading that file.");
      setStatus("error");
    }
  }

  function updateRow(index: number, changes: Partial<ParsedRow>) {
    setRows((prev) => (prev ? prev.map((row, i) => (i === index ? { ...row, ...changes } : row)) : prev));
  }

  function handleApply() {
    if (!rows) return;
    onApply(mergeSensitivities(rows));
    setRows(null);
    setVerified(false);
  }

  const matchedCount = rows?.filter((r) => r.allergenId).length ?? 0;

  const matchedIdCounts = new Map<string, number>();
  for (const row of rows ?? []) {
    if (row.allergenId) matchedIdCounts.set(row.allergenId, (matchedIdCounts.get(row.allergenId) ?? 0) + 1);
  }
  const hasCollisions = [...matchedIdCounts.values()].some((count) => count > 1);

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border-default bg-surface-card p-4 text-sm shadow-sm">
      <div>
        <h3 className="font-semibold text-text-primary">Upload your allergy test</h3>
        <p className="mt-1 text-xs leading-relaxed text-text-muted">
          Upload a CSV/text export, or a photo/PDF of your results, instead of setting sliders by
          hand. Review and fix any row before applying. Photos/PDFs are read directly via your own
          saved API key (About &rarr; Methodology) and never stored by this project.
        </p>
      </div>

      <input
        type="file"
        accept=".csv,.txt,.pdf,.jpg,.jpeg,.png,.heic,.webp,text/csv,text/plain,application/pdf,image/*"
        onChange={handleFileChange}
        aria-label="Upload allergy test file"
        className="w-full rounded-lg border border-dashed border-border-strong bg-surface-canvas p-2 text-xs text-text-secondary file:mr-3 file:rounded-md file:border-0 file:bg-surface-subtle file:px-2.5 file:py-1 file:text-xs file:font-medium file:text-text-primary hover:file:bg-border-default"
      />

      {status === "extracting" && (
        <p className="text-xs text-text-muted">Reading your file with Claude…</p>
      )}
      {status === "verifying" && (
        <p className="text-xs text-text-muted">
          Double-checking that extraction against the original…
        </p>
      )}
      {error && <p className="text-xs font-medium text-severity-high">{error}</p>}

      {rows && (
        <div className="flex flex-col gap-2">
          <p className="text-xs text-text-secondary">
            {matchedCount} of {rows.length} rows matched automatically
            {verified && " (verified against the original)"}. Review and fix anything below, then
            apply.
          </p>
          {hasCollisions && (
            <p className="text-xs font-medium text-severity-moderate">
              Some rows matched the same allergen (e.g. multiple grass species) — the highest value
              among them will be applied.
            </p>
          )}
          <div className="max-h-64 overflow-y-auto rounded-lg border border-border-default">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-surface-subtle">
                <tr className="text-text-secondary">
                  <th className="px-2 py-1.5 font-medium">From file</th>
                  <th className="px-2 py-1.5 font-medium">Matched to</th>
                  <th className="px-2 py-1.5 font-medium">Sensitivity</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, i) => (
                  <tr key={i} className="border-t border-border-subtle">
                    <td className="px-2 py-1.5 text-text-primary">
                      {row.rawName}
                      {row.confidence === "alias" && (
                        <span className="ml-1 text-text-muted" title="Matched by a common alternate name — double check">
                          ~
                        </span>
                      )}
                    </td>
                    <td className="px-2 py-1.5">
                      <select
                        value={row.allergenId ?? ""}
                        onChange={(e) => updateRow(i, { allergenId: e.target.value || null })}
                        aria-label={`Match for ${row.rawName}`}
                        className={`rounded-md border bg-surface-canvas px-1.5 py-1 text-xs text-text-primary ${
                          row.allergenId ? "border-border-default" : "border-severity-high"
                        }`}
                      >
                        <option value="">Not matched -- pick one</option>
                        {ALLERGENS.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-2 py-1.5">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={row.sensitivity}
                        onChange={(e) => updateRow(i, { sensitivity: Number(e.target.value) })}
                        aria-label={`Sensitivity for ${row.rawName}`}
                        className="w-16 rounded-md border border-border-default bg-surface-canvas px-1.5 py-1 font-mono text-xs tabular-nums text-text-primary"
                      />
                      {!Number.isNaN(Number(row.rawValue)) && Number(row.rawValue) <= 6 && (
                        <span
                          className="ml-1 text-text-muted"
                          title={`Raw value "${row.rawValue}" was assumed to be a 0-6 immunoassay class and converted to ${row.sensitivity}. If your report uses a different scale, edit the number directly.`}
                        >
                          ⓘ
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button
            type="button"
            onClick={handleApply}
            disabled={matchedCount === 0}
            className="min-h-[36px] self-start rounded-lg bg-brand-primary px-3.5 py-1.5 text-xs font-medium text-brand-primary-fg hover:bg-brand-primary-hover disabled:cursor-not-allowed disabled:opacity-45"
          >
            Apply {matchedCount} matched allergen{matchedCount === 1 ? "" : "s"} to your profile
          </button>
        </div>
      )}
    </div>
  );
}
