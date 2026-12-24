import { NextResponse } from "next/server";

import { askNandhaAi } from "@/lib/ai";
import { getCurrentUser } from "@/lib/auth";
import { getListeningProfile } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let message = "";
  try {
    const body = (await request.json()) as { message?: string };
    message = String(body.message ?? "").trim().slice(0, 400);
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  if (message.length < 2) {
    return NextResponse.json({ error: "Tell NANDHA AI what you feel like listening to." }, { status: 400 });
  }

  try {
    const result = await askNandhaAi(message);
    const user = await getCurrentUser();

    // privacy control: only use history when the listener has personalisation enabled
    let personalised = false;
    if (user?.personalize) {
      const profile = await getListeningProfile(user.id);
      personalised = profile.totalPlays > 0;
    }

    return NextResponse.json({
      ...result,
      personalised,
      engine: result.engine,
    });
  } catch (error) {
    console.error("NANDHA AI error", error);
    return NextResponse.json({ error: "NANDHA AI could not answer right now. Please try again." }, { status: 500 });
  }
}
