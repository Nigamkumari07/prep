import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import AIInterviewerClient from "./_components/AIInterviewerClient";

export default async function AIInterviewerPage() {
  const { userId } = await auth();

  if (!userId) {
    redirect("/sign-in");
  }

  return <AIInterviewerClient />;
}
