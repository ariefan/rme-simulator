import "./load-env";
import fs from "fs";
import path from "path";
import { eq } from "drizzle-orm";
import { db } from "../index";
import * as schema from "../schema";

const compiledFilePath = path.join(
  process.cwd(),
  "references",
  "compiled-cases.json"
);

type StructuredCasePayload = {
  generatedAt: string;
  totalCases: number;
  cases: StructuredCase[];
};

type StructuredCase = {
  metadata: {
    sourceFile: string;
    originalIndex: number;
  };
  case: {
    caseId: string;
    title: string;
    setting: string;
    department: string;
    primaryDiagnosis?: string;
    workingDiagnosis?: string;
    skdiLevel?: string;
    skdiCondition?: string;
    difficulty: string;
    encounterType: string;
    chiefComplaint: string;
    synopsis: string;
    keyExamFindings: string;
    keyLabResults: string;
    managementSummary: string;
    dischargeSummary?: string;
  };
  differentialDiagnoses: Array<{ diagnosis: string; orderIndex: number }>;
  redFlags: Array<{ redFlag: string; orderIndex: number }>;
  learningObjectives: Array<{ objective: string; orderIndex: number }>;
  educationPoints: Array<{ point: string; orderIndex: number }>;
  scaffoldingSteps: StructuredScaffoldingStep[];
  quizItems: StructuredQuizItem[];
  finalQuiz: StructuredQuizItem[];
  timelineDays: StructuredTimelineDay[];
};

type StructuredScaffoldingStep = {
  stepId: string;
  stage?: string;
  gate?: string;
  tab?: string;
  prompt: string;
  promptStudent?: string[];
  expectedFocus?: string;
  expectedPoints?: unknown;
  expectedAnswer?: string;
  unlocksNextTab?: string;
  orderIndex: number;
};

type StructuredQuizItem = {
  quizId: string;
  type: string;
  question: string;
  explanation: string;
  correctOption?: string;
  correctScale?: string[] | null;
  scale?: string[] | null;
  isFinalQuiz: boolean;
  orderIndex: number;
  options: Array<{
    optionKey: string;
    optionText: string;
    orderIndex: number;
  }>;
};

type StructuredTimelineDay = {
  dayKey: string;
  dayNumber: number;
  label: string;
  clinicalData?: Record<string, unknown>;
  scaffoldingSteps: StructuredScaffoldingStep[];
  quizItems: StructuredQuizItem[];
};

export async function seedCasesFromCompiledFile(
  filePath = compiledFilePath
): Promise<void> {
  if (!fs.existsSync(filePath)) {
    throw new Error(
      `Compiled case file not found: ${filePath}. Run "pnpm db:build-case-seed" first.`
    );
  }

  console.log("🌱 Seeding cases from compiled file...");

  const payload = JSON.parse(
    fs.readFileSync(filePath, "utf-8")
  ) as StructuredCasePayload;

  console.log(`📚 Found ${payload.cases.length} cases to seed`);

  for (const structuredCase of payload.cases) {
    await seedSingleCase(structuredCase);
  }

  console.log("✅ Case seeding complete");
}

async function seedSingleCase(structuredCase: StructuredCase) {
  const baseCase = structuredCase.case;

  const [caseRecord] = await db
    .insert(schema.cases)
    .values({
      caseId: baseCase.caseId,
      title: baseCase.title,
      setting: baseCase.setting,
      department: baseCase.department,
      primaryDiagnosis: baseCase.primaryDiagnosis,
      workingDiagnosis: baseCase.workingDiagnosis,
      skdiLevel: baseCase.skdiLevel,
      skdiCondition: baseCase.skdiCondition,
      difficulty: baseCase.difficulty,
      encounterType: baseCase.encounterType,
      chiefComplaint: baseCase.chiefComplaint,
      synopsis: baseCase.synopsis,
      keyExamFindings: baseCase.keyExamFindings,
      keyLabResults: baseCase.keyLabResults,
      managementSummary: baseCase.managementSummary,
      dischargeSummary: baseCase.dischargeSummary,
    })
    .onConflictDoUpdate({
      target: schema.cases.caseId,
      set: {
        title: baseCase.title,
        setting: baseCase.setting,
        department: baseCase.department,
        primaryDiagnosis: baseCase.primaryDiagnosis,
        workingDiagnosis: baseCase.workingDiagnosis,
        skdiLevel: baseCase.skdiLevel,
        skdiCondition: baseCase.skdiCondition,
        difficulty: baseCase.difficulty,
        encounterType: baseCase.encounterType,
        chiefComplaint: baseCase.chiefComplaint,
        synopsis: baseCase.synopsis,
        keyExamFindings: baseCase.keyExamFindings,
        keyLabResults: baseCase.keyLabResults,
        managementSummary: baseCase.managementSummary,
        dischargeSummary: baseCase.dischargeSummary,
        updatedAt: new Date(),
      },
    })
    .returning();

  if (!caseRecord) {
    throw new Error(`Failed to insert or update case ${baseCase.caseId}`);
  }

  const caseId = caseRecord.id;

  await clearExistingCaseData(caseId);

  await insertSimpleList(
    structuredCase.differentialDiagnoses,
    (item) => ({
      caseId,
      diagnosis: item.diagnosis,
      orderIndex: item.orderIndex,
    }),
    (values) => db.insert(schema.differentialDiagnoses).values(values)
  );

  await insertSimpleList(
    structuredCase.redFlags,
    (item) => ({
      caseId,
      redFlag: item.redFlag,
      orderIndex: item.orderIndex,
    }),
    (values) => db.insert(schema.redFlags).values(values)
  );

  await insertSimpleList(
    structuredCase.learningObjectives,
    (item) => ({
      caseId,
      objective: item.objective,
      orderIndex: item.orderIndex,
    }),
    (values) => db.insert(schema.learningObjectives).values(values)
  );

  await insertSimpleList(
    structuredCase.educationPoints,
    (item) => ({
      caseId,
      point: item.point,
      orderIndex: item.orderIndex,
    }),
    (values) => db.insert(schema.educationPoints).values(values)
  );

  await insertScaffoldingCollection(caseId, null, structuredCase.scaffoldingSteps);

  await insertQuizCollection(caseId, null, structuredCase.quizItems);

  for (const timelineDay of structuredCase.timelineDays) {
    const [timelineRecord] = await db
      .insert(schema.timelineDays)
      .values({
        caseId,
        dayNumber: timelineDay.dayNumber,
        label: timelineDay.label,
        clinicalData: timelineDay.clinicalData,
      })
      .returning();

    if (!timelineRecord) {
      throw new Error(
        `Failed to insert timeline day ${timelineDay.dayKey} for case ${baseCase.caseId}`
      );
    }

    await insertScaffoldingCollection(
      caseId,
      timelineRecord.id,
      timelineDay.scaffoldingSteps
    );
    await insertQuizCollection(
      caseId,
      timelineRecord.id,
      timelineDay.quizItems
    );
  }

  await insertQuizCollection(caseId, null, structuredCase.finalQuiz);
}

