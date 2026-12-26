import { expenseTypes } from "./expense-types";
import { z } from "zod";

export const rupiahAmountSchema = z.number().int().positive().safe();
export const categoryIdSchema = z.number().int().positive().safe();
export const expenseTypeSchema = z.enum(expenseTypes);
export const isoDateSchema = z.iso.date();
export const noteSchema = z.string().nullable();

export const dateRangeQuerySchema = z
  .object({
    from: isoDateSchema.optional(),
    to: isoDateSchema.optional(),
  })
  .strict()
  .refine((query) => !query.from || !query.to || query.from <= query.to, {
    message: "Tanggal awal harus sebelum atau sama dengan tanggal akhir",
  });

export const entityIdSchema = z.coerce.number().int().positive().safe();

export const createExpenseSchema = z
  .object({
    amount: rupiahAmountSchema,
    categoryId: categoryIdSchema,
    type: expenseTypeSchema.optional(),
    spentOn: isoDateSchema,
    note: noteSchema.optional(),
  })
  .strict();

export const updateExpenseSchema = z
  .object({
    amount: rupiahAmountSchema.optional(),
    categoryId: categoryIdSchema.optional(),
    type: expenseTypeSchema.optional(),
    spentOn: isoDateSchema.optional(),
    note: noteSchema.optional(),
  })
  .strict()
  .refine((expense) => Object.keys(expense).length > 0, {
    message: "Isi setidaknya satu perubahan",
  });

export const incomeSourceSchema = z.enum(["allowance", "salary", "bonus", "other"]);

export const createIncomeSchema = z
  .object({
    amount: rupiahAmountSchema,
    source: incomeSourceSchema,
    receivedOn: isoDateSchema,
    note: noteSchema.optional(),
  })
  .strict();

export const updateIncomeSchema = z
  .object({
    amount: rupiahAmountSchema.optional(),
    source: incomeSourceSchema.optional(),
    receivedOn: isoDateSchema.optional(),
    note: noteSchema.optional(),
  })
  .strict()
  .refine((income) => Object.keys(income).length > 0, {
    message: "Isi setidaknya satu perubahan",
  });

export const transferFields = z.strictObject({
  note: noteSchema.optional(),
  from: expenseTypeSchema,
  to: expenseTypeSchema,
  amount: rupiahAmountSchema,
  date: isoDateSchema.refine(date => !date.startsWith("0000")),
});
export const transferSchema = transferFields.refine(row => row.from !== row.to, "Kategori asal dan tujuan harus berbeda.");
