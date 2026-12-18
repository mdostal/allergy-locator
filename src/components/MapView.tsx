"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import cities from "@data/cities.json";
import { AllergenToggleList } from "@/components/AllergenToggleList";
import { SensitivitySliders } from "@/components/SensitivitySliders";
import { UsMap } from "@/components/UsMap";
import { CompositeMap } from "@/components/CompositeMap";
import { ProfileOverlayMap } from "@/components/ProfileOverlayMap";
import { GradientLegend } from "@/components/GradientLegend";
import { StateDetailPanel } from "@/components/StateDetailPanel";
import { TimeframeControl } from "@/components/TimeframeControl";
import { YearPlayback } from "@/components/YearPlayback";
import { ReportPanel } from "@/components/ReportPanel";
import { TripPlanner } from "@/components/TripPlanner";
import { PanelUpload } from "@/components/PanelUpload";
import { AllergyHistoryChart } from "@/components/AllergyHistoryChart";
import { ProfileManager } from "@/components/ProfileManager";
import { ProfileCompare, type CompareView } from "@/components/ProfileCompare";
import { AdvancedControls } from "@/components/AdvancedControls";
import { ChatSearch } from "@/components/ChatSearch";
import { getAllergen } from "@/lib/allergens/registry";
import { getSeverity } from "@/lib/severity/score";
import { getComposite } from "@/lib/severity/composite";
import { compositeColor, getIntensityColorizer } from "@/lib/severity/palette";
import { MONTH_NAMES } from "@/lib/severity/season";
import {
  buildQueryString,
  decodeState,
  parseCompareParams,
  parseHumanState,
  URL_STATE_PARAM,
  type UrlState,
} from "@/lib/url-state";
import { DEFAULT_MODEL_SETTINGS, type ModelSettings } from "@/lib/model-settings";
import { addPanelSnapshot, getPanelHistory, type PanelSnapshot } from "@/lib/panel-history";
import { getSavedProfiles, type SavedProfile } from "@/lib/profiles";
import authorPreset from "@data/presets/author.json";

const CITIES_BY_STATE = (() => {
  const grouped = new Map<string, typeof cities>();
  for (const city of [...cities].sort((a, b) => a.city.localeCompare(b.city))) {
    const list = grouped.get(city.state) ?? [];
    list.push(city);
    grouped.set(city.state, list);
  }
  return [...grouped.entries()].sort(([a], [b]) => a.localeCompare(b));
})();

