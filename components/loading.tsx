"use client";

import { usePathname } from "next/navigation";
import { AccountFrame } from "./auth-shell";
import { SavingsSkeleton } from "@/app/(app)/tabungan/savings";
import { SettingsSkeleton } from "@/app/(app)/pengaturan/sections";
import { FundsCard } from "@/app/(app)/beranda/funds-card";
import { Monthly } from "@/app/(app)/laporan/report";
import { AppShell } from "./app-navigation";
import { BudgetTips } from "@/components/budget-tips";
import { Skeleton, SkeletonRows } from "./motion";

export function DashboardSkeleton() {
  return (
    <div role="status" aria-label="Memuat Beranda">
      <div className="mb-6 flex h-[46px] items-center gap-3 lg:mb-7">
        <Skeleton className="size-11" />
        <div><Skeleton className="mb-1 h-3 w-24" /><Skeleton className="h-6 w-32" /></div>
        <Skeleton className="ml-auto size-11" />
      </div>
      <div className="home-grid grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] xl:gap-8">
        <div className="grid content-start gap-6 xl:gap-8">
          <div className="home-balance @container bg-hero-bg">
            <div className="flex justify-between"><Skeleton className="h-4 w-24" /><Skeleton className="h-4 w-24" /></div>
            <Skeleton className="mt-2 mb-1.5 h-[52px] w-3/4" />
            <div className="flex h-11 items-center justify-between">
              <Skeleton className="h-10 w-1/2" /><Skeleton className="h-6 w-20" />
            </div>
            <Skeleton className="mt-[18px] h-1.5" />
            <Skeleton className="mt-2.5 h-4 @max-[315px]:h-8" />
            <div className="mt-5 grid grid-cols-2 gap-6 border-t border-border pt-4">
              <Skeleton className="h-[42px]" /><Skeleton className="h-[42px]" />
            </div>
          </div>
          <div className="spending-panel">
            <div className="mb-3.5 flex h-[50px] items-center justify-between gap-2"><Skeleton className="h-10 w-36" /><Skeleton className="h-[50px] w-24 rounded-full" /></div>
            <Skeleton className="h-[150px] lg:h-[clamp(150px,22vh,270px)]" />
            <Skeleton className="mt-2 h-4" />
          </div>
          <FundsCard />
        </div>
        <div className="max-lg:order-last lg:rounded-[32px] lg:bg-surface lg:p-6 xl:p-8">
          <Skeleton className="my-3.5 h-4 w-36" />
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i} className="flex h-16 items-center gap-3.5">
              <Skeleton className="size-[42px]" /><Skeleton className="h-9 w-1/3" /><Skeleton className="ml-auto h-4 w-16" />
            </div>
          ))}
        </div>
        <BudgetTips />
      </div>
    </div>
  );
}

export function HistorySkeleton() {
  return (
    <>
      <div role="status" aria-label="Memuat ringkasan" className="history-summary mt-4 mb-7 lg:col-start-2 lg:row-span-2 lg:row-start-2 lg:my-0">
        <div className="mb-4 hidden lg:block"><Skeleton className="h-[22px] w-32" /></div>
        <dl aria-hidden="true">
          {[1,2,3,4].map(i => <div key={i}>
            <dt><Skeleton className="h-4 w-20" /></dt>
            <dd className="mt-1"><Skeleton className="h-[1lh] w-4/5" /></dd>
          </div>)}
        </dl>
      </div>
      <div className="lg:col-start-1 [&>[role=status]>div]:py-2.5">
        <Skeleton className="mb-3 h-7 w-36 lg:mt-7" />
        <SkeletonRows count={3} />
        <Skeleton className="mt-8 mb-3 h-7 w-36" />
        <SkeletonRows count={2} />
      </div>
    </>
  );
}

