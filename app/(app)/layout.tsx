import { AppNavigation } from "@/components/app-navigation";
import { Wordmark } from "@/components/wordmark";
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

  return (
    <div className="relative mx-auto w-full max-w-lg px-5 pt-5 pb-[calc(11rem+env(safe-area-inset-bottom))]">
      <Wordmark />
      <main>{children}</main>
      <AppNavigation />
    </div>
  );
}

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-bg" />}>
      <AuthGate>{children}</AuthGate>
    </Suspense>
  );
}
