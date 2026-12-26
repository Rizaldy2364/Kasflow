import { eq, sql } from "drizzle-orm";
import { balanceAdjustments, categories, expenses, fundTransfers, incomes, settings, user } from "@/db/schema";
import { maxBackupBytes, parseBackup, sizeError, type Backup } from "@/lib/backup";
import { limitOperation, noQuery } from "@/lib/deletion";
import { withTransaction } from "@/lib/db";
import { requireApiSession } from "@/lib/session";

async function readFile(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) return "";
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > maxBackupBytes) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  return new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(chunks));
}

async function replaceData(id: string, data: Backup["data"]) {
  await withTransaction(async tx => {
    // Serialize restores and prevent new foreign-key references during replacement.
    await tx.select({ id: user.id }).from(user).where(eq(user.id, id)).for("update");
    const [current] = await tx.select({ last: sql<string | null>`last_backup_at::text` })
      .from(settings).where(eq(settings.userId, id)).for("update");
    for (const table of [fundTransfers, expenses, incomes, balanceAdjustments, categories, settings]) {
      await tx.delete(table).where(eq(table.userId, id));
    }
    await tx.insert(settings).values({
      userId: id, ...data.settings, lastBackupAt: sql`${current?.last ?? null}::timestamptz`,
    });

    // Allocate IDs explicitly, independent of category names or RETURNING order.
    // Recordsets keep the bind count small and preserve sub-millisecond timestamps.
    const { rows } = await tx.execute<{ old: number; fresh: number }>(sql`
      WITH mapped AS MATERIALIZED (
        SELECT *, nextval(pg_get_serial_sequence('categories','id'))::int AS fresh
        FROM json_to_recordset(${JSON.stringify(data.categories)}::json)
          AS c(id int, name text, icon text, "defaultType" text, "isArchived" boolean)
      ), inserted AS (
        INSERT INTO categories (id,user_id,name,icon,default_type,is_archived)
        SELECT fresh,${id},name,icon,"defaultType","isArchived" FROM mapped RETURNING id
      )
      SELECT mapped.id AS old, fresh FROM mapped JOIN inserted ON inserted.id = fresh`);
    const map = new Map(rows.map(row => [row.old, row.fresh]));
    const spending = data.expenses.map(row => ({ ...row, categoryId: map.get(row.categoryId) }));
    await tx.execute(sql`
      INSERT INTO expenses (user_id,amount,category_id,type,spent_on,note,created_at)
      SELECT ${id},amount,"categoryId",type,"spentOn",note,"createdAt"
      FROM json_to_recordset(${JSON.stringify(spending)}::json)
        AS e(amount bigint,"categoryId" int,type text,"spentOn" date,note text,"createdAt" timestamptz)`);
    await tx.execute(sql`
      INSERT INTO incomes (user_id,amount,source,received_on,note,created_at,allocation)
      SELECT ${id},amount,source,"receivedOn",note,"createdAt",allocation
      FROM json_to_recordset(${JSON.stringify(data.incomes)}::json)
        AS i(amount bigint,source text,"receivedOn" date,note text,"createdAt" timestamptz,allocation jsonb)`);
    await tx.execute(sql`
      INSERT INTO balance_adjustments (user_id,app_total,actual_total,delta,adjusted_on,created_at,allocation)
      SELECT ${id},"appTotal","actualTotal",delta,"adjustedOn","createdAt",allocation
      FROM json_to_recordset(${JSON.stringify(data.adjustments)}::json)
        AS a("appTotal" bigint,"actualTotal" bigint,delta bigint,"adjustedOn" date,"createdAt" timestamptz,allocation jsonb)`);
    await tx.execute(sql`
      INSERT INTO fund_transfers (user_id,from_type,to_type,note,amount,transferred_on,created_at)
      SELECT ${id},"from","to",note,amount,"date","createdAt"
      FROM json_to_recordset(${JSON.stringify(data.transfers)}::json)
        AS t("from" text,"to" text,note text,amount bigint,"date" date,"createdAt" timestamptz)`);
  });
}

function reject(error: string, status = 400) {
  return Response.json({ error }, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const { session, unauthorizedResponse } = await requireApiSession();
  if (!session) return unauthorizedResponse;
  const id = session.user.id;
  const denied = await limitOperation(id, "restore");
  if (denied) return denied;
  if (!noQuery(request)) return reject("Parameter tidak valid.");
  if (Number(request.headers.get("content-length")) > maxBackupBytes) return reject(sizeError, 413);
  const text = await readFile(request).catch(() => "");
  if (text === null) return reject(sizeError, 413);
  const parsed = parseBackup(text);
  if ("error" in parsed) return reject(parsed.error);
  try {
    await replaceData(id, parsed.backup.data);
    return Response.json({ ok: true });
  } catch {
    return reject("Pemulihan gagal. Data Anda tidak berubah.", 500);
  }
}
