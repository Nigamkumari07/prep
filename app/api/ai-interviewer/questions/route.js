import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { PDFParse } from "pdf-parse";
import { makeQuestions } from "@/lib/ai-interviewer";

export const runtime = "nodejs";

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const MAX_RESUME_LENGTH = 6000;

function errorResponse(message, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export async function POST(request) {
  const { userId } = await auth();

  if (!userId) {
    return errorResponse("Please sign in to use AI Interviewer.", 401);
  }

  let parser;

  try {
    const formData = await request.formData();
    const role = String(formData.get("role") || "").trim();
    const file = formData.get("resume");

    if (!role) {
      return errorResponse("Please type the role you are applying for.");
    }

    if (role.length > 60) {
      return errorResponse("Role must be 60 characters or fewer.");
    }

    if (!file || typeof file.arrayBuffer !== "function") {
      return errorResponse("Please upload your resume as a PDF.");
    }

    if (file.size > MAX_FILE_SIZE) {
      return errorResponse("Resume PDF must be 5 MB or smaller.");
    }

    if (file.size === 0) {
      return errorResponse("The uploaded PDF is empty. Please try another file.");
    }

    const buffer = Buffer.from(await file.arrayBuffer());

    // Verify the actual PDF signature instead of trusting the filename or MIME type.
    if (buffer.subarray(0, 5).toString("ascii") !== "%PDF-") {
      return errorResponse(
        "That file is not a PDF. Please upload your resume as a .pdf file."
      );
    }

    try {
      parser = new PDFParse({ data: new Uint8Array(buffer) });
      const result = await parser.getText();
      const resumeText = String(result?.text || "")
        .replace(/\u0000/g, " ")
        .trim();

      if (resumeText.length < 100) {
        return errorResponse(
          "I couldn't find any text in this PDF. It may be a scanned picture. Please upload a PDF where you can select and copy the text."
        );
      }

      const limitedResume = resumeText.slice(0, MAX_RESUME_LENGTH);

      let questions;

      try {
        questions = await makeQuestions(role, limitedResume);
      } catch (error) {
        const message = error.message || "";

        if (message.includes("A required API key is missing")) {
          return errorResponse(message, 500);
        }

        return errorResponse(
          "The AI could not write your questions right now. Please wait a moment and click Try again.",
          502
        );
      }

      return NextResponse.json({
        questions,
        resumeText: limitedResume,
      });
    } catch {
      return errorResponse(
        "I couldn't open this PDF. It may be damaged or password-protected. Please try another file."
      );
    }
  } catch {
    return errorResponse("Something went wrong while processing your resume.", 500);
  } finally {
    if (parser) {
      try {
        await parser.destroy();
      } catch {
        // Ignore parser cleanup errors.
      }
    }
  }
}
