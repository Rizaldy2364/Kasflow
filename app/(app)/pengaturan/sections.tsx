import { InstallApp } from "../akun/install-app";
import { Skeleton, stagger } from "@/components/motion";

const panel = "min-w-0 rounded-[28px] border border-border bg-surface p-5 md:p-6";

export function Sections({ preferences, profile, backup, budget, balance, zone, carry, danger, actions }: {
  preferences: boolean; profile?: React.ReactNode; backup?: React.ReactNode; budget?: React.ReactNode; balance?: React.ReactNode;
  zone?: React.ReactNode; carry?: React.ReactNode; danger?: React.ReactNode; actions?: React.ReactNode;
}) {
  const buttons = actions ?? <Skeleton className="h-12 rounded-full" />;
  if (preferences) return (
    <div className="grid gap-5">
      <section className={"stagger relative z-10 " + panel} style={stagger(0).style}>
        {zone ?? <><Skeleton className="mb-3 h-7 w-36" /><Skeleton className="h-12" /><Skeleton className="mt-3 h-10" /></>}
      </section>
      <section className={"stagger " + panel} style={stagger(1).style}>{carry ?? <Skeleton className="h-24" />}</section>
      {buttons}
      {danger ?? <Skeleton className="mt-4 h-[448px] rounded-[28px] sm:h-80" />}
    </div>
  );
  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,4fr)_minmax(0,5fr)] lg:gap-6 xl:gap-8">
      <section aria-label="Profil" className="stagger relative z-10 min-w-0 rounded-[28px] border border-border bg-surface lg:sticky lg:top-10" style={stagger(0).style}>
        {profile ?? <>
          <Skeleton className="h-32 rounded-t-[28px]" />
          <div className="relative -mt-12 p-5 pt-0 md:px-6">
            <Skeleton className="size-24 rounded-full" />
            <Skeleton className="mt-4 h-7 w-36" /><Skeleton className="mt-1 h-5 w-3/4" />
          </div>
        </>}
      </section>
      <div className="grid min-w-0 gap-5 lg:gap-6">
        <section className="stagger min-w-0 rounded-[28px] border border-hero-border bg-hero-bg p-5 text-white md:p-6" style={stagger(1).style}>
          {budget ?? <>
            <Skeleton className="h-7 w-32" /><Skeleton className="mt-1 h-5 w-4/5" />
            <Skeleton className="mt-5 h-12 rounded-full" />
            <div className="mt-5 grid grid-cols-3 gap-2"><Skeleton className="h-20" /><Skeleton className="h-20" /><Skeleton className="h-20" /></div>
            <Skeleton className="mt-4 h-5 w-1/2" />
          </>}
        </section>
        <section className={"stagger " + panel} style={stagger(2).style}>
          {balance ?? <Skeleton className="h-26" />}
        </section>
        {buttons}
        <section aria-label="Cadangan data" className={"stagger " + panel} style={stagger(3).style}>
          {backup ?? <>
            <Skeleton className="h-7 w-40" /><Skeleton className="mt-1 h-5 w-3/4" />
            <Skeleton className="mt-3 h-12" /><Skeleton className="mt-5 h-12 rounded-full" />
            <Skeleton className="mt-3 h-20 rounded-2xl" />
          </>}
          <InstallApp loading={!backup} />
        </section>
      </div>
    </div>
  );
}

export function SettingsSkeleton({ preferences = false }: { preferences?: boolean }) {
  return (
    <div role="status" aria-label={preferences ? "Memuat pengaturan" : "Memuat akun"} className={preferences ? "mx-auto max-w-xl" : undefined}>
      <Skeleton className="mb-6 h-11 w-40" />
      <Sections preferences={preferences} />
    </div>
  );
}
