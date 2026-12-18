import { z } from "zod";
import { createCategorySchema } from "./category-validation";
import { settingsSchema } from "./settings";
import { categoryIdSchema, createExpenseSchema, createIncomeSchema, isoDateSchema, rupiahAmountSchema } from "./transaction-validation";

export const maxBackupBytes = 4 * 1024 * 1024;
export const maxBackupRows = 20000;
export const sizeError = "Ukuran cadangan melebihi batas 4 MB.";
export const rowsError = "Cadangan melebihi batas 20.000 baris.";

export function backupDate(iso: string, timeZone: string) {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium", timeStyle: "short", timeZone,
  }).format(new Date(iso));
}

// The file keeps decimal strings. Validate against the same safe integers the app can edit.
const integer = z.string().regex(/^(?:0|-?[1-9]\d{0,15})$/).transform(Number);
const amount = integer.pipe(rupiahAmountSchema);
const date = isoDateSchema.refine(value => !value.startsWith("0000"));
const timestamp = z.iso.datetime({ offset: true }).refine(value =>
  !value.startsWith("0000") && Number.isFinite(Date.parse(value)) && !/\.\d{7}/.test(value));
const category = createCategorySchema.required().extend({ id: categoryIdSchema, isArchived: z.boolean() });
const expense = createExpenseSchema.required().extend({ amount, spentOn: date, createdAt: timestamp });
const income = createIncomeSchema.required().extend({ amount, receivedOn: date, createdAt: timestamp });
const adjustment = z.strictObject({
  adjustedOn: date, createdAt: timestamp, delta: integer.pipe(z.int()),
  appTotal: integer.pipe(z.int()), actualTotal: integer.pipe(z.int().nonnegative()),
});
const schema = z.strictObject({
  app: z.literal("Kashflow"), version: z.literal(1), createdAt: timestamp,
  data: z.strictObject({
    settings: z.strictObject({ ...settingsSchema.shape, openingBalance: integer }).pipe(settingsSchema),
    categories: z.array(category), expenses: z.array(expense),
    incomes: z.array(income), adjustments: z.array(adjustment),
  }),
});

export type Backup = z.infer<typeof schema>;

export function parseBackup(text: string): { backup: Backup } | { error: string } {
  if (new TextEncoder().encode(text).length > maxBackupBytes) return { error: sizeError };
  let input;
  try {
    input = JSON.parse(text, (key, value) => key === "user_id" ? undefined : value);
  } catch {
    return { error: "File JSON tidak dapat dibaca. Pilih cadangan Kashflow yang utuh." };
  }
  if (input?.app !== "Kashflow") return { error: "Pilih file cadangan Kashflow." };
  if (input.version !== 1) return { error: "Versi cadangan ini belum didukung." };
  const data = input.data;
  const lists = [data?.categories, data?.expenses, data?.incomes, data?.adjustments];
  if (lists.reduce((n, list) => n + (Array.isArray(list) ? list.length : 0), 0) > maxBackupRows) return { error: rowsError };
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    const field = parsed.error.issues[0].path.at(-1);
    if (field === "amount") return { error: "Nominal transaksi harus berupa rupiah bulat positif." };
    return { error: "Isi cadangan tidak sesuai format. Pilih file asli yang diunduh dari Kashflow." };
  }
  const { categories, expenses } = parsed.data.data;
  const ids = new Set(categories.map(c => c.id));
  if (ids.size !== categories.length || expenses.some(e => !ids.has(e.categoryId))) {
    return { error: "Ada kategori yang hilang atau ID kategori ganda di dalam cadangan." };
  }
  return { backup: parsed.data };
}
