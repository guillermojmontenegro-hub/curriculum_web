"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

import type { Locale } from "@/lib/i18n";

type LanguageToggleProps = {
  locale: Locale;
  label: string;
  onClick?: () => void;
};

export function LanguageToggle({
  locale,
  label,
  onClick,
}: LanguageToggleProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const nextLocale = locale === "es" ? "en" : "es";
  const nextParams = new URLSearchParams(searchParams.toString());

  if (nextLocale === "en") {
    nextParams.set("lang", "en");
  } else {
    nextParams.delete("lang");
  }

  const href = nextParams.size
    ? `${pathname}?${nextParams.toString()}`
    : pathname;

  return (
    <Link
      href={href}
      className="language-toggle"
      aria-label={locale === "es" ? `Cambiar a ${label}` : `Switch to ${label}`}
      title={locale === "es" ? `Cambiar a ${label}` : `Switch to ${label}`}
      onClick={onClick}
    >
      <svg
        width="17"
        height="17"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="10" />
        <ellipse cx="12" cy="12" rx="4" ry="10" />
        <path d="M2 12h20" />
      </svg>
      {nextLocale.toUpperCase()}
    </Link>
  );
}
