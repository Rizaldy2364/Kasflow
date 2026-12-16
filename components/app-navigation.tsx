"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const tabs = [
  { label: "Beranda", href: "/beranda", icon: "M3 10 12 3l9 7v9a2 2 0 0 1-2 2h-5v-7h-4v7H5a2 2 0 0 1-2-2Z" },
  { label: "Riwayat", href: "/riwayat", icon: "M3 5v5h5M3 10a9 9 0 1 1 1 7M12 7v5l3 2" },
  { label: "Laporan", href: "/laporan", icon: "M4 20v-7h3v7zM10.5 20V4h3v16zM17 20V9h3v11z" },
  { label: "Pengaturan", href: "/pengaturan", icon: "M3 7h3m6 0h9M3 17h9m6 0h3M6 7a3 3 0 1 0 6 0 3 3 0 1 0-6 0m6 10a3 3 0 1 0 6 0 3 3 0 1 0-6 0" },
];

export function AppNavigation() {
  const pathname = usePathname();

  return (
    <div className="fixed inset-x-0 z-10 bottom-0 mx-auto max-w-lg border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] md:max-w-xl lg:static lg:border-0 lg:bg-transparent lg:py-4">
      {pathname === "/beranda" && (
        <div aria-hidden="true" className="absolute inset-x-0 bottom-full h-21 bg-bg lg:hidden" />
      )}
      <nav aria-label="Utama" className="grid grid-cols-4 px-1 lg:grid-cols-1 lg:gap-2 lg:px-0">
        {tabs.map(({ label, href, icon }) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className="flex min-h-19 flex-col items-center justify-center gap-1 text-xs font-medium text-text-secondary after:size-1.5 after:rounded-full aria-[current=page]:font-bold aria-[current=page]:text-text-primary aria-[current=page]:after:bg-accent hover:bg-bg hover:text-text-primary hover:underline hover:underline-offset-2 lg:min-h-12 lg:flex-row lg:justify-start lg:gap-3 lg:rounded-full lg:px-4 lg:text-sm lg:after:ml-auto lg:hover:bg-border lg:aria-[current=page]:bg-surface"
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
      {pathname !== "/catat" && (
        <Link
          href="/catat"
          className="absolute right-5 bottom-full mb-5 flex h-13 items-center gap-2 rounded-full bg-accent px-6 text-[15px] font-bold text-black shadow-md hover:brightness-110 active:scale-95 lg:static lg:mt-8 lg:justify-center lg:shadow-none"
        >
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20">
            <path d="M10 3v14M3 10h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          Catat
        </Link>
      )}
    </div>
  );
}
