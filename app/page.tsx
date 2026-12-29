import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getServerSession } from "@/lib/session";
import { Welcome } from "@/components/welcome";

async function Start() {
  const session = await getServerSession().catch(() => undefined);
  if (session === undefined) {
    return (
      <main className="m-auto px-6 text-center">
        <p role="alert">Kashflow belum bisa memeriksa status akunmu.</p>
        <form action="/">
          <button className="mt-4 min-h-11 rounded-full bg-text-primary px-6 text-bg">Coba lagi</button>
        </form>
      </main>
    );
  }
  if (session) redirect("/beranda");
  return <Welcome />;
}

export default function Home() {
  return (
    <Suspense fallback={<Welcome loading />}>
      <Start />
    </Suspense>
  );
}
