"use client";

import { createContext, useRef, type CSSProperties, type RefObject } from "react";
import { Wordmark } from "./wordmark";
import Link from "next/link";
import { usePathname } from "next/navigation";

type BlockNavigation = (href: string) => void;
export const NavigationGuard = createContext<RefObject<BlockNavigation | null> | null>(null);

const tabs = [
  { label: "Beranda", href: "/beranda", icon: "M3 10 12 3l9 7v9a2 2 0 0 1-2 2h-5v-7h-4v7H5a2 2 0 0 1-2-2Z" },
  { label: "Riwayat", href: "/riwayat", icon: "M3 5v5h5M3 10a9 9 0 1 1 1 7M12 7v5l3 2" },
  { label: "Laporan", href: "/laporan", icon: "M4 20v-7h3v7zM10.5 20V4h3v16zM17 20V9h3v11z" },
  { label: "Akun", href: "/akun", icon: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM15.5 9a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0ZM5 19c2-6 12-6 14 0" },
];

type Account = { name: string; email: string };
export const AccountContext = createContext<Account | null>(null);

export function AppShell({ children, account }: { children: React.ReactNode; account?: Account }) {
  const pathname = usePathname();
  const guard = useRef<BlockNavigation | null>(null);
  if (pathname === "/catat" || pathname === "/sesuaikan") return <main>{children}</main>;

  return (
    <div data-history={pathname === "/riwayat" || undefined} className="app-shell data-history:max-lg:pt-3 data-history:md:max-lg:max-w-[960px] data-history:max-lg:[&>header>p]:hidden relative mx-auto w-full max-w-lg px-5 pt-5 pb-[calc(176px+env(safe-area-inset-bottom))] md:max-w-xl lg:grid lg:max-w-none lg:grid-cols-[224px_minmax(0,1fr)] lg:p-0 xl:grid-cols-[256px_minmax(0,1fr)]">
      <header className="lg:sticky lg:top-0 lg:h-dvh lg:overflow-y-auto lg:border-r lg:border-border lg:pt-11 lg:px-6 xl:px-8">
        <Wordmark />
        <AppNavigation pathname={pathname} guard={guard} />
      </header>
      <main className="lg:relative lg:mx-auto lg:w-full lg:max-w-[1280px] lg:px-6 lg:py-10 xl:px-10">
        <span id="deletion-status" role="status" className="sr-only" />
        <NavigationGuard value={guard}>
          <AccountContext value={account ?? null}>{children}</AccountContext>
        </NavigationGuard>
      </main>
    </div>
  );
}

function AppNavigation({ pathname, guard }: { pathname: string; guard: RefObject<BlockNavigation | null> }) {
  function navigate(event: { preventDefault: () => void }, href: string) {
    if (!guard.current) return;
    event.preventDefault();
    if (href !== pathname) guard.current(href);
  }
  const current = pathname === "/akun/pengaturan" ? "/akun" : pathname;
  const index = tabs.findIndex(tab => tab.href === current);

  return (
    <div className="[.app-shell[data-history]_&]:md:max-lg:max-w-[960px] fixed inset-x-0 z-10 bottom-0 mx-auto max-w-lg border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] md:max-w-xl lg:static lg:border-0 lg:bg-transparent lg:py-4">
      {(pathname === "/beranda" || current === "/akun") && (
        <div aria-hidden="true" className="absolute inset-x-0 bottom-full h-21 bg-bg lg:hidden" />
      )}
      <nav aria-label="Utama" className="relative mx-1 grid grid-cols-4 lg:mx-0 lg:grid-cols-1 lg:gap-2">
        {index >= 0 && (
          <span
            aria-hidden="true"
            style={{ "--tab": index } as CSSProperties}
            className="menu-marker pointer-events-none absolute bottom-3 left-0 z-10 flex w-1/4 justify-center lg:top-0 lg:h-12 lg:w-full lg:items-center lg:justify-end lg:pr-4"
          >
            <span className="size-1.5 rounded-full bg-accent" />
          </span>
        )}
        {tabs.map(({ label, href, icon }) => {
          const active = current === href;
          return (
            <Link
              key={href}
              href={href}
              onNavigate={event => navigate(event, href)}
              aria-current={active ? "page" : undefined}
              className="flex min-h-19 flex-col items-center justify-center gap-1 text-xs font-medium text-text-secondary pb-2.5 lg:pb-0 aria-[current=page]:font-bold aria-[current=page]:text-text-primary hover:bg-bg hover:text-text-primary hover:underline hover:underline-offset-2 lg:min-h-12 lg:flex-row lg:justify-start lg:gap-3 lg:rounded-full lg:px-4 lg:text-sm lg:hover:bg-border lg:aria-[current=page]:bg-surface"
            >
              <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none"
                stroke="currentColor" strokeWidth={active ? 2.2 : 1.7} strokeLinecap="round" strokeLinejoin="round">
                <path d={icon} />
              </svg>
              {label}
            </Link>
          );
        })}
      </nav>
      <Link
        href="/catat"
        onNavigate={event => navigate(event, "/catat")}
        className="absolute right-5 bottom-full mb-5 flex h-13 max-lg:w-32 items-center justify-center gap-2 rounded-full bg-accent px-6 text-[15px] font-bold text-black shadow-md hover:brightness-110 lg:static lg:mt-8 lg:shadow-none"
      >
        <svg aria-hidden="true" width="20" height="20" className="shrink-0" viewBox="0 0 20 20">
          <path d="M10 3v14M3 10h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <span className="w-12">Catat</span>
      </Link>
    </div>
  );
}
