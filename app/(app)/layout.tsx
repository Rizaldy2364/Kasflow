import { GateSkeleton } from "@/components/loading";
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
      <div className="splash" aria-hidden="true">
        <div className="px-5 text-center">
          <div className="large-number">
            <span className="k-logo">K</span>
            <span className="splash-name block">Kashflow</span>
          </div>
          <p className="splash-tagline relative mt-1 overflow-hidden text-sm text-text-secondary">Kenali ke mana uangmu pergi.</p>
        </div>
      </div>
      <Suspense fallback={<GateSkeleton />}>
        <AuthGate>{children}</AuthGate>
      </Suspense>
    </>
  );
}
