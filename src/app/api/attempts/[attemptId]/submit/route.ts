import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { finalizeAttempt } from "@/lib/attempt-service";

export async function POST(
  _request: Request,
  context: { params: Promise<{ attemptId: string }> }
) {
  const { attemptId } = await context.params;
  const user = await getCurrentUser();
  const cookieStore = await cookies();
  const guestToken = cookieStore.get("quizforge_guest_token")?.value ?? null;

  const existing = await prisma.quizAttempt.findUnique({
    where: { id: attemptId },
    select: { id: true, userId: true, guestToken: true, status: true },
  });

  if (!existing) {
    return NextResponse.json({ error: "Attempt not found" }, { status: 404 });
  }

  const isAuthorized =
    (existing.userId && user?.id === existing.userId) ||
    (existing.guestToken && guestToken === existing.guestToken);

  if (!isAuthorized) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const finalized = await finalizeAttempt(attemptId);
  if (!finalized) {
    return NextResponse.json({ error: "Attempt not found" }, { status: 404 });
  }

  return NextResponse.json({
    attemptId: finalized.id,
    status: finalized.status,
    score: finalized.score,
    maxScore: finalized.maxScore,
    percentage: finalized.percentage,
    passed: finalized.passed,
  });
}
