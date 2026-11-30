"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import Logo from "@/components/brand/Logo";
import { buttonStyles } from "@/components/ui";

export default function PublicHeader() {
  const pathname = usePathname();

  if (pathname?.startsWith("/login") || pathname?.startsWith("/cadastro")) {
    return null;
  }

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-surface/95 backdrop-blur supports-[backdrop-filter]:bg-surface/85">
      <div className="mx-auto flex h-16 w-full max-w-content items-center justify-between gap-3 px-gutter">
        <Link
          href="/"
          aria-label="Ir para a página inicial"
          className="shrink-0 rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-primary/30"
        >
          <Logo size="sm" />
        </Link>

        <div className="flex items-center gap-3 sm:gap-4">
          <div
            className="hidden items-center gap-2 rounded-full border border-border bg-surface-muted px-3 py-1.5 text-xs font-medium text-fg-secondary sm:inline-flex"
            aria-label="Status: Produção em tempo real"
          >
            <span
              aria-hidden
              className="size-2 shrink-0 rounded-full bg-primary"
            />
            <span>Produção em tempo real</span>
          </div>

          <Link
            href="/login"
            className={buttonStyles({
              variant: "outline",
              size: "md",
              className: "min-h-10 px-3.5 text-sm sm:px-4 sm:text-base",
            })}
          >
            Acessar plataforma
          </Link>
        </div>
      </div>
    </header>
  );
}

