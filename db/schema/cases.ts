import { pgTable, text, integer, serial, timestamp, jsonb, boolean } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

// Main cases table
export const cases = pgTable("cases", {
  id: serial("id").primaryKey(),
  caseId: text("case_id").notNull().unique(), // e.g., "rme-01", "RME-01"
  title: text("title").notNull(),
  setting: text("setting").notNull(), // "Puskesmas", "IGD RS", "Poli RS", "Rawat inap"
  department: text("department").notNull(), // "IPD", "IKA", "Saraf", "Paru"
  primaryDiagnosis: text("primary_diagnosis"),
  workingDiagnosis: text("working_diagnosis"),
  skdiLevel: text("skdi_level"), // "4A", "3B", "3A", "2"
  skdiCondition: text("skdi_condition"),
  difficulty: text("difficulty").notNull(), // "ringan", "sedang", "berat"
  encounterType: text("encounter_type").notNull(), // "outpatient", "inpatient", "emergency"
  chiefComplaint: text("chief_complaint").notNull(),
  synopsis: text("synopsis").notNull(),
  keyExamFindings: text("key_exam_findings").notNull(),
  keyLabResults: text("key_lab_results").notNull(),
  managementSummary: text("management_summary").notNull(),
  dischargeSummary: text("discharge_summary"), // from discharge_plan.summary
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// Timeline days for inpatient cases
export const timelineDays = pgTable("timeline_days", {
  id: serial("id").primaryKey(),
  caseId: integer("case_id")
    .notNull()
    .references(() => cases.id, { onDelete: "cascade" }),
  dayNumber: integer("day_number").notNull(), // 0, 1, 2, etc.
  label: text("label").notNull(), // "Day 0 - IGD Puskesmas"
  clinicalData: jsonb("clinical_data"), // Store as JSONB for flexibility
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Scaffolding/teaching steps
export const scaffoldingSteps = pgTable("scaffolding_steps", {
  id: serial("id").primaryKey(),
  caseId: integer("case_id")
    .notNull()
    .references(() => cases.id, { onDelete: "cascade" }),
  timelineDayId: integer("timeline_day_id").references(() => timelineDays.id, { onDelete: "cascade" }), // null for outpatient
  stepId: text("step_id").notNull(), // "S1", "G1-S1"
  stage: text("stage"), // "initial_presentation", "exam", etc.
  gate: text("gate"), // gate identifier for inpatient
  tab: text("tab"), // tab name
  prompt: text("prompt").notNull(), // Main prompt/question
  promptStudent: jsonb("prompt_student"), // Array of prompts for outpatient
  expectedFocus: text("expected_focus"),
  expectedPoints: jsonb("expected_points"), // Array of expected points
  expectedAnswer: text("expected_answer"),
  unlocksNextTab: text("unlocks_next_tab"),
  orderIndex: integer("order_index").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Quiz items
export const quizItems = pgTable("quiz_items", {
  id: serial("id").primaryKey(),
  caseId: integer("case_id")
    .notNull()
    .references(() => cases.id, { onDelete: "cascade" }),
  timelineDayId: integer("timeline_day_id").references(() => timelineDays.id, { onDelete: "cascade" }), // null for final quiz
  quizId: text("quiz_id").notNull(), // "Q1", "G1-Q1", "FQ1"
  type: text("type").notNull(), // "single_best_answer", "sct"
  question: text("question").notNull(),
  explanation: text("explanation").notNull(),
  correctOption: text("correct_option"), // "A", "B", "C", etc. for single_best_answer
  correctScale: jsonb("correct_scale"), // Array for sct
  scale: jsonb("scale"), // Scale options for sct
  isFinalQuiz: boolean("is_final_quiz").notNull().default(false),
  orderIndex: integer("order_index").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Quiz options (for single best answer questions)
export const quizOptions = pgTable("quiz_options", {
  id: serial("id").primaryKey(),
  quizItemId: integer("quiz_item_id")
    .notNull()
    .references(() => quizItems.id, { onDelete: "cascade" }),
  optionKey: text("option_key").notNull(), // "A", "B", "C", "D", "E"
  optionText: text("option_text").notNull(),
  orderIndex: integer("order_index").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Differential diagnoses
export const differentialDiagnoses = pgTable("differential_diagnoses", {
  id: serial("id").primaryKey(),
  caseId: integer("case_id")
    .notNull()
    .references(() => cases.id, { onDelete: "cascade" }),
  diagnosis: text("diagnosis").notNull(),
  orderIndex: integer("order_index").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Clinical red flags
export const redFlags = pgTable("red_flags", {
  id: serial("id").primaryKey(),
  caseId: integer("case_id")
    .notNull()
    .references(() => cases.id, { onDelete: "cascade" }),
  redFlag: text("red_flag").notNull(),
  orderIndex: integer("order_index").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Learning objectives
export const learningObjectives = pgTable("learning_objectives", {
  id: serial("id").primaryKey(),
  caseId: integer("case_id")
    .notNull()
    .references(() => cases.id, { onDelete: "cascade" }),
  objective: text("objective").notNull(),
  orderIndex: integer("order_index").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Discharge education points
export const educationPoints = pgTable("education_points", {
  id: serial("id").primaryKey(),
  caseId: integer("case_id")
    .notNull()
    .references(() => cases.id, { onDelete: "cascade" }),
  point: text("point").notNull(),
  orderIndex: integer("order_index").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// User progress tracking
export const userProgress = pgTable("user_progress", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull(),
  caseId: integer("case_id")
    .notNull()
    .references(() => cases.id, { onDelete: "cascade" }),
  currentDay: integer("current_day").notNull().default(0),
  currentStep: integer("current_step").notNull().default(0),
  completedSteps: jsonb("completed_steps"), // Array of completed step IDs
  quizScores: jsonb("quiz_scores"), // Object with quiz scores
  startedAt: timestamp("started_at").notNull().defaultNow(),
  completedAt: timestamp("completed_at"),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// Relations
export const casesRelations = relations(cases, ({ many }) => ({
  timelineDays: many(timelineDays),
  scaffoldingSteps: many(scaffoldingSteps),
  quizItems: many(quizItems),
  differentialDiagnoses: many(differentialDiagnoses),
  redFlags: many(redFlags),
  learningObjectives: many(learningObjectives),
  educationPoints: many(educationPoints),
  userProgress: many(userProgress),
}));

export const timelineDaysRelations = relations(timelineDays, ({ one, many }) => ({
  case: one(cases, {
    fields: [timelineDays.caseId],
    references: [cases.id],
  }),
  scaffoldingSteps: many(scaffoldingSteps),
  quizItems: many(quizItems),
}));

export const scaffoldingStepsRelations = relations(scaffoldingSteps, ({ one }) => ({
  case: one(cases, {
    fields: [scaffoldingSteps.caseId],
    references: [cases.id],
  }),
  timelineDay: one(timelineDays, {
    fields: [scaffoldingSteps.timelineDayId],
    references: [timelineDays.id],
  }),
}));

export const quizItemsRelations = relations(quizItems, ({ one, many }) => ({
  case: one(cases, {
    fields: [quizItems.caseId],
    references: [cases.id],
  }),
  timelineDay: one(timelineDays, {
    fields: [quizItems.timelineDayId],
    references: [timelineDays.id],
  }),
  options: many(quizOptions),
}));

export const quizOptionsRelations = relations(quizOptions, ({ one }) => ({
  quizItem: one(quizItems, {
    fields: [quizOptions.quizItemId],
    references: [quizItems.id],
  }),
}));

export const userProgressRelations = relations(userProgress, ({ one }) => ({
  case: one(cases, {
    fields: [userProgress.caseId],
    references: [cases.id],
  }),
}));
