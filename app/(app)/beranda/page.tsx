import { HomeSummary } from "./home-summary";

export const metadata = { title: "Beranda" };

export default function BerandaPage() {
  return (
    <>
      <h1 className="sr-only">Beranda</h1>
      <HomeSummary />
    </>
  );
}
