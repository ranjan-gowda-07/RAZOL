require("dotenv").config();

const requiredTables = [
  "users",
  "student_profiles",
  "companies",
  "recruiter_profiles",
  "admin_profiles",
  "job_postings",
  "job_applications",
  "application_status_history",
];
const requiredViews = ["placement_statistics"];

async function main() {
  let pool;
  try {
    pool = require("../config/db");
    const client = await pool.connect();
    try {
      const databaseResult = await client.query("SELECT current_database() AS database_name");
      const relationResult = await client.query(
        `SELECT table_name, table_type
         FROM information_schema.tables
         WHERE table_schema = 'public' AND table_name = ANY($1::text[])`,
        [[...requiredTables, ...requiredViews]]
      );
      const presentTables = new Set(
        relationResult.rows
          .filter((relation) => relation.table_type === "BASE TABLE")
          .map((relation) => relation.table_name)
      );
      const presentViews = new Set(
        relationResult.rows
          .filter((relation) => relation.table_type === "VIEW")
          .map((relation) => relation.table_name)
      );
      const missingTables = requiredTables.filter((table) => !presentTables.has(table));
      const missingViews = requiredViews.filter((view) => !presentViews.has(view));
      if (missingTables.length || missingViews.length) {
        const missingObjects = [
          ...missingTables.map((table) => `table ${table}`),
          ...missingViews.map((view) => `view ${view}`),
        ];
        throw new Error(
          `Connected to ${databaseResult.rows[0].database_name}, but the schema is missing: ${missingObjects.join(", ")}.`
        );
      }
      console.log(
        `PostgreSQL connection verified (${databaseResult.rows[0].database_name}); all required placement tables and views exist.`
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
