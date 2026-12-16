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
    <div className="app-shell relative mx-auto w-full max-w-lg px-5 pt-5 pb-[calc(11rem+env(safe-area-inset-bottom))] md:max-w-xl lg:grid lg:max-w-none lg:grid-cols-[14rem_minmax(0,1fr)] lg:p-0 xl:grid-cols-[16rem_minmax(0,1fr)]">
      <header className="lg:sticky lg:top-0 lg:h-dvh lg:overflow-y-auto lg:border-r lg:border-border lg:pt-11 lg:px-6 xl:px-8">
        <Wordmark />
        <AppNavigation />
      </header>
      <main className="lg:relative lg:mx-auto lg:w-full lg:max-w-[1280px] lg:px-6 lg:py-10 xl:px-10">{children}</main>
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
