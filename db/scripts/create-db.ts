import postgres from "postgres";
import dotenv from "dotenv";

// Load environment variables from .env.local
dotenv.config({ path: ".env.local" });

const DATABASE_URL = process.env.DATABASE_URL;

if (!DATABASE_URL) {
  console.error("❌ DATABASE_URL environment variable is not set");
  process.exit(1);
}

// Assert that DATABASE_URL is defined
const dbUrl: string = DATABASE_URL;

async function createDatabase() {
  try {
    // Parse the connection string to get database name
    const url = new URL(dbUrl);
    const dbName = url.pathname.slice(1); // Remove leading slash

    // Connect to postgres database (default)
    const postgresUrl = dbUrl.replace(`/${dbName}`, "/postgres");
    const sql = postgres(postgresUrl, { max: 1 });

    console.log(`🔍 Checking if database '${dbName}' exists...`);

    // Check if database exists
    const result = await sql`
      SELECT 1 FROM pg_database WHERE datname = ${dbName}
    `;

    if (result.length > 0) {
      console.log(`✅ Database '${dbName}' already exists`);
    } else {
      console.log(`📝 Creating database '${dbName}'...`);

      // Create database (cannot use parameterized query for CREATE DATABASE)
      await sql.unsafe(`CREATE DATABASE "${dbName}"`);

      console.log(`✅ Database '${dbName}' created successfully`);
    }

    await sql.end();
  } catch (error) {
    console.error("❌ Error creating database:", error);
    process.exit(1);
  }
}

createDatabase()
  .then(() => {
    console.log("✨ Database setup complete");
    process.exit(0);
  })
  .catch((error) => {
    console.error("💥 Database setup failed:", error);
    process.exit(1);
  });
