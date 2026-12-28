import { AccountFunds } from "../akun/account-funds";
import { revealCard } from "@/components/use-reveals";
import { InstallApp } from "../akun/install-app";
import { Skeleton } from "@/components/motion";

const panel = "min-w-0 rounded-[28px] border border-border bg-surface p-5 md:p-6";

export function Sections({ preferences, appearance, profile, backup, budget, balance, zone, revision, danger, actions }: {
  preferences: boolean; appearance?: React.ReactNode; profile?: React.ReactNode; backup?: React.ReactNode; budget?: React.ReactNode; balance?: React.ReactNode;
  zone?: React.ReactNode; revision?: object; danger?: React.ReactNode; actions?: React.ReactNode;
}) {
  const motion = actions ? revealCard : undefined;
  const buttons = actions ?? <Skeleton className="h-12 rounded-full" />;
  if (preferences) return (
    <div className="preferences">
      <section {...motion}>
        <h2 className="text-lg font-semibold tracking-tight">Tampilan</h2>
        {appearance ?? <Skeleton className="mt-3 h-12 rounded-full" />}
      </section>
      <section {...motion} className="relative z-10">
        {zone ?? <><Skeleton className="mb-3 h-7 w-36" /><Skeleton className="h-12" /><Skeleton className="mt-3 h-10" /></>}
        <p className="mt-3 text-sm text-text-secondary">Atur penggabungan saldo antarbulan di Total semua dana pada Akun atau Dana per kategori di Beranda.</p>
        <div className="mt-5">{buttons}</div>
      </section>
      <section {...motion} aria-label="Cadangan data">
        <div className={panel}>
          {backup ?? <>
            <Skeleton className="h-7 w-40" /><Skeleton className="mt-1 h-5 w-3/4" />
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <Skeleton className="h-12 rounded-full" /><Skeleton className="h-20 rounded-2xl" />
            </div>
            <Skeleton className="mt-3 h-4 w-44" />
          </>}
        </div>
      </section>
      {danger ?? <section {...motion}><Skeleton className="h-7 w-40" />
        {[0, 1, 2].map(i => <div key={i} className="flex flex-col justify-between gap-3 py-5 sm:flex-row">
          <Skeleton className="h-16 sm:w-3/5" /><Skeleton className="h-11 rounded-full sm:w-32" />
        </div>)}
      </section>}
    </div>
  );
  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,4fr)_minmax(0,5fr)] lg:gap-6 xl:gap-8">
      <section {...motion} aria-label="Profil" className="profile-card @container relative z-10 min-w-0 rounded-[34px] border border-border bg-surface shadow-sm lg:sticky lg:top-10">
        {profile ?? <>
          <div className="m-2 mb-0"><Skeleton className="h-[clamp(148px,46cqw,220px)] rounded-[26px]" /></div>
          <div className="relative -mt-12 px-6 pb-7 @min-[380px]:-mt-14">
            <Skeleton className="size-24 rounded-full @min-[380px]:size-28" />
            <Skeleton className="mt-5 h-8 w-36" /><Skeleton className="mt-1 h-5 w-3/4" />
          </div>
          <Skeleton className="h-32 rounded-b-[34px]" />
        </>}
      </section>
      <div className="grid min-w-0 gap-5 lg:gap-6">
        <AccountFunds revision={revision} />
        <section {...motion} className="min-w-0 rounded-[28px] border border-hero-border bg-hero-bg p-5 text-white md:p-6">
          {budget ?? <>
            <Skeleton className="h-7 w-32" /><Skeleton className="mt-1 h-5 w-4/5" />
            <Skeleton className="mt-5 h-[50px] rounded-full" />
            <div className="mt-5 grid grid-cols-3 gap-2"><Skeleton className="h-[74px]" /><Skeleton className="h-[74px]" /><Skeleton className="h-[74px]" /></div>
            <Skeleton className="mt-4 h-5 w-1/2" />
          </>}
        </section>
        <section {...motion} className={panel}>
          {balance ?? <Skeleton className="h-[106px]" />}
        </section>
        {buttons}
        <section {...motion} className="border-t border-border pt-5">
          <InstallApp loading={!actions} />
        </section>
      </div>
    </div>
  );
}

export function SettingsSkeleton({ preferences = false }: { preferences?: boolean }) {
  return (
    <div role="status" aria-label={preferences ? "Memuat pengaturan" : "Memuat akun"} className={preferences ? "relative mx-auto max-w-xl" : "relative"}>
      <Skeleton className="mb-6 h-[max(46px,min(3.125rem,12.5vw))] w-40" /><Skeleton className="absolute top-0 right-0 size-12" />
      <Sections preferences={preferences} />
    </div>
  );
}
