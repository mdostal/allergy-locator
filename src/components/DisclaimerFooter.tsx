export function DisclaimerFooter() {
  return (
    <footer className="mt-auto border-t border-border-default bg-surface-subtle px-4 py-4 text-center text-xs text-text-muted">
      <div className="mx-auto flex max-w-4xl flex-col items-center gap-1.5">
        <p className="font-medium text-text-secondary">
          Directional, not medical advice. No place cures you — places only tax you more or less.
          Get your own panel read by an allergist and treat this map as one input among many.
        </p>
        <p className="text-xs text-text-muted">
          Built on public USDA PLANTS, GBIF, NOAA climate normals, and US Census data · Zero
          tracking · Runs in your browser.
        </p>
      </div>
    </footer>
  );
}
