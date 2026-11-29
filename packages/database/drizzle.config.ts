import { defineConfig } from "drizzle-kit";
import dotenv from "dotenv";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

// Find the database package directory.
const packageDirectory = dirname(fileURLToPath(import.meta.url));

// Find the Bear monorepo root.
const monorepoRoot = resolve(packageDirectory, "../..");

// Load environment variables from the root .env file.
dotenv.config({
  path: resolve(monorepoRoot, ".env"),
});

// Validate the database connection URL.
const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is missing. Check the root .env file.");
}

export default defineConfig({
  dialect: "postgresql",

  // Database schema definitions.
  schema: "./src/schema/*.ts",

  // Generated migration files.
  out: "./drizzle",

  // PostgreSQL connection.
  dbCredentials: {
    url: databaseUrl,
  },

  // Additional diagnostics.
  verbose: true,
  strict: true,
});
