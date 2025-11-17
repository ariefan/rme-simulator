# RME Simulator - Database Setup Guide

## Overview

This guide explains the database schema and setup process for the RME (Rekam Medis Elektronik) Simulator, a medical case training application.

## What Was Done

### 1. Database Schema Design

Created a comprehensive Drizzle ORM schema ([db/schema/cases.ts](db/schema/cases.ts)) with the following tables:

#### Core Tables
- **`cases`** - Main case information (diagnosis, settings, difficulty, etc.)
- **`timelineDays`** - Day-by-day progression for inpatient cases
- **`scaffoldingSteps`** - Teaching questions and guided learning steps
- **`quizItems`** - Assessment questions (multiple choice & script concordance tests)
- **`quizOptions`** - Answer options for multiple choice questions

#### Supporting Tables
- **`differentialDiagnoses`** - Alternative diagnoses to consider
- **`redFlags`** - Warning signs requiring immediate attention
- **`learningObjectives`** - Educational goals for each case
- **`educationPoints`** - Patient discharge education points

#### User Tracking
- **`userProgress`** - Track learner progress through cases

### 2. Data Seeding

Created an automated seeding script ([db/seed.ts](db/seed.ts)) that:

- ✅ Reads all JSON files from `references/` folder
- ✅ Handles both array format (outpatient) and object format (inpatient)
- ✅ Populates all tables with proper relationships
- ✅ Preserves order of items with `orderIndex` fields
- ✅ Handles nested data structures (timelines, quizzes, scaffolding)

### 3. Configuration Updates

Updated the following files:

- **`db/index.ts`** - Updated to import all schemas
- **`drizzle.config.ts`** - Updated to use consolidated schema
- **`package.json`** - Added `db:seed` script
- **`db/schema/index.ts`** - Created to export all schemas

## Schema Highlights

### Case Structure

```
Case
├── Basic Info (title, setting, department, difficulty)
├── Clinical Data (chief complaint, exam findings, lab results)
├── Timeline Days (for inpatient cases)
│   ├── Day 0, Day 1, Day 2, etc.
│   └── Each day has clinical data, scaffolding, and quizzes
├── Scaffolding Steps (teaching questions)
├── Quiz Items (assessments)
├── Differential Diagnoses
├── Red Flags
├── Learning Objectives
└── Education Points
```

### Key Features

1. **Flexible Clinical Data Storage**
   - Complex nested data stored as JSON in `clinicalData` field
   - Allows for variable structure across different case types

2. **Timeline-Based Learning**
   - Inpatient cases progress day-by-day
   - Each day can have different clinical presentations
   - Supports realistic disease progression

3. **Scaffolded Learning**
   - Guided questions help learners think through cases
   - Expected answers provided for feedback
   - Unlocks next steps progressively

4. **Multiple Quiz Types**
   - Single Best Answer (multiple choice)
   - Script Concordance Tests (Likert scale)
   - Final quizzes for comprehensive assessment

5. **Type Safety**
   - Full TypeScript support via Drizzle ORM
   - Autocomplete for all queries
   - Compile-time error checking

## Setup Instructions

### 1. Push Schema to Database

```bash
pnpm db:push
```

This creates all tables in your SQLite database. When prompted, select "Yes, I want to execute all statements".

### 2. Seed Database

```bash
pnpm db:seed
```

This populates the database from JSON files in the `references/` folder.

Expected output:
```
🌱 Starting database seeding...
📚 Found X cases to seed

📝 Seeding case: rme-01 - Case Title
✅ Successfully seeded case: rme-01

...

🎉 Database seeding completed successfully!
```

### 3. Verify Database

```bash
pnpm db:studio
```

This opens Drizzle Studio in your browser to explore the database visually.

## JSON File Structure

The seeding script handles two formats:

### Outpatient Cases (Array Format)
```json
[
  {
    "case_id": "RME-01",
    "title": "Case Title",
    "setting": "Puskesmas",
    "encounter_type": "outpatient",
    "scaffolding_steps": [...],
    "quiz_items": [...],
    "final_quiz": [...]
  }
]
```

