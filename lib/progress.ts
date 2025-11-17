"use server";

import "server-only";

import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { userProgress } from "@/db/schema";
import type { CaseProgressPayload, CaseProgressState } from "@/types/progress";

type StoredCaseProgress = {
  answers: Record<string, string>;
  unlockedTabs: number;
};

function toStoredPayload(payload: CaseProgressPayload): StoredCaseProgress {
  const sanitizedAnswers = Object.entries(payload.answers).reduce<Record<string, string>>((acc, [promptId, answer]) => {
    acc[promptId] = typeof answer === "string" ? answer.trim() : "";
    return acc;
  }, {});

  return {
    answers: sanitizedAnswers,
    unlockedTabs: Math.max(1, payload.unlockedTabs),
  };
}

function mapRowToProgress(
  row: typeof userProgress.$inferSelect
): CaseProgressState {
  const stored = (row.completedSteps ?? {}) as Partial<StoredCaseProgress>;
  const answers =
    stored.answers && typeof stored.answers === "object"
      ? stored.answers
      : {};
  const unlockedTabs =
    typeof stored.unlockedTabs === "number" && stored.unlockedTabs > 0
      ? stored.unlockedTabs
      : Math.max(1, row.currentStep || 1);

  return {
    caseId: row.caseId,
    answers,
    unlockedTabs,
    updatedAt: row.updatedAt?.toISOString() ?? new Date().toISOString(),
  };
}

export async function getCaseProgress(
  userId: string,
  caseId?: number
): Promise<CaseProgressState[]> {
  const whereClause = caseId
    ? and(eq(userProgress.userId, userId), eq(userProgress.caseId, caseId))
    : eq(userProgress.userId, userId);

  const rows = await db.query.userProgress.findMany({
    where: whereClause,
  });

  return rows.map(mapRowToProgress);
}

export async function saveCaseProgress(
  userId: string,
  payload: CaseProgressPayload
): Promise<CaseProgressState> {
  const storedPayload = toStoredPayload(payload);
  const now = new Date();

  const existing = await db.query.userProgress.findFirst({
    where: and(
      eq(userProgress.userId, userId),
      eq(userProgress.caseId, payload.caseId)
    ),
  });

  if (existing) {
    await db
      .update(userProgress)
      .set({
        currentStep: storedPayload.unlockedTabs,
        completedSteps: storedPayload,
        updatedAt: now,
      })
      .where(eq(userProgress.id, existing.id));
  } else {
    await db.insert(userProgress).values({
      userId,
      caseId: payload.caseId,
      currentDay: 0,
      currentStep: storedPayload.unlockedTabs,
      completedSteps: storedPayload,
      quizScores: {},
      updatedAt: now,
    });
  }

  return {
    caseId: payload.caseId,
    answers: storedPayload.answers,
    unlockedTabs: storedPayload.unlockedTabs,
    updatedAt: now.toISOString(),
  };
}
