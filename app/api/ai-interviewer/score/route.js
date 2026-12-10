import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { scoreInterview } from "@/lib/ai-interviewer";

export const runtime = "nodejs";

export async function POST(request) {
  const { userId } = await auth();

  if (!userId) {
    return NextResponse.json(
      { error: "Please sign in to use AI Interviewer." },
      { status: 401 }
    );
  }

  try {
    const body = await request.json();

    const role = String(body.role || "").trim();
    const resumeText = String(body.resumeText || "").trim();
    const questions = body.questions;
    const answers = body.answers;
    const videoTranscript = String(body.conversationText || "").trim();

    if (!role || role.length > 60) {
      return NextResponse.json(
        { error: "Please provide a valid interview role." },
        { status: 400 }
      );
    }

    if (!resumeText || resumeText.length > 6000) {
      return NextResponse.json(
        { error: "Resume information is missing. Please upload your resume again." },
        { status: 400 }
      );
    }

    if (
      !Array.isArray(questions) ||
      questions.length !== 3 ||
      questions.some(
        (question) => typeof question !== "string" || !question.trim()
      )
    ) {
      return NextResponse.json(
        { error: "Please generate your interview questions again." },
        { status: 400 }
      );
    }

    let conversationText = "";

    if (videoTranscript) {
      if (!videoTranscript.includes("Candidate:")) {
        return NextResponse.json(
          {
            error:
              "I didn't hear any answers in the interview. You can try the video interview again or use Text mode.",
          },
          { status: 400 }
        );
      }

      conversationText = videoTranscript.slice(0, 12000);
    } else {
      if (
        !Array.isArray(answers) ||
        answers.length !== 3 ||
        answers.every((answer) => !String(answer || "").trim())
      ) {
        return NextResponse.json(
          { error: "Please answer at least one question before submitting." },
          { status: 400 }
        );
      }

      conversationText = questions
        .map((question, index) => {
          const answer = String(answers[index] || "").trim();
          return `Question ${index + 1}: ${question}\nCandidate answer: ${
            answer || "Not answered."
          }`;
        })
        .join("\n\n");
    }

    const result = await scoreInterview(
      role,
      resumeText,
      questions,
      conversationText
    );

    return NextResponse.json({ result });
  } catch (error) {
    const message = error.message || "";

    if (message.includes("A required API key is missing")) {
      return NextResponse.json({ error: message }, { status: 500 });
    }

    return NextResponse.json(
      {
        error:
          "The AI could not score your interview right now. Your answers are kept for this session. Please wait a moment and click Try again.",
      },
      { status: 502 }
    );
  }
}
