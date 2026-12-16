import { SignOutButton } from "@/components/sign-out-button";

export const metadata = { title: "Pengaturan" };

export default function PengaturanPage() {
  return (
    <>
      <h1 className="text-3xl font-bold tracking-tight">Pengaturan</h1>
      <SignOutButton />
    </>
  );
}
