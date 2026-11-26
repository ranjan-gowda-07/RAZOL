require("dotenv").config();

const bcrypt = require("bcryptjs");
const pool = require("../config/db");
const readline = require("readline");

async function prompt(question) {
  const terminal = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => terminal.question(question, (answer) => {
    terminal.close();
    resolve(answer.trim());
  }));
}

async function main() {
  const email = (await prompt("Admin email: ")).toLowerCase();
  const displayName = await prompt("Admin display name: ");
  const password = await prompt("Admin password (minimum 8 characters): ");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Enter a valid email address.");
  if (!displayName) throw new Error("Display name is required.");
  if (password.length < 8) throw new Error("Password must be at least 8 characters long.");

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const inserted = await client.query(
      `INSERT INTO users (email, password_hash, role)
       VALUES ($1, $2, 'admin') RETURNING id`,
      [email, await bcrypt.hash(password, 12)]
    );
    await client.query(
      "INSERT INTO admin_profiles (user_id, display_name) VALUES ($1, $2)",
      [inserted.rows[0].id, displayName]
    );
    await client.query("COMMIT");
    console.log("Admin account created.");
  } catch (error) {
    await client.query("ROLLBACK");
    if (error.code === "23505") throw new Error("An account with that email already exists.");
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((error) => {
  console.error("Could not create admin:", error.message);
  process.exitCode = 1;
});
