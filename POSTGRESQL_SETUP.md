# PostgreSQL Setup Guide

## ✅ What's Been Done

Your RME Simulator has been successfully converted from SQLite to **PostgreSQL** for Vercel deployment!

### Changes Made:

1. **✅ Schema Updated** - All tables converted to use PostgreSQL types (`pgTable`, `serial`, `timestamp`, `jsonb`)
2. **✅ Database Connection** - Updated to use `postgres-js` client
3. **✅ Drizzle Config** - Configured for PostgreSQL dialect
4. **✅ Scripts Created** - Database setup and seeding scripts
5. **✅ Dependencies** - Added `postgres` package
6. **✅ Database Created** - `rme_simulator` database is ready

## 🚀 Quick Setup (3 Commands)

```bash
# 1. Push schema to database (creates all tables)
pnpm db:push
# When prompted, select: "Yes, I want to execute all statements"

# 2. Seed the database with all 25 medical cases
pnpm db:seed

# 3. (Optional) Open database studio to explore
pnpm db:studio
```

## 📋 Detailed Setup Instructions

### Prerequisites

- ✅ PostgreSQL 17.4 is running on localhost
- ✅ Database `rme_simulator` has been created
- ✅ Connection string in `.env.local`:
  ```
  DATABASE_URL=postgresql://postgres:postgres@localhost:5432/rme_simulator
  ```

### Step 1: Push Schema

```bash
pnpm db:push
```

This will create **14 tables**:

**Auth Tables:**
- `user` - User accounts
- `session` - User sessions
- `account` - OAuth accounts
- `verification` - Email verification tokens

**Case Tables:**
- `cases` - Main medical cases (25 cases)
- `timeline_days` - Day-by-day progression (inpatient cases)
- `scaffolding_steps` - Teaching questions
- `quiz_items` - Assessment questions
- `quiz_options` - Quiz answer options
- `differential_diagnoses` - Alternative diagnoses
- `red_flags` - Clinical warning signs
- `learning_objectives` - Educational goals
- `education_points` - Patient education
- `user_progress` - Learner progress tracking

### Step 2: Seed Database

```bash
pnpm db:seed
```

This will import **all 25 medical cases** from `references/` folder:

**Outpatient Cases (20):**
- RME-01 to RME-20 (Hypertension, Gastritis, Diabetes, Flu, etc.)

**Inpatient Cases (5):**
- rme-21: Diare akut (2 days)
- rme-22: Asma eksaserbasi (2 days, ending with referral)
- rme-23: Pielonefritis
- rme-24: Hepatitis A (2 days, ending with referral)
- rme-25: Hipoglikemia berulang (2 days)

Expected output:
```
🌱 Starting database seeding...
📚 Found 25 cases to seed

📝 Seeding case: RME-01 - Pusing di Antara Tumpukan Laporan
✅ Successfully seeded case: RME-01

...

🎉 Database seeding completed successfully!
```

## 🔄 Database Management Commands

### View Database

```bash
pnpm db:studio
```
Opens Drizzle Studio at `https://local.drizzle.studio`

### Clear All Data

```bash
pnpm db:clear
```
⚠️ **Warning**: Deletes all data from all tables (keeps schema intact)

### Reseed After Changes

```bash
pnpm db:clear && pnpm db:seed
```

### Full Reset

```bash
# Drop and recreate database
psql -U postgres -c "DROP DATABASE IF EXISTS rme_simulator;"
psql -U postgres -c "CREATE DATABASE rme_simulator;"

# Push schema and seed
pnpm db:push  # Select "Yes" when prompted
pnpm db:seed
```

## 🌐 Environment Variables

Your `.env.local` file contains:

```bash
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/rme_simulator
BETTER_AUTH_SECRET=dhpjv9j4rJYeroKIaYN54GjtXxy5Xof+omwnxtZpvy4=
BETTER_AUTH_URL=http://localhost:3000
NEXT_PUBLIC_BETTER_AUTH_URL=http://localhost:3000
```

