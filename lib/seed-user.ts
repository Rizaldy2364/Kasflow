import { isValidTimezone } from "./settings";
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
  { name: "Tabungan", defaultType: "savings", icon: "saving" },
  { name: "Lainnya", defaultType: "needs", icon: "tag" },
] as const;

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
      carryOver: true,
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