### Inpatient Cases (Object Format)
```json
{
  "case_id": "rme-21",
  "title": "Case Title",
  "setting": "Rawat inap puskesmas",
  "encounter_type": "inpatient",
  "timeline": {
    "day_0": {
      "label": "Day 0 - Admission",
      "clinical_data": {...},
      "scaffolding": [...],
      "quiz_items": [...]
    },
    "day_1": {...},
    "day_2": {...}
  },
  "final_quiz": [...]
}
```

## Current Data

Based on the JSON files in `references/`:

- ✅ 9 JSON files found
- ✅ Mix of outpatient (rajal_batch) and inpatient (ranap) cases
- ✅ Cases covering various specialties (IPD, IKA, Saraf, Paru)
- ✅ Multiple difficulty levels and SKDI competency levels

## Query Examples

### Get case with full timeline

```typescript
import { db } from "./db";
import { cases } from "./db/schema";
import { eq } from "drizzle-orm";

const fullCase = await db.query.cases.findFirst({
  where: eq(cases.caseId, "rme-21"),
  with: {
    timelineDays: {
      orderBy: (days, { asc }) => [asc(days.dayNumber)],
      with: {
        scaffoldingSteps: true,
        quizItems: {
          with: { options: true }
        }
      }
    },
    differentialDiagnoses: true,
    redFlags: true,
    learningObjectives: true,
  },
});
```

### Get all cases for a specialty

```typescript
const ipdCases = await db.query.cases.findMany({
  where: eq(cases.department, "IPD"),
  orderBy: (cases, { asc }) => [asc(cases.difficulty)],
});
```

### Track user progress

```typescript
import { userProgress } from "./db/schema";

await db.insert(userProgress).values({
  userId: "user123",
  caseId: 1,
  currentDay: 0,
  currentStep: 0,
  completedSteps: [],
  quizScores: {},
});
```

## Next Steps

### For Development:

1. **Create API Routes**
   - `GET /api/cases` - List all cases
   - `GET /api/cases/[id]` - Get specific case with timeline
   - `POST /api/progress` - Save user progress
   - `GET /api/progress/[userId]` - Get user progress

2. **Build UI Components**
   - Case browser/selector
   - Timeline navigator
   - Scaffolding question display
   - Quiz interface
   - Progress tracker

3. **Add Features**
   - Search and filter cases
   - Bookmark cases
   - Performance analytics
   - Peer comparison
   - Case recommendations

### For Content:

1. **Add More Cases**
   - Create new JSON files in `references/`
   - Follow existing format
   - Run `pnpm db:seed` to import

2. **Enhance Existing Cases**
   - Update JSON files
   - Re-run seeding (may need to clear DB first)

## Database Management

### Clear and Reseed

```bash
# Remove database file
rm sqlite.db

# Recreate schema
pnpm db:push

# Reseed data
pnpm db:seed
```

### Backup Database

```bash
# Copy database file
cp sqlite.db sqlite.backup.db
```

### View Schema

```bash
# Open Drizzle Studio
pnpm db:studio
```

## Troubleshooting

### "Table already exists" error
- Delete `sqlite.db` and run `pnpm db:push` again

### Seeding fails on specific case
- Check JSON file format
- Verify all required fields are present
- Check console for specific error message

### TypeScript errors
- Run `pnpm type-check` to identify issues
- Ensure all imports are correct

## Architecture Benefits

1. **Normalized Data** - No duplication, efficient storage
2. **Type Safety** - Full TypeScript support
3. **Flexibility** - JSON fields for complex/variable data
4. **Scalability** - Handles hundreds of cases efficiently
5. **Maintainability** - Clear structure, easy to extend
6. **Performance** - Indexed relationships for fast queries

## Documentation

- 📚 Full schema documentation: [db/README.md](db/README.md)
- 🔧 Schema definition: [db/schema/cases.ts](db/schema/cases.ts)
- 🌱 Seeding logic: [db/seed.ts](db/seed.ts)
- ⚙️ Drizzle config: [drizzle.config.ts](drizzle.config.ts)

---

**Ready to start!** Run the setup commands above to populate your database and begin developing the RME Simulator application.
