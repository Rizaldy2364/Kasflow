import { GateSkeleton } from "@/components/loading";
import { KashflowLogo } from "@/components/wordmark";
import { AppShell } from "@/components/app-navigation";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getServerSession } from "@/lib/session";

async function AuthGate({ children }: { children: React.ReactNode }) {
  const session = await getServerSession();

  if (!session) {
    redirect("/login");
  }

  if (!session.user.emailVerified) {
    redirect(`/verifikasi-otp?email=${encodeURIComponent(session.user.email)}`);
  }

  const { name, email } = session.user;
  return <AppShell account={{ name, email }}>{children}</AppShell>;
}

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <div className="splash isolate overflow-hidden" aria-hidden="true">
        <div className="px-6 text-center">
          <KashflowLogo />
          <span className="splash-name large-number mt-4 block text-[56px] leading-none tracking-tight">Kashflow</span>
          <p className="splash-tagline mt-3 text-sm text-hero-label">Kenali ke mana uangmu pergi.</p>
        </div>
      </div>
      <Suspense fallback={<GateSkeleton />}>
        <AuthGate>{children}</AuthGate>
      </Suspense>
    </>
  );
}
