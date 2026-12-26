import { eq, sql } from "drizzle-orm";
import { settings } from "@/db/schema";
import { requireApiSession } from "@/lib/session";
import { withTransaction } from "@/lib/db";
import { limitOperation, noQuery } from "@/lib/deletion";
import { getTodayInTimezone } from "@/lib/format";
import { maxBackupBytes, maxBackupRows, rowsError, sizeError } from "@/lib/backup";

export async function GET(request: Request) {
  const { session, unauthorizedResponse } = await requireApiSession();
  if (!session) return unauthorizedResponse;
  const id = session.user.id;
  const denied = await limitOperation(id, "download");
  if (denied) return denied;
  if (!noQuery(request)) return Response.json({ error: "Parameter tidak valid." }, { status: 400 });

  try {
    return await withTransaction(async tx => {
      // One snapshot. Explicit fields avoid exporting future private columns.
      // PostgreSQL serializes timestamps directly to retain microseconds.
      const { rows: [data] } = await tx.execute<{
        settings: { timezone: string }; categories: unknown[]; expenses: unknown[];
        incomes: unknown[]; adjustments: unknown[]; transfers: unknown[];
      }>(sql`
        SELECT json_build_object('openingBalance',opening_balance::text,'carryOver',carry_over,'openingAllocation',opening_allocation,
          'pctNeeds',pct_needs,'pctFun',pct_fun,'pctSaving',pct_saving,'timezone',timezone) AS settings,
          (SELECT coalesce(json_agg(json_build_object('id',id,'name',name,'icon',icon,
            'defaultType',default_type,'isArchived',is_archived) ORDER BY id),'[]')
            FROM categories WHERE user_id = s.user_id) AS categories,
          (SELECT coalesce(json_agg(json_build_object('amount',amount::text,'categoryId',category_id,
            'type',type,'spentOn',spent_on,'note',note,'createdAt',created_at) ORDER BY id),'[]')
            FROM expenses WHERE user_id = s.user_id) AS expenses,
          (SELECT coalesce(json_agg(json_build_object('amount',amount::text,'source',source,
            'receivedOn',received_on,'allocation',allocation,'note',note,'createdAt',created_at) ORDER BY id),'[]')
            FROM incomes WHERE user_id = s.user_id) AS incomes,
          (SELECT coalesce(json_agg(json_build_object('appTotal',app_total::text,'actualTotal',actual_total::text,
            'delta',delta::text,'allocation',allocation,'adjustedOn',adjusted_on,'createdAt',created_at) ORDER BY id),'[]')
            FROM balance_adjustments WHERE user_id = s.user_id) AS adjustments,
          (SELECT coalesce(json_agg(json_build_object('from',from_type,'to',to_type,'note',note,'amount',amount::text,
            'date',transferred_on,'createdAt',created_at) ORDER BY id),'[]')
            FROM fund_transfers WHERE user_id = s.user_id) AS transfers
        FROM settings s WHERE s.user_id = ${id} FOR UPDATE`);
      if (!data) throw new Error();
      const count = data.categories.length + data.expenses.length + data.incomes.length + data.adjustments.length + data.transfers.length;
      if (count > maxBackupRows) return Response.json({ error: rowsError }, { status: 413 });
      const createdAt = new Date();
      const body = JSON.stringify({ app: "Kashflow", version: 2, createdAt, data });
      if (Buffer.byteLength(body) > maxBackupBytes) return Response.json({ error: sizeError }, { status: 413 });
      const day = getTodayInTimezone(data.settings.timezone);
      await tx.update(settings).set({ lastBackupAt: createdAt }).where(eq(settings.userId, id));
      return new Response(body, { headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="kashflow-cadangan-${day}.json"`,
        "Cache-Control": "private, no-store",
        "X-Backup-At": createdAt.toISOString(),
      } });
    });
  } catch {
    return Response.json({ error: "Cadangan belum dapat dibuat." }, { status: 500 });
  }
}
