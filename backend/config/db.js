const { Pool } = require("pg");

const connectionString = process.env.DATABASE_URL;
const host = process.env.DB_HOST || process.env.PGHOST;
const database = process.env.DB_NAME || process.env.PGDATABASE;
const user = process.env.DB_USER || process.env.PGUSER;
const password = process.env.DB_PASSWORD !== undefined
  ? process.env.DB_PASSWORD
  : process.env.PGPASSWORD;
const portValue = process.env.DB_PORT || process.env.PGPORT || "5432";
const port = Number(portValue);
const sslEnabled = process.env.DB_SSL === "true" || process.env.PGSSL === "true";
const ssl = sslEnabled
  ? { rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED !== "false" &&
      process.env.PGSSL_REJECT_UNAUTHORIZED !== "false" }
  : undefined;
const hasIndividualCredentials = host && database && user;

if (!connectionString && !hasIndividualCredentials) {
  throw new Error(
    "Database configuration missing. Set DATABASE_URL or DB_HOST, DB_NAME, and DB_USER."
  );
}
if (!connectionString && (!Number.isInteger(port) || port < 1 || port > 65535)) {
  throw new Error("DB_PORT must be a valid TCP port between 1 and 65535.");
}

const pool = new Pool(
  connectionString
    ? {
        connectionString,
        ssl,
      }
    : {
        host,
        port,
        user,
        password,
        database,
        ssl,
      }
);

pool.on("error", (error) => {
  console.error("Unexpected PostgreSQL pool error:", error.message);
});

module.exports = pool;