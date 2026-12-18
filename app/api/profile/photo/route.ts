import { guardDeletion } from "@/lib/deletion";
import { eq } from "drizzle-orm";
import sharp from "sharp";
import { z } from "zod";
import { profilePhotos } from "@/db/schema";
import { db } from "@/lib/db";
import { imageType, photoLimit } from "@/lib/photo";
import { requireApiSession } from "@/lib/session";

const headers = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };
const mime = z.enum(["image/jpeg", "image/png", "image/webp"]);
const error = (message: string, status = 400) => Response.json({ error: message }, { headers, status });

async function decode(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) return error("Pilih foto terlebih dahulu.");
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > photoLimit) {
      await reader.cancel();
      return error("Ukuran foto melebihi 200 KB.", 413);
    }
    chunks.push(value);
  }
  const input = Buffer.concat(chunks);
  const type = mime.safeParse(request.headers.get("content-type"));
  if (!type.success || type.data !== imageType(input)) return error("Gunakan JPEG, PNG, atau WebP.", 415);
  try {
    const image = sharp(input, { limitInputPixels: 4096 ** 2, failOn: "warning" });
    const meta = await image.metadata();
    if (type.data !== "image/" + meta.format || (meta.pages ?? 1) > 1) return error("Pilih satu gambar diam.");
    const output = await image.rotate().resize(512, 512).webp({ quality: 80 }).toBuffer();
    if (output.length > photoLimit) return error("Ukuran foto melebihi 200 KB.", 413);
    return { mimeType: "image/webp", data: output.toString("base64"), version: crypto.randomUUID() };
  } catch {
    return error("Foto rusak atau tidak dapat dibaca.");
  }
}

async function handle(request: Request) {
  const { session } = await requireApiSession();
  if (!session) return error("Silakan masuk.", 401);
  if (!z.strictObject({}).safeParse(Object.fromEntries(new URL(request.url).searchParams)).success) {
    return error("Permintaan foto tidak valid.");
  }
  const userId = session.user.id;
  const owner = eq(profilePhotos.userId, userId);
  try {
    if (request.method === "GET") {
      const [photo] = await db.select({
        mimeType: profilePhotos.mimeType, data: profilePhotos.data, version: profilePhotos.version,
      }).from(profilePhotos).where(owner);
      return Response.json({ photo: photo ?? null }, { headers });
    }
    if (request.method === "DELETE") {
      const denied = await guardDeletion(request, userId);
      if (denied) return denied;
      await db.delete(profilePhotos).where(owner);
      return Response.json({ photo: null }, { headers });
    }
    const photo = await decode(request);
    if (photo instanceof Response) return photo;
    await db.insert(profilePhotos).values({ userId, ...photo }).onConflictDoUpdate({
      target: profilePhotos.userId, set: { ...photo, updatedAt: new Date() },
    });
    return Response.json({ photo }, { headers });
  } catch {
    return error("Foto tidak dapat diproses. Coba lagi.", 500);
  }
}

export { handle as GET, handle as PUT, handle as DELETE };
