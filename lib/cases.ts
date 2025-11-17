"use server";

import "server-only";

import { asc } from "drizzle-orm";
import { db } from "@/db";
import {
  cases,
  differentialDiagnoses,
  redFlags,
  learningObjectives,
  educationPoints,
  scaffoldingSteps,
  quizItems,
  quizOptions,
  timelineDays,
} from "@/db/schema";

type CaseBase = typeof cases.$inferSelect;
type Differential = typeof differentialDiagnoses.$inferSelect;
type RedFlag = typeof redFlags.$inferSelect;
type LearningObjective = typeof learningObjectives.$inferSelect;
type EducationPoint = typeof educationPoints.$inferSelect;
type ScaffoldingStep = typeof scaffoldingSteps.$inferSelect;
type QuizItem = typeof quizItems.$inferSelect;
type QuizOption = typeof quizOptions.$inferSelect;
type TimelineDay = typeof timelineDays.$inferSelect;

export type CaseWithRelations = CaseBase & {
  differentialDiagnoses: Differential[];
  redFlags: RedFlag[];
  learningObjectives: LearningObjective[];
  educationPoints: EducationPoint[];
  scaffoldingSteps: ScaffoldingStep[];
  quizItems: (QuizItem & { options: QuizOption[] })[];
  timelineDays: (TimelineDay & {
    scaffoldingSteps: ScaffoldingStep[];
    quizItems: (QuizItem & { options: QuizOption[] })[];
  })[];
};

export async function getCasesWithRelations(): Promise<CaseWithRelations[]> {
  const [caseList, diffList, redFlagList, objectiveList, educationList, stepList, quizList, optionList, timelineList] =
    await Promise.all([
      db.select().from(cases).orderBy(asc(cases.title)),
      db.select().from(differentialDiagnoses).orderBy(asc(differentialDiagnoses.caseId), asc(differentialDiagnoses.orderIndex)),
      db.select().from(redFlags).orderBy(asc(redFlags.caseId), asc(redFlags.orderIndex)),
      db.select().from(learningObjectives).orderBy(asc(learningObjectives.caseId), asc(learningObjectives.orderIndex)),
      db.select().from(educationPoints).orderBy(asc(educationPoints.caseId), asc(educationPoints.orderIndex)),
      db.select().from(scaffoldingSteps).orderBy(asc(scaffoldingSteps.caseId), asc(scaffoldingSteps.orderIndex)),
      db.select().from(quizItems).orderBy(asc(quizItems.caseId), asc(quizItems.orderIndex)),
      db.select().from(quizOptions).orderBy(asc(quizOptions.quizItemId), asc(quizOptions.orderIndex)),
      db.select().from(timelineDays).orderBy(asc(timelineDays.caseId), asc(timelineDays.dayNumber)),
    ]);

  const caseMap = new Map<number, CaseWithRelations>(
    caseList.map((kasus) => [
      kasus.id,
      {
        ...kasus,
        differentialDiagnoses: [],
        redFlags: [],
        learningObjectives: [],
        educationPoints: [],
        scaffoldingSteps: [],
        quizItems: [],
        timelineDays: [],
      },
    ])
  );

  const optionMap = optionList.reduce<Record<number, QuizOption[]>>((acc, option) => {
    acc[option.quizItemId] = acc[option.quizItemId] || [];
    acc[option.quizItemId].push(option);
    return acc;
  }, {});

  const timelineMap = new Map<number, (TimelineDay & { scaffoldingSteps: ScaffoldingStep[]; quizItems: (QuizItem & { options: QuizOption[] })[] })>();

  timelineList.forEach((day) => {
    const enriched = { ...day, scaffoldingSteps: [] as ScaffoldingStep[], quizItems: [] as (QuizItem & { options: QuizOption[] })[] };
    timelineMap.set(day.id, enriched);
    caseMap.get(day.caseId)?.timelineDays.push(enriched);
  });

  diffList.forEach((diff) => {
    caseMap.get(diff.caseId)?.differentialDiagnoses.push(diff);
  });
  redFlagList.forEach((flag) => {
    caseMap.get(flag.caseId)?.redFlags.push(flag);
  });
  objectiveList.forEach((objective) => {
    caseMap.get(objective.caseId)?.learningObjectives.push(objective);
  });
  educationList.forEach((point) => {
    caseMap.get(point.caseId)?.educationPoints.push(point);
  });

  stepList.forEach((step) => {
    if (step.timelineDayId) {
      timelineMap.get(step.timelineDayId)?.scaffoldingSteps.push(step);
    } else {
      caseMap.get(step.caseId)?.scaffoldingSteps.push(step);
    }
  });

  quizList.forEach((quiz) => {
    const enriched = { ...quiz, options: optionMap[quiz.id] || [] };
    if (quiz.timelineDayId) {
      timelineMap.get(quiz.timelineDayId)?.quizItems.push(enriched);
    } else {
      caseMap.get(quiz.caseId)?.quizItems.push(enriched);
    }
  });

  return Array.from(caseMap.values());
}
