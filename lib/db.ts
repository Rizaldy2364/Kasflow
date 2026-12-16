import { neon, Pool } from "@neondatabase/serverless";
import { drizzle as interactive, type NeonDatabase } from "drizzle-orm/neon-serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "@/db/schema";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error("DATABASE_URL is not set");
}

const sql = neon(databaseUrl);
export const db = drizzle(sql, { schema });

// The HTTP driver cannot run application code between statements in a transaction.
export async function withTransaction<T>(
  run: (tx: NeonDatabase) => Promise<T>,
) {
  const pool = new Pool({ connectionString: databaseUrl, max: 1 });
  try {
    return await interactive(pool).transaction(run, { isolationLevel: "read committed" });
  } finally {
    await pool.end();
  }
}
