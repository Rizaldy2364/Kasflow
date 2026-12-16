import { eq } from "drizzle-orm";
import { categories, settings } from "@/db/schema";
import { db } from "@/lib/db";

export const DEFAULT_TIMEZONE = "Asia/Jakarta";

export const DEFAULT_CATEGORIES = [
  { name: "Makan", defaultType: "needs", icon: "utensils" },
  { name: "Transport", defaultType: "needs", icon: "bus" },
  { name: "Tagihan", defaultType: "needs", icon: "receipt" },
  { name: "Belanja Kebutuhan", defaultType: "needs", icon: "shopping-bag" },
  { name: "Hiburan", defaultType: "fun", icon: "film" },
  { name: "Lainnya", defaultType: "needs", icon: "tag" },
] as const;

// Intl also accepts offsets and non-IANA abbreviations such as PST.
// Standalone names from https://data.iana.org/time-zones/tzdb/backward and etcetera.
const standaloneZones = new Set(`
  CET CST6CDT Cuba EET EST EST5EDT Egypt Eire GB GB-Eire GMT GMT+0 GMT-0 GMT0
  Greenwich HST Hongkong Iceland Iran Israel Jamaica Japan Kwajalein Libya MET
  MST MST7MDT NZ NZ-CHAT Navajo PRC PST8PDT Poland Portugal ROC ROK Singapore
  Turkey UCT UTC Universal W-SU WET Zulu
`.trim().split(/\s+/));

export function isValidTimezone(timezone: string): boolean {
  if (!timezone.includes("/") && !standaloneZones.has(timezone)) return false;
  try {
    Intl.DateTimeFormat(undefined, { timeZone: timezone });
    return true;
  } catch {
    return false;
  }
}

export function normalizeTimezone(timezone?: string | null): string {
  return timezone && isValidTimezone(timezone) ? timezone : DEFAULT_TIMEZONE;
}

export async function seedInitialUserData(
  userId: string,
  timezone?: string | null,
  database: typeof db = db,
): Promise<void> {
  const validTimezone = normalizeTimezone(timezone);

  await database
    .insert(settings)
    .values({
      userId,
      timezone: validTimezone,
    })
    .onConflictDoNothing({ target: settings.userId });

  const existing = await database
    .select({ name: categories.name })
    .from(categories)
    .where(eq(categories.userId, userId));

  const existingNames = new Set(existing.map((row) => row.name));
  const missing = DEFAULT_CATEGORIES.filter(
    (cat) => !existingNames.has(cat.name),
  );

  if (missing.length > 0) {
    await database.insert(categories).values(
      missing.map((cat) => ({
        userId,
        name: cat.name,
        defaultType: cat.defaultType,
        icon: cat.icon,
      })),
    );
  }
}
