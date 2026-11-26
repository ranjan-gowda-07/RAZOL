const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const pool = require("../config/db");

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const passwordMinimumLength = 8;

function text(value) {
  return typeof value === "string" ? value.trim() : "";
}

function publicUser(user, profile) {
  return {
    id: user.id,
    email: user.email,
    role: user.role,
    profile,
  };
}

function issueToken(user) {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("JWT_SECRET must be configured with at least 32 characters.");
  }
  return jwt.sign(
    { sub: String(user.id), role: user.role },
    secret,
    { expiresIn: process.env.JWT_EXPIRES_IN || "8h" }
  );
}

function optionalNumber(value, field, min, max) {
  if (value === undefined || value === null || value === "") return null;
  const number = Number(value);
  if (!Number.isFinite(number) || number < min || number > max) {
    const error = new Error(`${field} must be a number between ${min} and ${max}.`);
    error.status = 400;
    throw error;
  }
  return number;
}

async function loadUserProfile(user) {
  if (user.role === "student") {
    const result = await pool.query(
      `SELECT user_id AS id, first_name, last_name, phone, department, program,
              graduation_year, gpa, gpa_scale, resume_url, linkedin_url
       FROM student_profiles WHERE user_id = $1`,
      [user.id]
    );
    return publicUser(user, result.rows[0]);
  }
  if (user.role === "recruiter") {
    const result = await pool.query(
      `SELECT rp.user_id AS id, rp.job_title, rp.phone, c.id AS company_id,
              c.name AS company_name, c.website, c.industry, c.description,
              c.headquarters, c.verification_status
       FROM recruiter_profiles rp
       JOIN companies c ON c.id = rp.company_id
       WHERE rp.user_id = $1`,
      [user.id]
    );
    return publicUser(user, result.rows[0]);
  }
  const result = await pool.query(
    "SELECT user_id AS id, display_name FROM admin_profiles WHERE user_id = $1",
    [user.id]
  );
  return publicUser(user, result.rows[0]);
}

