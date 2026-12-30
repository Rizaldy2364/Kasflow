import type { ReactNode } from "react";
import { KashflowLogo } from "./wordmark";
import { revealCard } from "./use-reveals";

export function AccountFrame({ children }: { children: ReactNode }) {
  return (
    <main className="account-stage account-entry">
      <div className="grid w-full max-w-[460px] overflow-hidden rounded-[32px] border border-border bg-surface md:max-w-[960px] md:grid-cols-[44%_56%]">
        <div aria-hidden="true" className="account-photo" />
        <div className="relative flex min-w-0 flex-col justify-center px-5 pt-6 pb-14 md:min-h-[660px] md:px-10 md:py-16">
          <div className="relative mx-auto w-full max-w-[360px]">
            <div className="mb-5 flex items-center gap-3 text-xl font-bold tracking-tight">
              <KashflowLogo />
              <span aria-hidden="true">Kashflow</span>
            </div>
            {children}
          </div>
        </div>
      </div>
    </main>
  );
}

export function AccountForm({ title, subtitle, children }: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <AccountFrame>
      <header {...revealCard} className="mb-6">
        <h1 className="text-[40px] leading-tight tracking-tight">{title}</h1>
        <p className="mt-1 text-sm text-text-secondary">{subtitle}</p>
      </header>
      {children}
    </AccountFrame>
  );
}