export function MapView() {
  const [mode, setMode] = useState<UrlState["mode"]>("overlay");
  const [active, setActive] = useState<Set<string>>(() => new Set());
  const [sensitivities, setSensitivities] = useState<Record<string, number>>({});
  const [month, setMonth] = useState<number | null>(null);
  const [selectedCityId, setSelectedCityId] = useState<string | null>(null);
  const [hydratedFromUrl, setHydratedFromUrl] = useState(false);
  const [advancedMode, setAdvancedMode] = useState(false);
  const [settings, setSettings] = useState<ModelSettings>(DEFAULT_MODEL_SETTINGS);
  const [panelHistory, setPanelHistory] = useState<PanelSnapshot[]>([]);
  const [savedProfiles, setSavedProfiles] = useState<SavedProfile[]>([]);
  const [compareIds, setCompareIds] = useState<Set<string>>(new Set());
  const [compareView, setCompareView] = useState<CompareView>("max");
  const [copiedLink, setCopiedLink] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [tableOpen, setTableOpen] = useState(false);

  /* eslint-disable-next-line react-hooks/set-state-in-effect */
  useEffect(() => setPanelHistory(getPanelHistory()), []);
  /* eslint-disable-next-line react-hooks/set-state-in-effect */
  useEffect(() => setSavedProfiles(getSavedProfiles()), []);

  /* eslint-disable react-hooks/set-state-in-effect -- one-time client-only URL read on mount */
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const decoded = params.has(URL_STATE_PARAM)
      ? decodeState(params.get(URL_STATE_PARAM))
      : (parseHumanState(params) ?? decodeState(null));
    setMode(decoded.mode);
    setActive(decoded.active);
    setSensitivities(decoded.sensitivities);
    setMonth(decoded.month);

    const compare = parseCompareParams(params);
    if (compare) {
      setCompareIds(new Set(compare.ids));
      if (compare.view === "max" || compare.view === "noisy-or" || compare.view === "side-by-side") {
        setCompareView(compare.view);
      }
    }

    setHydratedFromUrl(true);
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  useEffect(() => {
    if (!hydratedFromUrl) return;
    const query = buildQueryString(
      { mode, active, sensitivities, month },
      { ids: [...compareIds], view: compareView },
    );
    window.history.replaceState(null, "", query);
  }, [hydratedFromUrl, mode, active, sensitivities, month, compareIds, compareView]);

  const toggleAllergen = useCallback((id: string) => {
    setActive((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  const toggleAllergenGroup = useCallback((ids: string[], enable: boolean) => {
    setActive((prev) => {
      const next = new Set(prev);
      for (const id of ids) {
        if (enable) next.add(id);
        else next.delete(id);
      }
      return next;
    });
  }, []);

  const handleCopyLink = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      setCopiedLink(false);
    }
  }, []);

  // Power-user keyboard shortcuts (ignored while typing inside form controls)
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target?.isContentEditable) {
        if (e.key === "Escape") {
          target?.blur();
          setShowShortcuts(false);
        }
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === "?") {
        e.preventDefault();
        setShowShortcuts((v) => !v);
      } else if (e.key === "/") {
        e.preventDefault();
        document.getElementById("allergen-filter-input")?.focus();
      } else if (e.key === "j" || e.key === "J") {
        e.preventDefault();
        document.getElementById("map-jump-city")?.focus();
      } else if (e.key === "t" || e.key === "T") {
        e.preventDefault();
        document.getElementById("timeframe-select")?.focus();
      } else if (e.key === "c" || e.key === "C") {
        handleCopyLink();
      } else if (e.key === "Escape") {
        if (showShortcuts) {
          setShowShortcuts(false);
        } else if (selectedCityId) {
          setSelectedCityId(null);
        }
      } else if (e.key === "g" || e.key === "G") {
        setMode("overlay");
        toggleAllergen("grass");
      } else if (e.key === "m" || e.key === "M") {
        setMode((prev) => (prev === "overlay" ? "composite" : "overlay"));
      } else if (e.key === "ArrowRight") {
        setMonth((prev) => (prev === null ? 1 : prev === 12 ? 1 : prev + 1));
      } else if (e.key === "ArrowLeft") {
        setMonth((prev) => (prev === null ? 12 : prev === 1 ? 12 : prev - 1));
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showShortcuts, selectedCityId, toggleAllergen, handleCopyLink]);

  const clearActiveAllergens = useCallback(() => {
    setActive(new Set());
  }, []);

  const setSensitivity = useCallback((id: string, value: number) => {
    setSensitivities((prev) => ({ ...prev, [id]: value }));
  }, []);

  const clearSensitivities = useCallback(() => {
    setSensitivities({});
  }, []);

  const loadAuthorPreset = useCallback(() => {
    setSensitivities(authorPreset.sensitivities);
  }, []);

  const applyChatState = useCallback((state: UrlState) => {
    setMode(state.mode);
    setActive(state.active);
    setSensitivities(state.sensitivities);
    if (state.month !== null) setMonth(state.month);
  }, []);

  const toggleCompareProfile = useCallback((id: string) => {
    setCompareIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  const applyUploadedPanel = useCallback((uploaded: Record<string, number>) => {
    setSensitivities((prev) => ({ ...prev, ...uploaded }));
    addPanelSnapshot(uploaded);
    setPanelHistory(getPanelHistory());
  }, []);

  const compareProfiles = useMemo(
    () => savedProfiles.filter((p) => compareIds.has(p.id)),
    [savedProfiles, compareIds],
  );
  const comparing = compareProfiles.length >= 2;

  const activeAllergenDefs = useMemo(
    () =>
      Array.from(active)
        .map((id) => getAllergen(id))
        .filter((allergen): allergen is NonNullable<typeof allergen> => allergen !== undefined),
    [active],
  );

  const rankedCities = useMemo(() => {
    if (!tableOpen) return [];
    const activeIds = Array.from(active);
    const hasSens = Object.values(sensitivities).some((v) => v > 0);
    const rows: Array<{ id: string; city: string; state: string; score: number }> = [];

    for (const c of cities) {
      let score: number | null = null;
      if (mode === "composite") {
        if (!hasSens) continue;
        score =
          getComposite(sensitivities, c.id, month ?? undefined, {
            seasonStrength: settings.seasonStrength,
            combinationMethod: settings.combinationMethod,
          })?.value ?? null;
      } else if (activeIds.length > 0) {
        let maxVal = -1;
        for (const id of activeIds) {
          const s = getSeverity(id, c.id, month ?? undefined, settings.seasonStrength)?.value ?? null;
          if (s !== null && s > maxVal) maxVal = s;
        }
        if (maxVal >= 0) score = maxVal;
      }
      if (score !== null) {
        rows.push({ id: c.id, city: c.city, state: c.state, score });
      }
    }
    return rows.sort((a, b) => a.score - b.score);
  }, [tableOpen, mode, active, sensitivities, month, settings]);

  function handleExportCsv() {
    if (rankedCities.length === 0) return;
    const header = "rank,city,state,score";
    const body = rankedCities
      .map((r, i) => `${i + 1},"${r.city}",${r.state},${r.score}`)
      .join("\n");
    const blob = new Blob([`${header}\n${body}\n`], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `allergy-locator-${mode}-${month ?? "annual"}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const legend =
    mode === "composite" ? (
      <GradientLegend
        label={
          comparing && compareView !== "side-by-side"
            ? `Combined score (${compareView === "max" ? "worst-case" : "noisy-OR"})`
            : "Your composite score"
        }
        colorForValue={compositeColor}
        badge="Colorblind-safe"
      />
    ) : activeAllergenDefs.length > 0 ? (
      <div className="flex flex-col gap-2.5">
        {activeAllergenDefs.map((allergen) => (
          <GradientLegend
            key={allergen.id}
            label={`${allergen.label} severity`}
            colorForValue={getIntensityColorizer(allergen.color)}
          />
        ))}
      </div>
    ) : (
      <p className="text-xs text-text-muted">
        Select an allergen layer or switch to{" "}
        <strong className="font-semibold text-text-primary">My map</strong> to shade the US.
      </p>
    );

  const timeframeLabel = month === null ? "Annual average" : MONTH_NAMES[month - 1];
  const liveStatus =
    mode === "overlay"
      ? activeAllergenDefs.length === 0
        ? `No allergen layers active · ${timeframeLabel}`
        : `Showing ${activeAllergenDefs.map((a) => a.label).join(", ")} · ${timeframeLabel}`
      : comparing
        ? `Comparing ${compareProfiles.length} profiles (${compareView}) · ${timeframeLabel}`
        : `Personal composite map · ${timeframeLabel}`;

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-4 py-4 sm:px-6 sm:py-5">
      {/* Crisp page title heading for clear landmark/screen-reader outline */}
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display text-xl font-bold tracking-tight text-text-primary sm:text-2xl">
          US Allergen Severity Atlas
        </h2>
        <p className="text-xs text-text-muted">
          168 US cities &middot; 29 modeled allergens &middot; Directional climate model
        </p>
      </div>

      <div className="flex flex-col gap-5 md:flex-row md:items-start">
        {/* Map canvas column first on mobile so the US map sits immediately above the fold */}
        <div className="order-1 flex min-w-0 flex-1 flex-col gap-4 md:order-2">
          <section
            aria-labelledby="map-section-heading"
            className="flex flex-col gap-3 rounded-2xl border border-border-default bg-surface-card p-3 shadow-sm sm:p-4"
          >
            <h2 id="map-section-heading" className="sr-only">
              Interactive US allergen map
            </h2>

            {/* Quick-start bar shown right at top when no layer is active yet */}
            {mode === "overlay" && active.size === 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border-subtle bg-surface-subtle/75 px-3 py-2">
                <p className="text-xs font-medium text-text-secondary">
                  Quick start — shade the map:
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleAllergen("grass")}
                    className="ui-press min-h-[36px] rounded-lg bg-brand-primary px-3 py-1.5 text-xs font-semibold text-brand-primary-fg hover:bg-brand-primary-hover"
                  >
                    Show Grass
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleAllergen("ragweed")}
                    className="ui-press min-h-[36px] rounded-lg border border-border-default bg-surface-card px-3 py-1.5 text-xs font-medium text-text-primary hover:bg-surface-subtle"
                  >
                    Show Ragweed
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode("composite")}
                    className="ui-press min-h-[36px] rounded-lg border border-border-default bg-surface-card px-3 py-1.5 text-xs font-medium text-text-primary hover:bg-surface-subtle"
                  >
                    Build My map
                  </button>
                </div>
              </div>
            )}

            {/* Single DOM tree: on mobile map sits above secondary toolbar via CSS order; zero duplicate IDs */}
            <div className="flex flex-col gap-3">
              <div className="order-1 min-w-[13rem] max-w-md">{legend}</div>

              <div className="order-4 flex flex-wrap items-center justify-between gap-2 md:order-2">
                <div className="flex flex-wrap items-center gap-2">
                  <label className="sr-only" htmlFor="map-jump-city">
                    Jump to city
                  </label>
                  <select
                    id="map-jump-city"
                    aria-label="Jump to city"
                    value={selectedCityId ?? ""}
                    onChange={(e) => setSelectedCityId(e.target.value || null)}
                    className="min-h-[40px] max-w-[11rem] rounded-lg border border-border-default bg-surface-canvas px-2.5 py-1.5 text-xs font-medium text-text-primary"
                  >
                    <option value="">Jump to city…</option>
                    {CITIES_BY_STATE.map(([state, list]) => (
                      <optgroup key={state} label={state}>
                        {list.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.city}, {c.state}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                  <YearPlayback month={month} onMonthChange={setMonth} />
                  <TimeframeControl month={month} onChange={setMonth} />
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="ui-press inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-border-default bg-surface-canvas px-3 py-1.5 text-xs font-medium text-text-secondary hover:bg-surface-subtle hover:text-text-primary"
                  >
                    {copiedLink && (
                      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                        <path
                          d="M3 8.5L6.5 12L13 4.5"
                          stroke="var(--brand-primary)"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    )}
                    <span>{copiedLink ? "Link copied" : "Copy link"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowShortcuts((v) => !v)}
                    aria-expanded={showShortcuts}
                    aria-label="Keyboard shortcuts"
                    title="Keyboard shortcuts (?)"
                    className="ui-press inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-border-default bg-surface-canvas font-mono text-xs font-semibold text-text-secondary hover:bg-surface-subtle hover:text-text-primary"
                  >
                    ?
                  </button>
                </div>
              </div>

              {/* Inline shortcuts drawer (no fixed scrim artifact!) */}
              {showShortcuts && (
                <div
                  role="region"
                  aria-label="Keyboard shortcuts"
                  className="order-5 rounded-xl border border-border-strong bg-surface-subtle/75 p-3.5 text-xs md:order-3"
                >
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <h3 className="font-semibold text-text-primary">Keyboard shortcuts</h3>
                    <button
                      type="button"
                      onClick={() => setShowShortcuts(false)}
                      className="rounded-md px-2 py-1 text-xs font-medium text-text-link hover:underline"
                    >
                      Close (Esc)
                    </button>
                  </div>
                  <dl className="grid grid-cols-1 gap-x-6 gap-y-1.5 sm:grid-cols-2">
                    {[
                      ["G", "Toggle Grass layer"],
                      ["M", "Switch Overlays / My map"],
                      ["← / →", "Step month backward / forward"],
                      ["/", "Focus allergen search filter"],
                      ["J", "Jump to a US city"],
                      ["T", "Focus Timeframe selector"],
                      ["C", "Copy shareable link"],
                      ["? / Esc", "Toggle or close shortcuts"],
                    ].map(([key, desc]) => (
                      <div key={key} className="flex items-center justify-between gap-2">
                        <dt className="text-text-secondary">{desc}</dt>
                        <dd className="rounded border border-border-default bg-surface-card px-1.5 py-0.5 font-mono text-xs font-semibold text-text-primary">
                          {key}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}

              {/* The US Map itself */}
              <div className="order-2 md:order-4">
                {mode === "overlay" ? (
                  <UsMap
                    active={active}
                    onSelectCity={setSelectedCityId}
                    selectedCityId={selectedCityId}
                    month={month}
                    settings={settings}
                  />
                ) : comparing && compareView === "side-by-side" ? (
                  <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                    {compareProfiles.slice(0, 2).map((profile) => (
                      <div key={profile.id} className="flex flex-col gap-1.5">
                        <p className="text-xs font-semibold text-text-secondary">{profile.name}</p>
                        <CompositeMap
                          sensitivities={profile.sensitivities}
                          onSelectCity={setSelectedCityId}
                          selectedCityId={selectedCityId}
                          month={month}
                          settings={settings}
                        />
                      </div>
                    ))}
                  </div>
                ) : comparing ? (
                  <ProfileOverlayMap
                    profiles={compareProfiles}
                    combination={compareView === "side-by-side" ? "max" : compareView}
                    onSelectCity={setSelectedCityId}
                    selectedCityId={selectedCityId}
                    month={month}
                    settings={settings}
                  />
                ) : (
                  <CompositeMap
                    sensitivities={sensitivities}
                    onSelectCity={setSelectedCityId}
                    selectedCityId={selectedCityId}
                    month={month}
                    settings={settings}
                  />
                )}
              </div>
            </div>

            <div
              aria-live="polite"
              className="flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle pt-2.5 text-xs text-text-muted"
            >
              <span>{liveStatus}</span>
              <span>Directional climate model — see disclaimer below</span>
            </div>

            {/* Accessible tabular ranking & CSV export alternative to visual map */}
            <details
              open={tableOpen}
              onToggle={(e) => setTableOpen((e.currentTarget as HTMLDetailsElement).open)}
              className="rounded-xl border border-border-subtle bg-surface-canvas"
            >
              <summary className="cursor-pointer select-none px-3 py-2.5 text-xs font-semibold text-text-secondary hover:text-text-primary">
                City rankings table &amp; CSV export (168 cities)
              </summary>
              <div className="border-t border-border-subtle p-3">
                {rankedCities.length === 0 ? (
                  <p className="text-xs text-text-muted">
                    Turn on an allergen layer or set sensitivities in My map to rank all 168 cities.
                  </p>
                ) : (
                  <div className="flex flex-col gap-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs text-text-secondary">
                        Showing lowest and highest of {rankedCities.length} cities ({timeframeLabel})
                      </span>
                      <button
                        type="button"
                        onClick={handleExportCsv}
                        className="min-h-[36px] rounded-lg border border-border-default bg-surface-card px-3 py-1 text-xs font-medium text-text-primary hover:bg-surface-subtle"
                      >
                        Export CSV
                      </button>
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="overflow-hidden rounded-lg border border-border-default">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-surface-subtle text-text-secondary">
                            <tr>
                              <th className="px-2.5 py-1.5 font-semibold">Lowest exposure</th>
                              <th className="px-2.5 py-1.5 text-right font-semibold">Score</th>
                            </tr>
                          </thead>
                          <tbody>
                            {rankedCities.slice(0, 8).map((r) => (
                              <tr key={r.id} className="border-t border-border-subtle">
                                <td className="px-2.5 py-1.5">
                                  <button
                                    type="button"
                                    onClick={() => setSelectedCityId(r.id)}
                                    className="text-left font-medium text-text-link hover:underline"
                                  >
                                    {r.city}, {r.state}
                                  </button>
                                </td>
                                <td className="px-2.5 py-1.5 text-right font-mono tabular-nums text-text-primary">
                                  {r.score}/100
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      <div className="overflow-hidden rounded-lg border border-border-default">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-surface-subtle text-text-secondary">
                            <tr>
                              <th className="px-2.5 py-1.5 font-semibold">Highest exposure</th>
                              <th className="px-2.5 py-1.5 text-right font-semibold">Score</th>
                            </tr>
                          </thead>
                          <tbody>
                            {[...rankedCities].reverse().slice(0, 8).map((r) => (
                              <tr key={r.id} className="border-t border-border-subtle">
                                <td className="px-2.5 py-1.5">
                                  <button
                                    type="button"
                                    onClick={() => setSelectedCityId(r.id)}
                                    className="text-left font-medium text-text-link hover:underline"
                                  >
                                    {r.city}, {r.state}
                                  </button>
                                </td>
                                <td className="px-2.5 py-1.5 text-right font-mono tabular-nums text-text-primary">
                                  {r.score}/100
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </details>
          </section>

          {/* Secondary My map planning & profile tools in a spacious 2-column grid */}
          {mode === "composite" && (
            <section
              aria-labelledby="personal-tools-heading"
              className="flex flex-col gap-3"
            >
              <h2
                id="personal-tools-heading"
                className="text-sm font-semibold text-text-primary"
              >
                Personal map tools
              </h2>
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <div className="flex flex-col gap-4">
                  <PanelUpload onApply={applyUploadedPanel} />
                  <AllergyHistoryChart history={panelHistory} />
                  <ProfileManager
                    sensitivities={sensitivities}
                    onLoad={setSensitivities}
                    profiles={savedProfiles}
                    onProfilesChange={setSavedProfiles}
                  />
                  <ProfileCompare
                    profiles={savedProfiles}
                    selectedIds={compareIds}
                    onToggle={toggleCompareProfile}
                    view={compareView}
                    onViewChange={setCompareView}
                  />
                </div>
                <div className="flex flex-col gap-4">
                  <ReportPanel sensitivities={sensitivities} />
                  <TripPlanner sensitivities={sensitivities} settings={settings} />
                </div>
              </div>
            </section>
          )}
        </div>

        {/* Sidebar controls */}
        <aside
          aria-label="Allergen controls"
          className="order-2 flex w-full flex-col gap-4 md:order-1 md:w-72 md:flex-shrink-0 lg:w-80"
        >
          <div
            role="radiogroup"
            aria-label="Map mode"
            className="grid grid-cols-2 gap-1 rounded-xl border border-border-default bg-surface-card p-1 shadow-sm"
          >
            <button
              type="button"
              role="radio"
              aria-checked={mode === "overlay"}
              onClick={() => setMode("overlay")}
              className={`ui-press min-h-[44px] rounded-lg px-3 py-1.5 text-sm font-medium ${
                mode === "overlay"
                  ? "bg-brand-primary text-brand-primary-fg shadow-xs"
                  : "text-text-secondary hover:bg-surface-subtle hover:text-text-primary"
              }`}
            >
              Allergen overlays
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={mode === "composite"}
              onClick={() => setMode("composite")}
              className={`ui-press min-h-[44px] rounded-lg px-3 py-1.5 text-sm font-medium ${
                mode === "composite"
                  ? "bg-brand-primary text-brand-primary-fg shadow-xs"
                  : "text-text-secondary hover:bg-surface-subtle hover:text-text-primary"
              }`}
            >
              My map
            </button>
          </div>

          <StateDetailPanel
            cityId={selectedCityId}
            mode={mode}
            activeAllergenIds={Array.from(active)}
            sensitivities={sensitivities}
            month={month}
            settings={settings}
          />

          {mode === "overlay" ? (
            <AllergenToggleList
              active={active}
              onToggle={toggleAllergen}
              onToggleGroup={toggleAllergenGroup}
              onClearAll={clearActiveAllergens}
            />
          ) : (
            <SensitivitySliders
              sensitivities={sensitivities}
              onChange={setSensitivity}
              onApplyBulk={setSensitivities}
              onLoadPreset={loadAuthorPreset}
              onClearAll={clearSensitivities}
            />
          )}

          {/* Unified More tools card: plain-language ask + live model controls */}
          <div className="divide-y divide-border-subtle rounded-xl border border-border-default bg-surface-card shadow-sm">
            <details>
              <summary className="cursor-pointer select-none px-4 py-3 text-xs font-semibold uppercase tracking-wide text-text-secondary hover:text-text-primary">
                Ask in plain language (uses your API key)
              </summary>
              <div className="px-4 pb-4 pt-1">
                <ChatSearch onApply={applyChatState} />
              </div>
            </details>

            <div className="p-3.5">
              <button
                type="button"
                onClick={() => setAdvancedMode((v) => !v)}
                className="text-left text-xs font-semibold uppercase tracking-wide text-text-link hover:underline"
              >
                {advancedMode ? "Hide" : "Show"} advanced (model formulas + variables)
              </button>
              {advancedMode && (
                <div className="mt-3">
                  <AdvancedControls settings={settings} onChange={setSettings} />
                </div>
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