async function register(req, res, next) {
  const {
    email,
    password,
    role,
    first_name: firstName,
    last_name: lastName,
    phone,
    department,
    program,
    graduation_year: graduationYear,
    gpa,
    gpa_scale: gpaScale,
    resume_url: resumeUrl,
    linkedin_url: linkedinUrl,
    company_name: companyName,
    company_website: companyWebsite,
    industry,
    company_description: companyDescription,
    headquarters,
    job_title: jobTitle,
  } = req.body || {};

  const normalizedEmail = text(email).toLowerCase();
  if (normalizedEmail.length > 320 || !emailPattern.test(normalizedEmail)) {
    return res.status(400).json({ error: "Enter a valid email address." });
  }
  if (typeof password !== "string" || password.length < passwordMinimumLength ||
      Buffer.byteLength(password, "utf8") > 72) {
    return res.status(400).json({
      error: `Password must be at least ${passwordMinimumLength} characters and no more than 72 UTF-8 bytes.`,
    });
  }
  if (role !== "student" && role !== "recruiter") {
    return res.status(400).json({ error: "Registration is available for students and recruiters." });
  }
  if (role === "student" && (!text(firstName) || !text(lastName))) {
    return res.status(400).json({ error: "First and last name are required." });
  }
  if (role === "student" && (text(firstName).length > 100 || text(lastName).length > 100)) {
    return res.status(400).json({ error: "Names must be 100 characters or fewer." });
  }
  if (role === "recruiter" && !text(companyName)) {
    return res.status(400).json({ error: "Company name is required." });
  }
  if (role === "recruiter" && text(companyName).length > 200) {
    return res.status(400).json({ error: "Company name must be 200 characters or fewer." });
  }

  let year;
  let studentGpa;
  let scale;
  try {
    year = optionalNumber(graduationYear, "Graduation year", 1900, 2200);
    if (year !== null && !Number.isInteger(year)) {
      throw Object.assign(new Error("Graduation year must be a whole number."), { status: 400 });
    }
    studentGpa = optionalNumber(gpa, "GPA", 0, 100);
    scale = optionalNumber(gpaScale, "GPA scale", 0.01, 100);
  } catch (error) {
    return res.status(error.status || 400).json({ error: error.message });
  }
  if ((studentGpa === null) !== (scale === null) || (studentGpa !== null && studentGpa > scale)) {
    return res.status(400).json({ error: "Provide a valid GPA and GPA scale together." });
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const passwordHash = await bcrypt.hash(password, 12);
    const inserted = await client.query(
      `INSERT INTO users (email, password_hash, role)
       VALUES ($1, $2, $3) RETURNING id, email, role`,
      [normalizedEmail, passwordHash, role]
    );
    const user = inserted.rows[0];
    let profile;

    if (role === "student") {
      await client.query(
        `INSERT INTO student_profiles
          (user_id, first_name, last_name, phone, department, program,
           graduation_year, gpa, gpa_scale, resume_url, linkedin_url)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
        [
          user.id,
          text(firstName),
          text(lastName),
          text(phone) || null,
          text(department) || null,
          text(program) || null,
          year,
          studentGpa,
          scale,
          text(resumeUrl) || null,
          text(linkedinUrl) || null,
        ]
      );
      profile = {
        first_name: text(firstName),
        last_name: text(lastName),
        phone: text(phone) || null,
        department: text(department) || null,
        program: text(program) || null,
        graduation_year: year,
        gpa: studentGpa,
        gpa_scale: scale,
        resume_url: text(resumeUrl) || null,
        linkedin_url: text(linkedinUrl) || null,
      };
    } else {
      const companyResult = await client.query(
        `INSERT INTO companies
          (name, website, industry, description, headquarters, created_by_user_id)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (LOWER(name)) DO UPDATE SET name = EXCLUDED.name
         RETURNING id, name, website, industry, description, headquarters, verification_status`,
        [
          text(companyName),
          text(companyWebsite) || null,
          text(industry) || null,
          text(companyDescription) || null,
          text(headquarters) || null,
          user.id,
        ]
      );
      const company = companyResult.rows[0];
      await client.query(
        `INSERT INTO recruiter_profiles (user_id, company_id, job_title, phone)
         VALUES ($1, $2, $3, $4)`,
        [user.id, company.id, text(jobTitle) || null, text(phone) || null]
      );
      profile = {
        job_title: text(jobTitle) || null,
        phone: text(phone) || null,
        company_id: company.id,
        company_name: company.name,
        website: company.website,
        industry: company.industry,
        description: company.description,
        headquarters: company.headquarters,
        verification_status: company.verification_status,
      };
    }

    const token = issueToken(user);
    await client.query("COMMIT");
    res.status(201).json({
      token,
      user: publicUser(user, profile),
    });
  } catch (error) {
    await client.query("ROLLBACK");
    if (error.code === "23505") {
      return res.status(409).json({
        error: error.constraint === "companies_name_lower_uq"
          ? "Unable to link to that company. Contact an administrator."
          : "An account with that email already exists.",
      });
    }
    next(error);
  } finally {
    client.release();
  }
}

async function login(req, res, next) {
  try {
    const email = text(req.body?.email).toLowerCase();
    const password = req.body?.password;
    if (email.length > 320 || !emailPattern.test(email) || typeof password !== "string" || !password) {
      return res.status(400).json({ error: "Enter a valid email address and password." });
    }

    const result = await pool.query(
      `SELECT id, email, password_hash, role, is_active
       FROM users WHERE LOWER(email) = $1`,
      [email]
    );
    const user = result.rows[0];
    if (!user || !user.is_active || !(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({ error: "Email or password is incorrect." });
    }

    const sessionUser = await loadUserProfile(user);
    res.json({ token: issueToken(user), user: sessionUser });
  } catch (error) {
    next(error);
  }
}

async function me(req, res, next) {
  try {
    const result = await pool.query(
      "SELECT id, email, role FROM users WHERE id = $1 AND is_active = TRUE",
      [req.user.id]
    );
    if (!result.rows[0]) return res.status(401).json({ error: "Account is no longer active." });
    res.json({ user: await loadUserProfile(result.rows[0]) });
  } catch (error) {
    next(error);
  }
}

module.exports = { register, login, me };
