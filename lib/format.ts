export const incomeSources = { allowance: "Uang jajan", salary: "Gaji", bonus: "Bonus", other: "Lainnya" };

const MINUS_SIGN = "\u2212";

const ID_DAYS = [
  "Minggu",
  "Senin",
  "Selasa",
  "Rabu",
  "Kamis",
  "Jumat",
  "Sabtu",
] as const;

const ID_MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agt",
  "Sep",
  "Okt",
  "Nov",
  "Des",
] as const;

export function formatDots(value: number | bigint): string {
  const abs = typeof value === "bigint" ? (value < 0 ? -value : value) : Math.round(Math.abs(value));
  return abs
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

export function formatRupiah(amount: number | bigint): string {
  const prefix = amount < 0 ? `${MINUS_SIGN}Rp ` : "Rp ";
  return `${prefix}${formatDots(amount)}`;
}

export function formatTransactionAmount(
  amount: number | bigint,
  kind: "expense" | "income",
): string {
  const sign = kind === "expense" ? MINUS_SIGN : "+";
  return `${sign}${formatDots(amount)}`;
}

export function formatShortRupiah(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? MINUS_SIGN : "";

  if (abs >= 1_000_000) {
    const millions = Math.round((abs / 1_000_000) * 10) / 10;
    const label = Number.isInteger(millions)
      ? `${millions}`
      : millions.toString().replace(".", ",");
    return `${sign}${label}jt`;
  }

  if (abs >= 1_000) {
    const thousands = Math.round(abs / 1_000);
    return `${sign}${thousands}rb`;
  }

  return `${sign}${Math.round(abs)}`;
}

function parseIsoDateParts(dateStr: string): {
  year: number;
  month: number;
  day: number;
} {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!match) {
    throw new Error(`Invalid date format: ${dateStr}`);
  }
  return {
    year: Number(match[1]),
    month: Number(match[2]),
    day: Number(match[3]),
  };
}

export function getDayNameIndo(
  dateStr: string,
): (typeof ID_DAYS)[number] {
  const { year, month, day } = parseIsoDateParts(dateStr);
  const utcDay = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  return ID_DAYS[utcDay];
}

export function formatDateIndo(dateStr: string): string {
  const { year, month, day } = parseIsoDateParts(dateStr);
  return `${day} ${ID_MONTHS_SHORT[month - 1]} ${year}`;
}

export function getTodayInTimezone(timezone: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export function greeting(timezone: string, now: Date) {
  const hour = Number(new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone, hour: "2-digit", hourCycle: "h23",
  }).format(now));
  const period = hour < 4 || hour >= 18 ? "malam" : hour < 11 ? "pagi" : hour < 15 ? "siang" : "sore";
  return "Selamat " + period + ",";
}
