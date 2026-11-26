require("dotenv").config();

const requiredTables = [
  "users",
  "student_profiles",
  "companies",
  "recruiter_profiles",
  "admin_profiles",
  "job_postings",
  "job_applications",
];

async function main() {
  let pool;
  try {
    pool = require("../config/db");
    const client = await pool.connect();
    try {
      const databaseResult = await client.query("SELECT current_database() AS database_name");
      const tableResult = await client.query(
        `SELECT table_name
         FROM information_schema.tables
         WHERE table_schema = 'public' AND table_name = ANY($1::text[])`,
        [requiredTables]
      );
      const presentTables = new Set(tableResult.rows.map((row) => row.table_name));
      const missingTables = requiredTables.filter((table) => !presentTables.has(table));
      if (missingTables.length) {
        throw new Error(
          `Connected to ${databaseResult.rows[0].database_name}, but the schema is missing: ${missingTables.join(", ")}.`
        );
      }
      console.log(
        `PostgreSQL connection verified (${databaseResult.rows[0].database_name}); all required placement tables exist.`
      );
    } finally {
      client.release();
    }
  } finally {
    if (pool) await pool.end();
  }
}

main().catch((error) => {
  console.error("Database check failed:", error.message);
  process.exitCode = 1;
});
