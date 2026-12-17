import { z } from "zod";
import { db } from "@/lib/db";
import { getTodayInTimezone } from "@/lib/format";
import { periodRange } from "@/lib/history";
import { requireApiSession } from "@/lib/session";
import { summaryResponse, summarySettings } from "@/lib/summary";
import { mergeTransactions, transactionQueries } from "@/lib/transaction-queries";
import { isoDateSchema } from "@/lib/transaction-validation";

const query = z.strictObject({
  period: z.enum(["week", "month", "year"]),
  date: isoDateSchema.refine(date => date >= "0001-01-01").optional(),
});

export async function GET(request: Request) {
  const { session, unauthorizedResponse } = await requireApiSession();
  if (unauthorizedResponse) return unauthorizedResponse;
  const params = new URL(request.url).searchParams;
  const parsed = query.safeParse(Object.fromEntries(params));
  if (!parsed.success || params.size !== Object.keys(parsed.data).length) {
    return Response.json({ error: "Periode tidak valid" }, { status: 400 });
  }

  const userId = session.user.id;
  try {
    const [profile] = await summarySettings(userId);
    const today = getTodayInTimezone(profile.timezone);
    const date = parsed.data.date ?? today;
    if (date > today) return Response.json({ error: "Tanggal di masa depan" }, { status: 400 });
    const range = periodRange(parsed.data.period, date);
    const rows = await db.batch([...transactionQueries(userId, range.from, range.to, true)]);
    return summaryResponse({ today, range, transactions: mergeTransactions(...rows, true) });
  } catch {
    return Response.json({ error: "Gagal memuat riwayat" }, { status: 500 });
  }
}
