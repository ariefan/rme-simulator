import { db } from "../index";
import * as schema from "../schema";
import { sql } from "drizzle-orm";

async function clearAllData() {
  console.log("🗑️  Clearing all data from database...\n");

  try {
    // Disable foreign key checks temporarily
    await db.execute(sql`SET session_replication_role = 'replica'`);

    // Delete from all case-related tables (in reverse dependency order)
    console.log("Deleting user progress...");
    await db.delete(schema.userProgress);

    console.log("Deleting quiz options...");
    await db.delete(schema.quizOptions);

    console.log("Deleting quiz items...");
    await db.delete(schema.quizItems);

    console.log("Deleting scaffolding steps...");
    await db.delete(schema.scaffoldingSteps);

    console.log("Deleting timeline days...");
    await db.delete(schema.timelineDays);

    console.log("Deleting education points...");
    await db.delete(schema.educationPoints);

    console.log("Deleting learning objectives...");
    await db.delete(schema.learningObjectives);

    console.log("Deleting red flags...");
    await db.delete(schema.redFlags);

    console.log("Deleting differential diagnoses...");
    await db.delete(schema.differentialDiagnoses);

    console.log("Deleting cases...");
    await db.delete(schema.cases);

    // Re-enable foreign key checks
    await db.execute(sql`SET session_replication_role = 'origin'`);

    console.log("\n✅ All data cleared successfully!");
  } catch (error) {
    console.error("\n❌ Error clearing data:", error);
    throw error;
  }
}

clearAllData()
  .then(() => {
    console.log("✨ Clear operation complete");
    process.exit(0);
  })
  .catch((error) => {
    console.error("💥 Clear operation failed:", error);
    process.exit(1);
  });