### For Vercel Deployment

Add these environment variables in Vercel dashboard:

1. `DATABASE_URL` - Your Vercel Postgres connection string
2. `BETTER_AUTH_SECRET` - Same secret from .env.local
3. `BETTER_AUTH_URL` - Your production URL (e.g., https://rme-simulator.vercel.app)
4. `NEXT_PUBLIC_BETTER_AUTH_URL` - Same as BETTER_AUTH_URL

## 📊 Database Schema Overview

```
cases (25 records)
├── Basic Info (title, setting, department, difficulty)
├── Clinical Data (complaints, exam findings, lab results)
├── Timeline Days (for 5 inpatient cases)
│   ├── Day-by-day progression
│   └── Clinical data per day
├── Scaffolding Steps (teaching questions)
├── Quiz Items (assessments)
│   └── Quiz Options (answer choices)
├── Differential Diagnoses
├── Red Flags (warning signs)
├── Learning Objectives
└── Education Points (discharge instructions)
```

## 🔍 Verify Installation

Check that tables were created:

```bash
psql -U postgres -d rme_simulator -c "\dt"
```

Expected output: **14 tables** listed

Check that cases were seeded:

```bash
psql -U postgres -d rme_simulator -c "SELECT count(*) FROM cases;"
```

Expected output: **25 cases**

## 🐛 Troubleshooting

### "password authentication failed"

Update `.env.local` with correct PostgreSQL credentials:
```bash
DATABASE_URL=postgresql://YOUR_USER:YOUR_PASSWORD@localhost:5432/rme_simulator
```

### "database does not exist"

Create it manually:
```bash
psql -U postgres -c "CREATE DATABASE rme_simulator;"
```

### Tables not created

Manually select "Yes" when running:
```bash
pnpm db:push
```

### Seed fails

1. Make sure all 25 JSON files in `references/` are valid
2. Verify with: `pnpm type-check`
3. Clear and reseed:
   ```bash
   pnpm db:clear
   pnpm db:seed
   ```

## 📚 Database Features

### PostgreSQL Advantages

✅ **Serverless Compatible** - Works perfectly on Vercel
✅ **JSONB Support** - Efficient storage of complex clinical data
✅ **Serial IDs** - Auto-incrementing primary keys
✅ **Timestamps** - Automatic `created_at`/`updated_at`
✅ **Foreign Keys** - Cascade deletes for data integrity
✅ **Indexing** - Fast queries on case_id, user_id, etc.

### Data Types Used

- `serial` - Auto-incrementing integers (PostgreSQL-specific)
- `text` - Variable-length strings
- `integer` - Whole numbers
- `timestamp` - Date and time with timezone
- `boolean` - True/false values
- `jsonb` - Binary JSON for flexible nested data

## 🚢 Deployment to Vercel

### 1. Add Vercel Postgres

```bash
# In your Vercel project
vercel env add DATABASE_URL
# Paste your Vercel Postgres connection string
```

### 2. Run Migrations on Vercel

Option A: Use Vercel Postgres dashboard to run:
```sql
-- Copy the SQL from: pnpm db:push output
```

Option B: Deploy and run seed script:
```bash
# After deploying to Vercel
vercel env pull .env.production
pnpm db:push --config drizzle.config.ts
pnpm db:seed
```

### 3. Verify Deployment

Check your Vercel Postgres dashboard to see:
- ✅ 14 tables created
- ✅ 25 cases inserted
- ✅ All relationships intact

## 📖 Next Steps

1. **Run Setup** - Execute the 3 commands above
2. **Test API** - Create API routes to fetch cases
3. **Build UI** - Create components to display cases
4. **Deploy** - Push to Vercel with Postgres

---

**Ready to go!** 🎉 Your database is configured for both local development and Vercel production deployment.
