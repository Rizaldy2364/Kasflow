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
        <div className="text-center large-number"><span className="k-logo">K</span>Kashflow</div>
      </div>
      <Suspense fallback={<GateSkeleton />}>
        <AuthGate>{children}</AuthGate>
      </Suspense>
    </>
  );
}
