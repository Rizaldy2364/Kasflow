import { z } from "zod";
import { requireApiSession } from "@/lib/session";
import { withTransaction } from "@/lib/db";
import { fundLedger } from "@/lib/fund-ledger";
import { fundPeriods } from "@/lib/fund-periods";
import { calculateFunds } from "@/lib/funds";
import { summaryResponse } from "@/lib/summary";
import { entityIdSchema, isoDateSchema } from "@/lib/transaction-validation";

const query = z.strictObject({ date: isoDateSchema.refine(d => !d.startsWith("0000")).optional(),
  exclude: entityIdSchema.optional(), preview: z.literal("1").optional() });

export async function GET(request: Request) {
  const { session, unauthorizedResponse } = await requireApiSession();
  if (!session) return unauthorizedResponse;
  const params = new URL(request.url).searchParams;
  const parsed = query.safeParse(Object.fromEntries(params));
  if (!parsed.success || params.size !== Object.keys(parsed.data).length)
    return Response.json({ error: "Parameter dana tidak valid." }, { status: 400 });
  const { date, exclude, preview } = parsed.data;
  if (!preview && (date || exclude)) return Response.json({ error: "Parameter tidak valid." }, { status: 400 });
  try {
    return await withTransaction(async tx => {
      const { input, today } = await fundLedger(tx, session.user.id, { date, exclude, preview: !!preview });
      if (preview) return summaryResponse({ today, funds: calculateFunds(input) });
      return summaryResponse({ today, mode: input.profile.carryOver ? "all" : "month", ...fundPeriods(input) });
    });
  } catch {
    return Response.json({ error: "Dana gagal dimuat." }, { status: 500 });
  }
}
