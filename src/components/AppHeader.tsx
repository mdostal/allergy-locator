"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandMark } from "@/components/BrandMark";
import { ThemeToggle } from "@/components/ThemeToggle";

const NAV_ITEMS = [
  { href: "/", label: "Allergy map" },
  { href: "/care-access", label: "Care access" },
  { href: "/about", label: "About" },
];

interface Props {
  activeRoute?: string;
  title?: string;
  subtitle?: string;
}

export function AppHeader({ activeRoute, subtitle }: Props = {}) {
  const currentPath = usePathname() ?? "/";
  const rawPath = activeRoute ?? currentPath;
  const pathname =
    rawPath === "map" || rawPath === "" || rawPath === "/"
      ? "/"
      : rawPath.startsWith("/")
        ? rawPath
        : `/${rawPath}`;
  const isHome = pathname === "/";

  function isActive(href: string) {
    if (href === "/") return isHome;
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <header className="sticky top-0 z-30 border-b border-border-default bg-surface-card/95 backdrop-blur">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-brand-primary focus:px-3 focus:py-2 focus:text-xs focus:font-semibold focus:text-brand-primary-fg"
      >
        Skip to main content
      </a>
      <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2.5 rounded-lg text-text-primary hover:opacity-90"
        >
          <BrandMark size={30} />
          <div className="flex flex-col leading-tight">
            {isHome ? (
              <h1 className="font-display text-base font-bold tracking-tight text-text-primary sm:text-lg">
                Allergy Locator
              </h1>
            ) : (
              <span className="font-display text-base font-bold tracking-tight text-text-primary sm:text-lg">
                Allergy Locator
              </span>
            )}
            <span className="hidden text-xs text-text-muted sm:inline">
              {subtitle ?? "US Allergen Severity Atlas"}
            </span>
          </div>
        </Link>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <nav aria-label="Primary navigation" className="flex items-center gap-1">
            {NAV_ITEMS.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`inline-flex min-h-[40px] items-center rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                    active
                      ? "bg-brand-primary text-brand-primary-fg"
                      : "text-text-secondary hover:bg-surface-subtle hover:text-text-primary"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <a
              href="https://github.com/mdostal/allergy-locator"
              target="_blank"
              rel="noreferrer"
              className="hidden min-h-[40px] items-center rounded-lg px-2.5 py-1.5 text-xs font-medium text-text-secondary hover:bg-surface-subtle hover:text-text-primary sm:inline-flex"
            >
              GitHub
            </a>
          </nav>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