export function AuthSkeleton() {
  const path = usePathname();
  if (path === "/lupa-kata-sandi") {
    return (
      <AccountFrame>
        <div role="status" aria-label="Memuat formulir">
          <Skeleton className="h-[50px] w-1/2" />
          <Skeleton className="mt-1 mb-6 h-5" />
          <Skeleton className="h-16" />
          <Skeleton className="mt-6 h-12 rounded-full" />
        </div>
      </AccountFrame>
    );
  }
  if (path === "/login" || path === "/daftar" || path === "/verifikasi-otp") {
    return (
      <AccountFrame>
        <div role="status" aria-label="Memuat formulir" className="space-y-4">
          <div className="mb-6">
            <Skeleton className="h-[50px] w-1/2" />
            <Skeleton className="mt-1 h-10" />
          </div>
          <Skeleton className="h-16" />
          {path === "/daftar" && <Skeleton className="h-16" />}
          {path === "/verifikasi-otp" ? (
            <div className="grid h-[84px] grid-cols-6 items-end gap-1.5">
              {Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-14" />)}
            </div>
          ) : <Skeleton className={path === "/login" ? "h-20" : "h-16"} />}
          <Skeleton className="h-12 rounded-full" />
          {path === "/verifikasi-otp" ? <Skeleton className="mx-auto h-24 w-1/2" /> : (
            <div className="pt-6">
              <Skeleton className="h-11 rounded-full" />
              <Skeleton className="mx-auto mt-6 h-5 w-1/2" />
            </div>
          )}
        </div>
      </AccountFrame>
    );
  }
  return <main role="status" aria-label="Memuat formulir" className="mx-auto flex min-h-dvh w-full max-w-[390px] flex-col justify-center gap-5 px-5">
    <Skeleton className="my-4 h-16" />
    <Skeleton className="h-16" /><Skeleton className="h-16" />
    <Skeleton className="h-11 rounded-full" />
  </main>;
}

export function EntrySkeleton({ balance = false }: { balance?: boolean }) {
  return (
    <div role="status" aria-label="Memuat formulir" className="grid min-h-dvh grid-cols-1 md:place-items-center md:py-8">
      <div className="mx-auto flex w-full min-w-0 flex-col gap-5 px-5 pt-3 md:max-w-[480px] md:rounded-[32px] md:border md:border-border md:bg-surface md:px-7 md:pt-5">
        <div className="flex items-center gap-2">
          <Skeleton className="-ml-2 size-11 rounded-full" />
          <Skeleton className={!balance ? "h-[52px] flex-1 rounded-full" : "h-9 w-44"} />
        </div>
        {balance && <div className="border-b border-border pb-4">
          <Skeleton className="h-4 w-36" /><Skeleton className="mt-2 h-[58px] w-3/4" />
        </div>}
        <div className="border-b border-border pb-2">
          <Skeleton className="h-4 w-24" /><Skeleton className="mt-1 h-[60px] w-2/3" />
        </div>
        {!balance ? <>
          <div>
            <Skeleton className="mb-2 h-4 w-24" />
            <div className="grid grid-cols-2 gap-2">
              {Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-12 rounded-2xl" />)}
            </div>
          </div>
          <div><Skeleton className="mb-2 h-4 w-12" /><Skeleton className="h-[52px] rounded-full" /></div>
          {[0, 1].map(i => <div key={i} className="border-b border-border">
            <Skeleton className="h-4 w-20" /><Skeleton className="my-3 h-5 w-1/2" />
          </div>)}
        </> : <>
          <Skeleton className="h-10" /><Skeleton className="h-10 w-5/6" />
        </>}
        <div className="mt-auto pt-2 pb-[calc(1rem+env(safe-area-inset-bottom))] md:pb-6">
          <Skeleton className="h-13 rounded-full" />
        </div>
      </div>
    </div>
  );
}

export function RouteSkeleton() {
  const path = usePathname();
  if (path === "/tabungan") return <div className="mx-auto max-w-5xl">
    <Skeleton className="mb-5 h-[46px] w-48" />
    <SavingsSkeleton />
  </div>;
  if (path === "/catat" || path === "/sesuaikan") return <EntrySkeleton balance={path === "/sesuaikan"} />;
  if (path === "/beranda") return <DashboardSkeleton />;
  if (path === "/akun/pengaturan") return <SettingsSkeleton preferences />;
  if (path === "/akun" || path === "/pengaturan") return <SettingsSkeleton />;
  if (path === "/laporan") return (
    <>
      <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-5 lg:mb-6">
        <Skeleton className="h-[46px] w-28" />
        <Skeleton className="order-last h-[50px] w-full rounded-full md:order-none md:ml-auto md:w-60" />
        <Skeleton className="ml-auto h-[46px] w-12" />
      </div>
      <div className="mb-5 flex items-center justify-center gap-2 border-b border-border pb-2">
        <Skeleton className="size-11 rounded-full" /><Skeleton className="h-5 w-36" /><Skeleton className="size-11 rounded-full" />
      </div>
      <Monthly />
    </>
  );
  if (path === "/riwayat") return (
    <div className="grid grid-cols-1 items-start lg:grid-cols-[minmax(0,1fr)_30%] lg:gap-x-6 xl:gap-x-10">
      <div className="mb-5 flex justify-between lg:col-span-2">
        <Skeleton className="h-[46px] w-28" /><Skeleton className="h-[46px] w-12" />
      </div>
      <div className="grid gap-2 lg:flex lg:items-center">
        <Skeleton className="h-[50px] rounded-full lg:w-3/5" />
        <div className="flex h-11 items-center justify-center lg:flex-1"><Skeleton className="h-4 w-28" /></div>
        <div className="flex h-11 items-center gap-1 lg:hidden">
          {[1,2,3,4].map(i => <Skeleton key={i} className="h-[34px] flex-1 rounded-full" />)}
        </div>
      </div>
      <HistorySkeleton />
    </div>
  );
  return <div role="status" aria-label="Memuat halaman">
    <Skeleton className="h-9 w-44" />
  </div>;
}

export function GateSkeleton() {
  return <AppShell><RouteSkeleton /></AppShell>;
}
