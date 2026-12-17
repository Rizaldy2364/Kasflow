import { HomeSummary } from "./home-summary";

export const metadata = { title: "Beranda" };

export default function BerandaPage() {
  return (
    <>
      <h1 className="sr-only lg:not-sr-only lg:mb-7 lg:text-3xl lg:font-bold lg:tracking-tight">Beranda</h1>
      <HomeSummary />
    </>
  );
}
