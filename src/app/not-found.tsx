import Link from "next/link";
import { AppHeader } from "@/components/AppHeader";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col bg-surface-canvas text-text-primary">
      <AppHeader />
      <main id="main-content" className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center px-6 py-16 text-center">
        <span className="rounded-full bg-surface-subtle px-3 py-1 font-mono text-xs font-semibold text-text-secondary">
          404 &middot; Page not found
        </span>
        <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-text-primary">
          We couldn&rsquo;t find that page
        </h1>
        <p className="mt-2 max-w-md text-sm text-text-secondary">
          The route you followed doesn&rsquo;t exist in the interactive atlas. Jump back to the US
          allergen map or browse methodology and documentation below.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href="/"
            className="min-h-[44px] inline-flex items-center rounded-xl bg-brand-primary px-5 py-2.5 text-sm font-semibold text-brand-primary-fg hover:bg-brand-primary-hover"
          >
            Back to map
          </Link>
          <Link
            href="/about"
            className="min-h-[44px] inline-flex items-center rounded-xl border border-border-default bg-surface-card px-5 py-2.5 text-sm font-semibold text-text-primary hover:bg-surface-subtle"
          >
            About &amp; methodology
          </Link>
        </div>
      </main>
    </div>
  );
}
