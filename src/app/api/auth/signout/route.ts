import { NextResponse } from "next/server";

import { destroySession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  await destroySession();
  return NextResponse.redirect(new URL("/welcome", request.url), { status: 303 });
}

export async function GET(request: Request) {
  await destroySession();
  return NextResponse.redirect(new URL("/welcome", request.url), { status: 303 });
}
