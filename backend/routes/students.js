const express = require("express");
const pool = require("../config/db");
const { authenticate, requireRole } = require("../middleware/authMiddleware");

const router = express.Router();
router.use(authenticate, requireRole("student"));

function text(value) {
  return typeof value === "string" ? value.trim() : "";
}

function numberOrNull(value) {
  if (value === "" || value == null) return null;
  if (typeof value !== "string" && typeof value !== "number") return NaN;
  return Number(value);
}

router.get("/profile", async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT u.email, sp.first_name, sp.last_name, sp.phone, sp.department, sp.program,
              sp.graduation_year, sp.gpa, sp.gpa_scale, sp.resume_url, sp.linkedin_url
       FROM users u JOIN student_profiles sp ON sp.user_id = u.id
       WHERE u.id = $1`,
      [req.user.id]
    );
    if (!result.rows[0]) return res.status(404).json({ error: "Student profile was not found." });
    res.json({ profile: result.rows[0] });
  } catch (error) {
    next(error);
  }
});

router.put("/profile", async (req, res, next) => {
  const body = req.body || {};
  const firstName = text(body.first_name);
  const lastName = text(body.last_name);
  if (!firstName || !lastName) {
    return res.status(400).json({ error: "First and last name are required." });
  }
  if (firstName.length > 100 || lastName.length > 100) {
    return res.status(400).json({ error: "Names must be 100 characters or fewer." });
  }

  const year = numberOrNull(body.graduation_year);
  const gpa = numberOrNull(body.gpa);
  const scale = numberOrNull(body.gpa_scale);
  if ((year !== null && (!Number.isInteger(year) || year < 1900 || year > 2200)) ||
      (gpa !== null && (!Number.isFinite(gpa) || gpa < 0)) ||
      (scale !== null && (!Number.isFinite(scale) || scale <= 0)) ||
      ((gpa === null) !== (scale === null)) || (gpa !== null && gpa > scale)) {
    return res.status(400).json({ error: "Check graduation year, GPA, and GPA scale." });
  }
  try {
    const result = await pool.query(
      `UPDATE student_profiles SET first_name = $1, last_name = $2, phone = $3,
         department = $4, program = $5, graduation_year = $6, gpa = $7,
         gpa_scale = $8, resume_url = $9, linkedin_url = $10,
         updated_at = CURRENT_TIMESTAMP
       WHERE user_id = $11
       RETURNING first_name, last_name, phone, department, program, graduation_year,
                 gpa, gpa_scale, resume_url, linkedin_url`,
      [
        firstName,
        lastName,
        text(body.phone) || null,
        text(body.department) || null,
        text(body.program) || null,
        year,
        gpa,
        scale,
        text(body.resume_url) || null,
        text(body.linkedin_url) || null,
        req.user.id,
      ]
    );
    if (!result.rows[0]) return res.status(404).json({ error: "Student profile was not found." });
    res.json({ profile: result.rows[0] });
  } catch (error) {
    next(error);
  }
});

router.get("/applications", async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT a.id, a.status, a.cover_letter, a.applied_at, a.updated_at,
              j.id AS job_id, j.title, j.location, j.employment_type,
              c.name AS company_name
       FROM job_applications a
       JOIN job_postings j ON j.id = a.job_id
       JOIN companies c ON c.id = j.company_id
       WHERE a.student_user_id = $1
       ORDER BY a.applied_at DESC`,
      [req.user.id]
    );
    res.json({ applications: result.rows });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
