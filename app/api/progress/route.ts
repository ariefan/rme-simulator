import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { getCaseProgress, saveCaseProgress } from "@/lib/progress";

const progressPayloadSchema = z.object({
  caseId: z.number().int().positive(),
  answers: z.record(z.string(), z.string()),
  unlockedTabs: z.number().int().min(1),
});

export async function GET(request: Request) {
  const session = await auth.api.getSession({
    headers: request.headers,
  });

  if (!session?.session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(request.url);
  const caseIdParam = url.searchParams.get("caseId");
  const caseId = caseIdParam ? Number(caseIdParam) : undefined;

  if (caseIdParam && Number.isNaN(caseId)) {
    return NextResponse.json({ error: "Invalid caseId" }, { status: 400 });
  }

  const progress = await getCaseProgress(session.session.user.id, caseId);
  return NextResponse.json({ progress });
}

export async function POST(request: Request) {
  const session = await auth.api.getSession({
    headers: request.headers,
  });

  if (!session?.session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const parsed = progressPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const progress = await saveCaseProgress(
    session.session.user.id,
    parsed.data
  );
  return NextResponse.json({ progress });
}
