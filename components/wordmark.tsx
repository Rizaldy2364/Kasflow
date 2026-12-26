export function KashflowLogo({ pulse = false }: { pulse?: boolean }) {
  return <span role="img" aria-label="Kashflow" className={"k-logo large-number" + (pulse ? " pulse-logo" : "")}>K</span>;
}

export function Wordmark() {
  return (
    <p className="mb-7 hidden items-center gap-3 text-xl font-bold tracking-tight lg:flex">
      <KashflowLogo />
      <span aria-hidden="true">Kashflow</span>
    </p>
  );
}
