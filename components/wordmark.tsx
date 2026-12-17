import Image from "next/image";
import icon from "@/app/icon.svg";

export function Wordmark() {
  return (
    <p className="mb-7 flex items-center gap-2 text-lg font-bold tracking-[-0.05em]">
      <Image src={icon} alt="" width={28} height={28} className="dark:invert" />
      Kashflow
    </p>
  );
}
