import { sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireApiSession } from "@/lib/session";

export async function GET() {
  const { unauthorizedResponse } = await requireApiSession();
  if (unauthorizedResponse) return unauthorizedResponse;
  try {
    const result = await db.execute(sql`SELECT 1 AS ok`);
    return NextResponse.json({
      ok: true,
      database: result.rows[0]?.ok === 1,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Database connection failed" },
      { status: 500 },
    );
  }
}
