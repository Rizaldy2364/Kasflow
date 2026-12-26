export const expenseTypes = ["needs", "fun", "savings"] as const;
export type ExpenseType = typeof expenseTypes[number];
export const expenseLabels = { needs: "Kepentingan", fun: "Hiburan", savings: "Tabungan" } as const;
