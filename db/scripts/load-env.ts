import fs from "fs";
import path from "path";
import dotenv from "dotenv";

export function loadEnv() {
  const projectRoot = process.cwd();
  const envLocalPath = path.join(projectRoot, ".env.local");
  const envPath = fs.existsSync(envLocalPath)
    ? envLocalPath
    : path.join(projectRoot, ".env");

  dotenv.config({ path: envPath, override: true });
}

loadEnv();
