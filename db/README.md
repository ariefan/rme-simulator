# RME Simulator Database Schema

This document describes the database schema for the RME (Rekam Medis Elektronik) Simulator application.

## Overview

The database is designed to store medical case simulations with detailed timelines, scaffolding questions, quizzes, and educational content for medical training.

## Database Structure

### Core Tables

#### `cases`
Main table storing case information.

**Key Fields:**
- `caseId`: Unique case identifier (e.g., "rme-01", "RME-25")
- `title`: Case title
- `setting`: Clinical setting (Puskesmas, IGD RS, Poli RS, etc.)
- `department`: Medical department (IPD, IKA, Saraf, Paru)
- `encounterType`: Type of encounter (outpatient, inpatient, emergency)
- `difficulty`: Case difficulty (ringan, sedang, berat)
- `skdiLevel`: SKDI competency level (4A, 3B, 3A, 2)
- `chiefComplaint`: Patient's main complaint
- `synopsis`: Case summary
- `keyExamFindings`: Key physical examination findings
- `keyLabResults`: Key laboratory results
- `managementSummary`: Treatment approach summary

#### `timelineDays`
Timeline progression for inpatient cases.

**Key Fields:**
- `caseId`: Reference to parent case
- `dayNumber`: Day sequence (0, 1, 2...)
- `label`: Day label (e.g., "Day 0 - IGD Puskesmas")
- `clinicalData`: JSON object with detailed clinical data for the day

**Clinical Data Structure:**
```json
{
  "history": { ... },
  "physical_exam": { ... },
  "labs": { ... },
  "progress": { ... },
  "assessment": "...",
  "plan": "..."
}
```

#### `scaffoldingSteps`
Teaching scaffolding/guided questions for each case or timeline day.

**Key Fields:**
- `caseId`: Reference to parent case
- `timelineDayId`: Reference to timeline day (null for outpatient)
- `stepId`: Unique step identifier (e.g., "S1", "G1-S1")
- `stage`: Learning stage
- `gate`: Gate identifier
- `prompt`: Main teaching question
- `expectedPoints`: JSON array of expected answer points
- `expectedAnswer`: Expected answer text
- `orderIndex`: Display order

#### `quizItems`
Quiz questions for assessment.

**Key Fields:**
- `caseId`: Reference to parent case
- `timelineDayId`: Reference to timeline day (null for final quiz)
- `quizId`: Quiz identifier (e.g., "Q1", "FQ1")
- `type`: Question type ("single_best_answer" or "sct")
- `question`: Question text
- `explanation`: Answer explanation
- `isFinalQuiz`: Whether this is a final quiz question

**Quiz Types:**
1. **Single Best Answer**: Multiple choice with one correct answer
2. **SCT (Script Concordance Test)**: Likert scale agreement questions

#### `quizOptions`
Answer options for single best answer questions.

**Key Fields:**
- `quizItemId`: Reference to parent quiz
- `optionKey`: Option identifier (A, B, C, D, E)
- `optionText`: Option text
- `orderIndex`: Display order

### Supporting Tables

#### `differentialDiagnoses`
List of differential diagnoses to consider for each case.

#### `redFlags`
Clinical red flags/warning signs for each case.

#### `learningObjectives`
Learning objectives for each case.

#### `educationPoints`
Discharge education points for patient counseling.

### User Progress Tracking

#### `userProgress`
Tracks individual user progress through cases.

**Key Fields:**
- `userId`: User identifier
- `caseId`: Case being worked on
- `currentDay`: Current timeline day
- `currentStep`: Current scaffolding step
- `completedSteps`: JSON array of completed step IDs
- `quizScores`: JSON object with quiz results
- `startedAt`: When user started the case
- `completedAt`: When user completed the case

## Data Relationships

```
cases
├── timelineDays (1:many)
│   ├── scaffoldingSteps (1:many)
│   └── quizItems (1:many)
├── scaffoldingSteps (1:many) [outpatient cases]
├── quizItems (1:many) [outpatient + final quiz]
│   └── quizOptions (1:many)
├── differentialDiagnoses (1:many)
├── redFlags (1:many)
├── learningObjectives (1:many)
├── educationPoints (1:many)
└── userProgress (1:many)
```

## Case Types

### Outpatient Cases
- No timeline structure
- Scaffolding steps directly attached to case
- Usually simpler, single-visit scenarios

### Inpatient Cases
- Timeline-based structure (Day 0, Day 1, Day 2...)
- Each day has its own clinical data, scaffolding, and quizzes
- Tracks disease progression over multiple days
- May end with discharge or referral

## Setup & Usage

### 1. Generate Migration

```bash
pnpm db:generate
```

This creates migration files based on the schema.

### 2. Push Schema to Database

```bash
pnpm db:push
```

This applies the schema to your SQLite database.

### 3. Seed Database

```bash
pnpm db:seed
```

This populates the database from JSON files in the `references/` folder.

### 4. Open Database Studio

```bash
pnpm db:studio
```

This opens Drizzle Studio for visual database exploration.

## JSON File Formats

The seed script handles two JSON formats:

### Array Format (Outpatient)
```json
[
  {
    "case_id": "RME-01",
    "title": "...",
    "scaffolding_steps": [...],
    "quiz_items": [...],
    "final_quiz": [...]
  }
]
```

### Object Format (Inpatient)
```json
{
  "case_id": "rme-21",
  "title": "...",
  "timeline": {
    "day_0": {
      "label": "...",
      "clinical_data": {...},
      "scaffolding": [...],
      "quiz_items": [...]
    }
  },
  "final_quiz": [...]
}
```

## Querying Examples

### Get all cases with their timeline

```typescript
import { db } from "./db";
import { cases, timelineDays } from "./db/schema";
import { eq } from "drizzle-orm";

const caseWithTimeline = await db.query.cases.findFirst({
  where: eq(cases.caseId, "rme-21"),
  with: {
    timelineDays: {
      orderBy: (days, { asc }) => [asc(days.dayNumber)],
      with: {
        scaffoldingSteps: {
          orderBy: (steps, { asc }) => [asc(steps.orderIndex)],
        },
        quizItems: {
          orderBy: (quiz, { asc }) => [asc(quiz.orderIndex)],
          with: {
            options: {
              orderBy: (opts, { asc }) => [asc(opts.orderIndex)],
            },
          },
        },
      },
    },
    differentialDiagnoses: true,
    redFlags: true,
    learningObjectives: true,
  },
});
```

### Get user progress

```typescript
const progress = await db.query.userProgress.findFirst({
  where: and(
    eq(userProgress.userId, userId),
    eq(userProgress.caseId, caseId)
  ),
  with: {
    case: true,
  },
});
```

## Schema Design Principles

1. **Normalization**: Repeated data (diagnoses, red flags, etc.) are in separate tables
2. **Flexibility**: Clinical data stored as JSON for complex nested structures
3. **Order Preservation**: `orderIndex` fields maintain original ordering
4. **Cascading Deletes**: Child records deleted when parent is deleted
5. **Type Safety**: Drizzle ORM provides full TypeScript type safety
6. **Scalability**: Designed to handle hundreds of cases efficiently

## Future Enhancements

Potential schema extensions:

- Case difficulty ratings from user feedback
- Case tags/categories for filtering
- Rich media attachments (images, videos)
- Collaborative case creation
- Case versioning
- Analytics and performance tracking
