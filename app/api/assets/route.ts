import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { and, desc, eq } from "drizzle-orm";
import { assets, getDb } from "@/db";
import { isClerkConfigured } from "@/lib/clerk";
import { isDatabaseConfigured } from "@/lib/env";
import { ensureDbUserForClerkUser } from "@/lib/user-sync";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" } as const;

export async function GET(request: Request) {
  if (!isClerkConfigured) {
    return NextResponse.json(
      { error: "Authentication is not configured." },
      { status: 503, headers: NO_STORE }
    );
  }

  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json(
      { error: "Please sign in first." },
      { status: 401, headers: NO_STORE }
    );
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Database is not configured yet." },
      { status: 503, headers: NO_STORE }
    );
  }

  const portalUser = await ensureDbUserForClerkUser(userId);
  const { searchParams } = new URL(request.url);
  const limit = Math.min(
    Math.max(Number(searchParams.get("limit") ?? 24) || 24, 1),
    48
  );

  const db = getDb();
  const [imageRows, thumbRows] = await Promise.all([
    db
      .select()
      .from(assets)
      .where(and(eq(assets.userId, portalUser.id), eq(assets.kind, "image")))
      .orderBy(desc(assets.createdAt))
      .limit(limit),
    db
      .select()
      .from(assets)
      .where(
        and(eq(assets.userId, portalUser.id), eq(assets.kind, "thumbnail"))
      )
      .orderBy(desc(assets.createdAt))
      .limit(limit),
  ]);

  const thumbByPrefix = new Map<string, string>();
  for (const thumb of thumbRows) {
    const prefix = thumb.storageKey.replace(/-thumb\.webp$/, "");
    thumbByPrefix.set(prefix, thumb.url);
  }

  return NextResponse.json(
    {
      images: imageRows.map((img) => {
        const prefix = img.storageKey.replace(/\.webp$/, "");
        return {
          id: img.id,
          conversationId: img.conversationId,
          url: img.url,
          thumbnailUrl: thumbByPrefix.get(prefix) ?? img.url,
          mime: img.mime,
          width: img.width,
          height: img.height,
          createdAt: img.createdAt.toISOString(),
        };
      }),
    },
    { status: 200, headers: NO_STORE }
  );
}
