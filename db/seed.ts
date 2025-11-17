import "./scripts/load-env";
import { seedDefaultUsers } from "./scripts/seed-users";
import { seedCasesFromCompiledFile } from "./scripts/seed-cases";

async function run() {
  try {
    await seedDefaultUsers();
    await seedCasesFromCompiledFile();
    console.log("✨ Seeding process finished");
    process.exit(0);
  } catch (error) {
    console.error("💥 Seeding process failed:", error);
    process.exit(1);
  }
}

run();
