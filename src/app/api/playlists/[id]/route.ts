import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";

import { db } from "@/db";
import { playlists } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

async function ownedPlaylist(id: number, userId: number) {
  const rows = await db
    .select({ id: playlists.id })
    .from(playlists)
    .where(and(eq(playlists.id, id), eq(playlists.userId, userId)))
    .limit(1);
  return rows[0] ?? null;
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "unauthorised" }, { status: 401 });
  const { id } = await params;
  const playlistId = Number(id);
  if (!Number.isFinite(playlistId)) return NextResponse.json({ error: "invalid playlist" }, { status: 400 });
  if (!(await ownedPlaylist(playlistId, user.id))) {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }

  const body = (await request.json().catch(() => ({}))) as { name?: string; description?: string };
  const name = body.name !== undefined ? String(body.name).trim().slice(0, 80) : undefined;
  const description = body.description !== undefined ? String(body.description).trim().slice(0, 240) : undefined;
  if (name !== undefined && !name.length) {
    return NextResponse.json({ error: "A playlist needs a name" }, { status: 400 });
  }

  await db
    .update(playlists)
    .set({
      ...(name !== undefined ? { name } : {}),
      ...(description !== undefined ? { description } : {}),
    })
    .where(eq(playlists.id, playlistId));

  return NextResponse.json({ ok: true });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "unauthorised" }, { status: 401 });
  const { id } = await params;
  const playlistId = Number(id);
  if (!Number.isFinite(playlistId)) return NextResponse.json({ error: "invalid playlist" }, { status: 400 });
  if (!(await ownedPlaylist(playlistId, user.id))) {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }
  await db.delete(playlists).where(eq(playlists.id, playlistId));
  return NextResponse.json({ ok: true });
}
