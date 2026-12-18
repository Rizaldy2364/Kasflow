type Spending = { categoryId: number; name: string | null; amount: bigint };

export function byCategory(rows: Spending[]) {
  const groups = new Map<number, Spending>();
  for (const { categoryId, name, amount } of rows) {
    const group = groups.get(categoryId);
    if (group) group.amount += amount;
    else groups.set(categoryId, { categoryId, name, amount });
  }
  return [...groups.values()].sort((a, b) =>
    a.amount === b.amount ? a.categoryId - b.categoryId : a.amount > b.amount ? -1 : 1,
  );
}
