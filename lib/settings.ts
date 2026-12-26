import { z } from "zod";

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

const percentage = z.int("Persentase harus berupa bilangan bulat.")
  .nonnegative("Persentase tidak boleh negatif.");

const allocation = { pctNeeds: percentage, pctFun: percentage, pctSaving: percentage };
const budgetFields = z.object(allocation);
const validTotal = ({ pctNeeds, pctFun, pctSaving }: z.infer<typeof budgetFields>) =>
  pctNeeds + pctFun + pctSaving === 100;
export const budgetSchema = budgetFields.refine(validTotal);

export const settingsSchema = z.strictObject({
  openingBalance: z.int("Saldo awal harus berupa bilangan bulat rupiah dalam batas aman."),
  carryOver: z.boolean("Pilihan bawa sisa saldo harus bernilai true atau false."),
  ...allocation,
  timezone: z.string("Zona waktu wajib diisi.").refine(
    isValidTimezone, "Gunakan nama zona waktu IANA yang valid, misalnya Asia/Jakarta.",
  ),
}, { error: "Kirim hanya enam kolom pengaturan yang diizinkan." }).refine(
  validTotal,
  "Total persentase kebutuhan, hiburan, dan tabungan harus tepat 100%.",
);

export type Settings = z.infer<typeof settingsSchema>;

export const allocationSchema = budgetFields.strict().refine(validTotal);
export type Allocation = z.infer<typeof allocationSchema>;

export const settingsPatchSchema = z.strictObject(settingsSchema.shape).partial().refine(
  changes => Object.keys(changes).length > 0, "Kirim setidaknya satu perubahan.",
);

export function allocationOf({ pctNeeds, pctFun, pctSaving }: Allocation): Allocation {
  return { pctNeeds, pctFun, pctSaving };
}
