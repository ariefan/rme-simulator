"use server";

import "server-only";

import { db } from "@/db";
import { userProgress, cases } from "@/db/schema";
import { eq, and, isNull, desc } from "drizzle-orm";

export type DashboardStats = {
  completedCases: number;
  inProgressCases: number;
  totalCases: number;
  averageScore: number | null;
};

export type InProgressCase = {
  id: number;
  title: string;
  setting: string;
  department: string;
  progress: number;
  currentStep: number;
  updatedAt: Date;
};

export async function getDashboardStats(
  userId: string
): Promise<DashboardStats> {
  // Get all user progress
  const allProgress = await db.query.userProgress.findMany({
    where: eq(userProgress.userId, userId),
  });

  // Get total cases count
  const totalCases = await db.query.cases.findMany();

  // Count completed cases (where completedAt is set)
  const completedCases = allProgress.filter((p) => p.completedAt !== null).length;

  // Count in-progress cases (not completed)
  const inProgressCases = allProgress.filter((p) => p.completedAt === null).length;

  // Calculate average quiz score if available
  let totalScore = 0;
  let scoreCount = 0;

  allProgress.forEach((progress) => {
    const scores = progress.quizScores as Record<string, number> | null;
    if (scores && typeof scores === "object") {
      const quizScores = Object.values(scores).filter(
        (score): score is number => typeof score === "number"
      );
      if (quizScores.length > 0) {
        totalScore += quizScores.reduce((sum, score) => sum + score, 0);
        scoreCount += quizScores.length;
      }
    }
  });

  const averageScore = scoreCount > 0 ? totalScore / scoreCount : null;

  return {
    completedCases,
    inProgressCases,
    totalCases: totalCases.length,
    averageScore,
  };
}

export async function getInProgressCases(
  userId: string
): Promise<InProgressCase[]> {
  // Get in-progress cases (not completed) with case details
  const progressWithCases = await db.query.userProgress.findMany({
    where: and(
      eq(userProgress.userId, userId),
      isNull(userProgress.completedAt)
    ),
    with: {
      case: true,
    },
    orderBy: [desc(userProgress.updatedAt)],
    limit: 3,
  });

  const inProgressResults: InProgressCase[] = [];

  for (const p of progressWithCases) {
    if (!p.case) continue;

    const completedSteps = p.completedSteps as { unlockedTabs?: number } | null;
    const unlockedTabs = completedSteps?.unlockedTabs ?? 1;
    const totalTabs = 6; // Based on TAB_BLUEPRINT in cases-client.tsx

    inProgressResults.push({
      id: p.case.id,
      title: p.case.title,
      setting: p.case.setting,
      department: p.case.department,
      progress: Math.round((unlockedTabs / totalTabs) * 100),
      currentStep: p.currentStep,
      updatedAt: p.updatedAt ?? p.startedAt,
    });
  }

  return inProgressResults;
}
