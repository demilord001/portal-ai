import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { and, eq } from "drizzle-orm";
import sharp from "sharp";
import { z } from "zod";
import { assets, getDb } from "@/db";
import { isClerkConfigured } from "@/lib/clerk";
import { isDatabaseConfigured } from "@/lib/env";
import { ensureDbUserForClerkUser } from "@/lib/user-sync";

export const dynamic = "force-dynamic";

const idSchema = z.string().uuid();
const formatSchema = z.enum(["png", "jpg"]).default("png");

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!isClerkConfigured) {
    return NextResponse.json(
      { error: "Authentication is not configured." },
      { status: 503 }
    );
  }

  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Database is not configured yet." },
      { status: 503 }
    );
  }

  const { id } = await context.params;
  const parsedId = idSchema.safeParse(id);
  if (!parsedId.success) {
    return NextResponse.json({ error: "Image not found." }, { status: 404 });
  }

  const { searchParams } = new URL(request.url);
  const format = formatSchema.parse(searchParams.get("format") ?? "png");

  const portalUser = await ensureDbUserForClerkUser(userId);
  const db = getDb();
  const [asset] = await db
    .select()
    .from(assets)
    .where(and(eq(assets.id, parsedId.data), eq(assets.userId, portalUser.id)))
    .limit(1);

  if (!asset) {
    return NextResponse.json({ error: "Image not found." }, { status: 404 });
  }

  const upstream = await fetch(asset.url);
  if (!upstream.ok) {
    return NextResponse.json(
      { error: "Could not download image." },
      { status: 502 }
    );
  }

  const sourceBuffer = Buffer.from(await upstream.arrayBuffer());
  const outBuffer =
    format === "jpg"
      ? await sharp(sourceBuffer).jpeg({ quality: 90 }).toBuffer()
      : await sharp(sourceBuffer).png().toBuffer();

  return new Response(new Uint8Array(outBuffer), {
    status: 200,
    headers: {
      "Content-Type": format === "jpg" ? "image/jpeg" : "image/png",
      "Content-Disposition": `attachment; filename="portal-lumen.${format}"`,
      "Cache-Control": "private, max-age=3600",
    },
  });
}
