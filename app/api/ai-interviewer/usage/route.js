import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { getMinutesLeft } from "@/lib/beyond-presence";

export const runtime = "nodejs";

export async function GET() {
  const { userId } = await auth();

  if (!userId) {
    return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  }

  const minutesLeft = await getMinutesLeft();

  return NextResponse.json({
    minutesLeft,
    available: minutesLeft === null || minutesLeft >= 2,
  });
}
