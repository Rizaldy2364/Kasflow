import type { ExpenseType } from "@/lib/expense-types";
import { reveal } from "./use-reveals";

const icons: Record<string, string> = {
  utensils: "M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 3c-2 2-3 5-3 9h3v9",
  bus: "M4 7a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM4 11h16M7 18v3M17 18v3M8 14h1m6 0h1",
  receipt: "M5 3h14v18l-4-2-3 2-3-2-4 2zM9 8h6m-6 5h4",
  "shopping-bag": "M5 8h14l1 13H4zM9 9V6a3 3 0 1 1 6 0v3",
  film: "M3 6h18v4a2 2 0 0 0 0 4v4H3v-4a2 2 0 0 0 0-4zM14 6v3m0 6v3",
  tag: "M3 3h9l9 9-9 9-9-9zM8 8h.01",
  allowance: "M4 6h14a2 2 0 0 1 2 2v11H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h11M20 10h-5a2.5 2.5 0 0 0 0 5h5M16 12.5h.01",
  salary: "M3 7h18v13H3zM8 7V4h8v3M3 12q9 4 18 0M12 12v3",
  bonus: "M3 8h18v4H3zM5 12v9h14v-9M12 8v13M12 8C2 8 6-2 12 8c6-10 10 0 0 0",
  income: "M17 7 7 17M7 8v9h9",
  saving: "M4 11a7 7 0 0 1 7-6h3l4-2v5l3 2v5h-3l-1 5h-3l-1-2H9l-1 2H5l-1-5a4 4 0 0 1-2-5M9 8h4m3 3h.01",
  transfer: "M6 18 18 6m-9 0h9v9M4 8v12h12",
  adjustment: "M4 8h16l-4-4M20 16H4l4 4",
};

export const expenseColors = { needs: "bg-text-primary", fun: "bg-accent", savings: "bg-(--saving)" };

export function expenseTone(type?: ExpenseType | null) {
  return type === "savings" ? "saving" : type === "fun" ? "fun" : "";
}

export function EntryIcon({ icon, tone = "" }: {
  icon?: string | null; tone?: "fun" | "incoming" | "saving" | "";
}) {
  return <span className={"entry-icon " + tone}>
    <svg aria-hidden="true" viewBox="0 0 24 24">
      <path d={icon && Object.hasOwn(icons, icon) ? icons[icon] : icons.tag} />
    </svg>
  </span>;
}

export function TypeBar({ needsPct, funPct, savingsPct = 0 }: { needsPct: number; funPct: number; savingsPct?: number }) {
  return <div ref={reveal} data-reveal aria-hidden="true" className={"flex h-1.5 gap-[3px] rounded-full " + (!needsPct && !funPct && !savingsPct ? "bg-border" : "")}>
    <span className="budget-fill rounded-full bg-current" style={{ width: needsPct + "%" }} />
    <span className="budget-fill rounded-full bg-accent" style={{ width: funPct + "%" }} />
    <span className="budget-fill rounded-full bg-(--saving)" style={{ width: savingsPct + "%" }} />
  </div>;
}
