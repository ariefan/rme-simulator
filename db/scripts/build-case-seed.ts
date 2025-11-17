import fs from "fs";
import path from "path";

type RawCase = Record<string, any>;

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

const referencesDir = path.join(process.cwd(), "references");
const outputFile = path.join(referencesDir, "compiled-cases.json");

function main() {
  if (!fs.existsSync(referencesDir)) {
    throw new Error(`References directory not found: ${referencesDir}`);
  }

  const files = fs
    .readdirSync(referencesDir)
    .filter((file) => file.endsWith(".json"));

  if (files.length === 0) {
    throw new Error("No JSON files found in references/ directory.");
  }

  const structuredCases: StructuredCase[] = [];

  for (const fileName of files) {
    const filePath = path.join(referencesDir, fileName);
    const content = fs.readFileSync(filePath, "utf-8");
    const parsed = JSON.parse(content);
    const casesArray: RawCase[] = Array.isArray(parsed) ? parsed : [parsed];

    casesArray.forEach((caseData, index) => {
      structuredCases.push(toStructuredCase(caseData, fileName, index));
    });
  }

  const payload = {
    generatedAt: new Date().toISOString(),
    totalCases: structuredCases.length,
    cases: structuredCases,
  };

  fs.writeFileSync(outputFile, JSON.stringify(payload, null, 2));
  console.log(`✅ Generated ${structuredCases.length} cases -> ${outputFile}`);
}

function toStructuredCase(
  rawCase: RawCase,
  sourceFile: string,
  originalIndex: number
): StructuredCase {
  return {
    metadata: {
      sourceFile,
      originalIndex,
    },
    case: {
      caseId: rawCase.case_id,
      title: rawCase.title,
      setting: rawCase.setting,
      department: rawCase.department,
      primaryDiagnosis: rawCase.primary_diagnosis,
      workingDiagnosis: rawCase.working_diagnosis,
      skdiLevel: rawCase.skdi_level,
      skdiCondition: rawCase.skdi_condition,
      difficulty: rawCase.difficulty,
      encounterType:
        rawCase.encounter_type || inferEncounterType(rawCase.setting),
      chiefComplaint: rawCase.chief_complaint,
      synopsis: rawCase.synopsis,
      keyExamFindings: rawCase.key_exam_findings,
      keyLabResults: rawCase.key_lab_results,
      managementSummary: rawCase.management_summary,
      dischargeSummary: rawCase.discharge_plan?.summary,
    },
    differentialDiagnoses: normalizeSimpleList(
      rawCase.differential_diagnoses,
      "diagnosis"
    ),
    redFlags: normalizeSimpleList(rawCase.red_flags_clinical, "redFlag"),
    learningObjectives: normalizeSimpleList(
      rawCase.learning_objectives,
      "objective"
    ),
    educationPoints: normalizeSimpleList(
      rawCase.discharge_plan?.key_education_points,
      "point"
    ),
    scaffoldingSteps: normalizeScaffolding(rawCase.scaffolding_steps),
    quizItems: normalizeQuizItems(rawCase.quiz_items),
    finalQuiz: normalizeQuizItems(rawCase.final_quiz, true),
    timelineDays: normalizeTimeline(rawCase.timeline),
  };
}

function normalizeSimpleList(
  list: string[] | undefined,
  key: "diagnosis" | "redFlag" | "objective" | "point"
) {
  if (!list?.length) return [];

  return list.map((value, index) => ({
    [key]: value,
    orderIndex: index,
  })) as any;
}

function normalizeScaffolding(
  steps?: RawCase["scaffolding_steps"]
): StructuredScaffoldingStep[] {
  if (!steps?.length) return [];

  return steps.map((step: any, index: number) => {
    const promptStudent = Array.isArray(step.prompt_student)
      ? step.prompt_student
      : undefined;
    const prompt =
      step.prompt ??
      (promptStudent ? promptStudent.join("\n\n") : "Prompt not provided");

    return {
      stepId: step.step_id ?? `step-${index + 1}`,
      stage: step.stage,
      gate: step.gate,
      tab: step.tab,
      prompt,
      promptStudent,
      expectedFocus: step.expected_focus,
      expectedPoints: step.expected_points,
      expectedAnswer: step.expected_answer,
      unlocksNextTab: step.unlocks_next_tab,
      orderIndex: index,
    };
  });
}

function normalizeQuizItems(
  quizzes?: RawCase["quiz_items"],
  isFinalQuiz = false
): StructuredQuizItem[] {
  if (!quizzes?.length) return [];

  return quizzes.map((quiz: any, index: number) => ({
    quizId: quiz.quiz_id ?? `quiz-${index + 1}`,
    type: quiz.type,
    question: quiz.question,
    explanation: quiz.explanation,
    correctOption: quiz.correct_option,
    correctScale: quiz.correct_scale ?? null,
    scale: quiz.scale ?? null,
    isFinalQuiz,
    orderIndex: index,
    options: normalizeQuizOptions(quiz.options),
  }));
}

function normalizeQuizOptions(options?: Record<string, string>) {
  if (!options) return [];
  return Object.entries(options).map(([optionKey, optionText], index) => ({
    optionKey,
    optionText,
    orderIndex: index,
  }));
}

function normalizeTimeline(
  timeline?: Record<string, RawCase["timeline"]>
): StructuredTimelineDay[] {
  if (!timeline) return [];

  return Object.entries(timeline)
    .map(([dayKey, payload]) => ({
      dayKey,
      dayNumber: extractDayNumber(dayKey),
      label: (payload as any).label ?? dayKey,
      clinicalData: (payload as any).clinical_data,
      scaffoldingSteps: normalizeScaffolding((payload as any).scaffolding),
      quizItems: normalizeQuizItems((payload as any).quiz_items),
    }))
    .sort((a, b) => a.dayNumber - b.dayNumber);
}

function extractDayNumber(dayKey: string) {
  const match = dayKey.match(/\d+/);
  return match ? Number(match[0]) : 0;
}

function inferEncounterType(setting: string) {
  const normalized = setting?.toLowerCase() ?? "";
  if (normalized.includes("inap") || normalized.includes("rawat inap")) {
    return "inpatient";
  }
  if (normalized.includes("igd") || normalized.includes("emergency")) {
    return "emergency";
  }
  return "outpatient";
}

main();
