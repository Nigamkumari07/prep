import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { createInterviewer } from "@/lib/beyond-presence";

export const runtime = "nodejs";

export async function POST(request) {
  const { userId } = await auth();

  if (!userId) {
    return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const name = String(body.name || "").trim();
    const role = String(body.role || "").trim();
    const questions = body.questions;

    if (!name || name.length > 40) {
      return NextResponse.json(
        { error: "Please type your name so I know what to call you." },
        { status: 400 }
      );
    }

    if (!role || role.length > 60) {
      return NextResponse.json(
        { error: "Please type the role you are applying for." },
        { status: 400 }
      );
    }

    if (
      !Array.isArray(questions) ||
      questions.length !== 3 ||
      questions.some((q) => typeof q !== "string" || !q.trim())
    ) {
      return NextResponse.json(
        { error: "Please generate your interview questions again." },
        { status: 400 }
      );
    }

    const agentId = await createInterviewer(name, role, questions);

    return NextResponse.json({ agentId });
  } catch (error) {
    const message = error.message || "The video interviewer could not start right now.";

    const status = message.includes("required API key") ? 500 : 502;

    return NextResponse.json({ error: message }, { status });
  }
}
