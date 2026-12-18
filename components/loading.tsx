"use client";

import { usePathname } from "next/navigation";
import { SettingsSkeleton } from "@/app/(app)/pengaturan/sections";
import { Monthly } from "@/app/(app)/laporan/report";
import { AppShell } from "./app-navigation";
import { BudgetTips } from "@/components/budget-tips";
import { Skeleton, SkeletonRows } from "./motion";

export function DashboardSkeleton() {
  return (
    <div role="status" aria-label="Memuat Beranda" className="-mt-3.5 grid grid-cols-1 gap-6 lg:mt-0 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] xl:gap-8">
      <div className="grid gap-6 xl:gap-8">
        <div className="-mx-2 min-h-[348px] rounded-[32px] bg-hero-bg p-6 text-white md:mx-0">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="mt-3 h-10 w-3/4" />
          <div className="mt-6 flex justify-between">
            <Skeleton className="h-14 w-2/5" />
            <Skeleton className="h-11 w-24 rounded-full" />
          </div>
          <Skeleton className="mt-5 h-2.5" />
          <div className="mt-12 grid grid-cols-2 gap-6">
            <Skeleton className="h-10" /><Skeleton className="h-10" />
          </div>
        </div>
        <div className="rounded-[32px] lg:bg-surface lg:p-6 xl:p-8">
          <Skeleton className="mb-5 h-4 w-40" />
          <Skeleton className="h-[150px] lg:h-[clamp(150px,22vh,270px)]" />
          <Skeleton className="mt-2 h-3" />
        </div>
      </div>
      <div className="rounded-[32px] bg-surface px-5 py-4 md:p-6 xl:p-8">
        <Skeleton className="my-3.5 h-4 w-36" />
        <SkeletonRows />
      </div>
      <BudgetTips />
    </div>
  );
}

export function HistorySkeleton() {
  return (
    <>
      <div role="status" aria-label="Memuat ringkasan" className="grid grid-cols-2 gap-2 py-3 sm:grid-cols-4 lg:col-start-2 lg:row-span-2 lg:row-start-2 lg:grid-cols-1 lg:gap-5 lg:rounded-[28px] lg:bg-surface lg:p-6">
        {[1,2,3,4].map(i => <Skeleton key={i} className="h-9 lg:h-7" />)}
      </div>
      <div className="lg:col-start-1">
        <Skeleton className="my-3 h-4 w-36 lg:mt-7" />
        <SkeletonRows count={3} />
        <Skeleton className="my-4 h-4 w-36" />
        <SkeletonRows count={2} />
      </div>
    </>
  );
}

export function AuthSkeleton() {
  return <main role="status" aria-label="Memuat formulir" className="mx-auto flex min-h-dvh w-full max-w-[390px] flex-col justify-center gap-5 px-5">
    <Skeleton className="h-7 w-28" />
    <Skeleton className="my-4 h-16" />
    <Skeleton className="h-16" /><Skeleton className="h-16" />
    <Skeleton className="h-11 rounded-full" />
  </main>;
}

export function RouteSkeleton() {
  const path = usePathname();
  if (path === "/catat" || path === "/sesuaikan") return (
    <div role="status" aria-label="Memuat formulir" className="grid min-h-dvh md:place-items-center">
      <div className="mx-auto flex w-full max-w-[480px] flex-col gap-6 p-5 md:rounded-[32px] md:bg-surface md:p-7">
        <Skeleton className="h-11 rounded-full" />
        <Skeleton className="mx-auto my-5 h-16 w-2/3" />
        <Skeleton className="h-28" /><Skeleton className="h-12" />
        <Skeleton className="mt-auto h-13 rounded-full" />
      </div>
    </div>
  );
  if (path === "/beranda") return <>
    <Skeleton className="mb-7 hidden h-9 w-32 lg:block" />
    <DashboardSkeleton />
  </>;
  if (path === "/akun/pengaturan") return <SettingsSkeleton preferences />;
  if (path === "/akun" || path === "/pengaturan") return <SettingsSkeleton />;
  if (path === "/laporan") return (
    <>
      <div className="mb-3 flex flex-col gap-4 md:flex-row md:items-center md:justify-between lg:mb-6">
        <Skeleton className="h-9 w-32" />
        <Skeleton className="h-12 rounded-full md:w-48" />
      </div>
      <div className="mb-4 grid h-11 place-items-center"><Skeleton className="h-5 w-36" /></div>
      <Monthly />
    </>
  );
  if (path === "/riwayat") return (
    <div className="grid grid-cols-1 items-start lg:grid-cols-[minmax(0,1fr)_30%] lg:gap-x-6 xl:gap-x-10">
      <Skeleton className="mb-2 h-8 w-28 md:mb-5 md:h-9 lg:col-span-2" />
      <Skeleton className="h-[136px] md:h-12" />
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
