import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { getConversationText } from "@/lib/beyond-presence";

export const runtime = "nodejs";

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function POST(request) {
  const { userId } = await auth();

  if (!userId) {
    return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const agentId = String(body.agentId || "").trim();

    if (!agentId || agentId.length > 200) {
      return NextResponse.json(
        { error: "Interview session is missing. Please try again." },
        { status: 400 }
      );
    }

    for (let attempt = 0; attempt < 4; attempt++) {
      const conversationText = await getConversationText(agentId);

      if (conversationText) {
        return NextResponse.json({ conversationText });
      }

      if (attempt < 3) {
        await wait(4000);
      }
    }

    return NextResponse.json(
      {
        error:
          "I couldn't get the interview transcript. Please wait a few seconds and click Try again, or use Text mode.",
      },
      { status: 502 }
    );
  } catch (error) {
    const message = error.message || "";

    if (message.includes("Beyond Presence key")) {
      return NextResponse.json({ error: message }, { status: 502 });
    }

    return NextResponse.json(
      {
        error:
          "I couldn't get the interview transcript. Please wait a few seconds and click Try again, or use Text mode.",
      },
      { status: 502 }
    );
  }
}
