import type { ReactNode } from "react";

export function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <main className="min-h-dvh bg-bg text-text-primary flex flex-col justify-center">
      <div className="w-full max-w-[390px] mx-auto px-5 py-8">
        <div className="mb-8">
          <p className="text-[12px] font-medium text-text-secondary mb-2">
            CatatUang
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-text-primary">
            {title}
          </h1>
          <p className="text-[14px] text-text-secondary mt-1">{subtitle}</p>
        </div>
        {children}
      </div>
    </main>
  );
}