async function clearExistingCaseData(caseId: number) {
  await db
    .delete(schema.quizItems)
    .where(eq(schema.quizItems.caseId, caseId));

  await db
    .delete(schema.scaffoldingSteps)
    .where(eq(schema.scaffoldingSteps.caseId, caseId));

  await db
    .delete(schema.timelineDays)
    .where(eq(schema.timelineDays.caseId, caseId));

  await db
    .delete(schema.differentialDiagnoses)
    .where(eq(schema.differentialDiagnoses.caseId, caseId));

  await db
    .delete(schema.redFlags)
    .where(eq(schema.redFlags.caseId, caseId));

  await db
    .delete(schema.learningObjectives)
    .where(eq(schema.learningObjectives.caseId, caseId));

  await db
    .delete(schema.educationPoints)
    .where(eq(schema.educationPoints.caseId, caseId));
}

async function insertSimpleList<T>(
  list: T[],
  mapFn: (item: T) => Record<string, unknown>,
  insertFn: (values: Record<string, unknown>[]) => Promise<unknown>
) {
  if (!list.length) return;
  const values = list.map(mapFn);
  if (!values.length) return;
  await insertFn(values);
}

async function insertScaffoldingCollection(
  caseId: number,
  timelineDayId: number | null,
  steps: StructuredScaffoldingStep[]
) {
  if (!steps.length) return;

  await db.insert(schema.scaffoldingSteps).values(
    steps.map((step) => ({
      caseId,
      timelineDayId,
      stepId: step.stepId,
      stage: step.stage,
      gate: step.gate,
      tab: step.tab,
      prompt: step.prompt,
      promptStudent: step.promptStudent,
      expectedFocus: step.expectedFocus,
      expectedPoints: step.expectedPoints,
      expectedAnswer: step.expectedAnswer,
      unlocksNextTab: step.unlocksNextTab,
      orderIndex: step.orderIndex,
    }))
  );
}

async function insertQuizCollection(
  caseId: number,
  timelineDayId: number | null,
  quizzes: StructuredQuizItem[]
) {
  if (!quizzes.length) return;

  for (const quiz of quizzes) {
    await insertQuizItem(caseId, timelineDayId, quiz);
  }
}

async function insertQuizItem(
  caseId: number,
  timelineDayId: number | null,
  quiz: StructuredQuizItem
) {
  const [quizRecord] = await db
    .insert(schema.quizItems)
    .values({
      caseId,
      timelineDayId,
      quizId: quiz.quizId,
      type: quiz.type,
      question: quiz.question,
      explanation: quiz.explanation,
      correctOption: quiz.correctOption,
      correctScale: quiz.correctScale,
      scale: quiz.scale,
      isFinalQuiz: quiz.isFinalQuiz,
      orderIndex: quiz.orderIndex,
    })
    .returning();

  if (!quizRecord) {
    throw new Error(`Failed to insert quiz item ${quiz.quizId} for case ${caseId}`);
  }

  if (!quiz.options.length) {
    return;
  }

  await db.insert(schema.quizOptions).values(
    quiz.options.map((option) => ({
      quizItemId: quizRecord.id,
      optionKey: option.optionKey,
      optionText: option.optionText,
      orderIndex: option.orderIndex,
    }))
  );
}

if (require.main === module) {
  seedCasesFromCompiledFile()
    .then(() => {
      console.log("✅ Case seeding complete");
      process.exit(0);
    })
    .catch((error) => {
      console.error("❌ Case seeding failed:", error);
      process.exit(1);
    });
}
