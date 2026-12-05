import { sql } from "drizzle-orm";
import { connection, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET() {
  await connection();
  try {
    const result = await db.execute(sql`SELECT 1 AS ok`);
    return NextResponse.json({
      ok: true,
      database: result.rows[0]?.ok === 1,
    });
  } catch (error) {
    console.error("Database health check failed:", error);
    return NextResponse.json(
      { ok: false, error: "Database connection failed" },
      { status: 500 },
    );
  }
}
