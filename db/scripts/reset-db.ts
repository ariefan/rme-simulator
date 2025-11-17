import "./load-env";

import fs from "fs/promises";
import path from "path";
import { migrationClient } from "../index";

async function resetDatabase() {
  console.log("🧨 Dropping public schema...");
  await migrationClient`DROP SCHEMA IF EXISTS public CASCADE`;
  await migrationClient`CREATE SCHEMA public`;
  await migrationClient`GRANT ALL ON SCHEMA public TO postgres`;
  await migrationClient`GRANT ALL ON SCHEMA public TO public`;
  console.log("✅ Database schema recreated");
}

async function removeMigrationsFolder() {
  const migrationsPath = path.join(process.cwd(), "db", "migrations");
  console.log(`🧹 Removing migrations folder (${migrationsPath})...`);
  await fs.rm(migrationsPath, { recursive: true, force: true });
  console.log("✅ Migrations folder removed");
}

async function run() {
  try {
    await resetDatabase();
    await removeMigrationsFolder();
    console.log("✨ Database reset complete");
    process.exit(0);
  } catch (error) {
    console.error("❌ Database reset failed:", error);
    process.exit(1);
  } finally {
    await migrationClient.end({ timeout: 5 });
  }
}

run();
