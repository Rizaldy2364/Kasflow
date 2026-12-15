import { z } from "zod";

const amountSchema = z.number().int().positive().safe();
const categoryIdSchema = z.number().int().positive().safe();
const expenseTypeSchema = z.enum(["needs", "fun"]);
const spentOnSchema = z.iso.date();
const noteSchema = z.string().nullable();

export const expensesQuerySchema = z
  .object({
    from: spentOnSchema.optional(),
    to: spentOnSchema.optional(),
  })
  .strict()
  .refine((query) => !query.from || !query.to || query.from <= query.to, {
    message: "Tanggal awal harus sebelum atau sama dengan tanggal akhir",
  });

export const createExpenseSchema = z
  .object({
    amount: amountSchema,
    categoryId: categoryIdSchema,
    type: expenseTypeSchema.optional(),
    spentOn: spentOnSchema,
    note: noteSchema.optional(),
  })
  .strict();

export const updateExpenseSchema = z
  .object({
    amount: amountSchema.optional(),
    categoryId: categoryIdSchema.optional(),
    type: expenseTypeSchema.optional(),
    spentOn: spentOnSchema.optional(),
    note: noteSchema.optional(),
  })
  .strict()
  .refine((expense) => Object.keys(expense).length > 0, {
    message: "Isi setidaknya satu perubahan",
  });

export const expenseIdSchema = z.coerce.number().int().positive().safe();
