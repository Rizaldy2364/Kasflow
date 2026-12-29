"use client";

import Link from "next/link";
import type { CSSProperties } from "react";
import { Skeleton } from "./motion";
import { revealCard } from "./use-reveals";
import { KashflowLogo } from "./wordmark";

function WelcomeText({ children, delay, step = 16 }: {
  children: string;
  delay: number;
  step?: number;
}) {
  return (
    <>
      <span className="sr-only">{children}</span>
      <span aria-hidden="true">
        {Array.from(children, (letter, index) => letter === " " ? " " : (
          <span key={index} className="welcome-letter"
            style={{ "--letter-delay": `${delay + index * step}ms` } as CSSProperties}>
            {letter}
          </span>
        ))}
      </span>
    </>
  );
}

export function Welcome({ loading = false }: { loading?: boolean }) {
  return (
    <main className="welcome relative isolate flex min-h-dvh flex-col items-center overflow-hidden px-6 text-center">
      {loading ? (
        <div role="status" aria-label="Memuat Kashflow" className="contents">
          <div className="w-full">
            <Skeleton className="mx-auto size-16 rounded-[18px]" />
            <Skeleton className="mx-auto mt-4 h-14 w-44" />
            <Skeleton className="mx-auto mt-3 h-10 w-48" />
          </div>
          <div className="w-full max-w-[340px]">
            <Skeleton className="h-12 rounded-full" />
            <Skeleton className="mx-auto mt-5 mb-3 h-5 w-44" />
          </div>
        </div>
      ) : (
        <>
          <div {...revealCard} className="welcome-title">
            <div aria-hidden="true"><KashflowLogo /></div>
            <h1 className="mt-4 text-[56px] leading-none tracking-tight">
              <WelcomeText delay={280} step={44}>Kashflow</WelcomeText>
            </h1>
            <p className="mt-3 text-sm leading-5 font-normal text-hero-label">
              <WelcomeText delay={640}>Kenali ke mana uangmu pergi.</WelcomeText>
              <br />
              <WelcomeText delay={1100}>Pantau sisa anggaran.</WelcomeText>
            </p>
          </div>
          <div {...revealCard} className="welcome-actions w-full max-w-[340px]">
            <Link href="/login" className="flex min-h-12 items-center justify-center rounded-full bg-(--nav-ink) font-semibold text-hero-bg">
              Masuk
            </Link>
            <p className="mt-2 text-sm text-hero-label">
              <WelcomeText delay={1840}>Belum punya akun?</WelcomeText>{" "}
              <Link href="/daftar" className="inline-block min-h-11 font-semibold leading-[44px] text-(--nav-ink) underline-offset-4 [&_.welcome-letter]:underline">
                <WelcomeText delay={2130}>Daftar sekarang</WelcomeText>
              </Link>
            </p>
          </div>
        </>
      )}
    </main>
  );
}
