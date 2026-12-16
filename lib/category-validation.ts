import { z } from "zod";
import { expenseTypeSchema } from "./transaction-validation";

export const createCategorySchema = z.strictObject({
  name: z.string().trim().min(1),
  defaultType: expenseTypeSchema.optional(),
  icon: z.string().trim().min(1).optional(),
});

export const updateCategorySchema = createCategorySchema
  .partial()
  .extend({ isArchived: z.literal(true).optional() })
  .refine((changes) => Object.keys(changes).length > 0);
