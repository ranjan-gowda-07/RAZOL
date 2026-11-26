const express = require("express");
const pool = require("../config/db");
const { authenticate, requireRole } = require("../middleware/authMiddleware");
const validateId = require("../middleware/validateId");

const router = express.Router();
const text = (value) => typeof value === "string" ? value.trim() : "";
for (const paramName of ["userId", "companyId", "jobId", "applicationId"]) {
  router.param(paramName, validateId(paramName));
}
router.use(authenticate, requireRole("admin"));

router.get("/dashboard", async (req, res, next) => {
  try {
    const result = await pool.query("SELECT * FROM placement_statistics");
    res.json({ statistics: result.rows[0] });
  } catch (error) {
    next(error);
  }
});

router.get("/students", async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT u.id, u.email, u.is_active, u.created_at, s.first_name, s.last_name,
              s.phone, s.department, s.program, s.graduation_year, s.gpa, s.gpa_scale
       FROM users u JOIN student_profiles s ON s.user_id = u.id
       ORDER BY u.created_at DESC`
    );
    res.json({ students: result.rows });
  } catch (error) {
    next(error);
  }
});

router.get("/recruiters", async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT u.id, u.email, u.is_active, u.created_at, rp.job_title, rp.phone,
              c.id AS company_id, c.name AS company_name, c.verification_status
       FROM users u
       JOIN recruiter_profiles rp ON rp.user_id = u.id
       JOIN companies c ON c.id = rp.company_id
       ORDER BY u.created_at DESC`
    );
    res.json({ recruiters: result.rows });
  } catch (error) {
    next(error);
  }
});

router.get("/companies", async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT c.id, c.name, c.website, c.industry, c.description, c.headquarters,
              c.verification_status, c.created_at, COUNT(DISTINCT rp.user_id)::INTEGER AS recruiter_count,
              COUNT(DISTINCT j.id)::INTEGER AS job_count
       FROM companies c
       LEFT JOIN recruiter_profiles rp ON rp.company_id = c.id
       LEFT JOIN job_postings j ON j.company_id = c.id
       GROUP BY c.id ORDER BY c.created_at DESC`
    );
    res.json({ companies: result.rows });
  } catch (error) {
    next(error);
  }
});

router.get("/jobs", async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT j.id, j.title, j.status, j.employment_type, j.location, j.created_at,
              c.name AS company_name, u.email AS recruiter_email,
              COUNT(a.id)::INTEGER AS application_count
       FROM job_postings j
       JOIN companies c ON c.id = j.company_id
       JOIN users u ON u.id = j.posted_by_user_id
       LEFT JOIN job_applications a ON a.job_id = j.id
       GROUP BY j.id, c.name, u.email ORDER BY j.created_at DESC`
    );
    res.json({ jobs: result.rows });
  } catch (error) {
    next(error);
  }
});

router.get("/applications", async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT a.id, a.status, a.applied_at, j.title, c.name AS company_name,
              u.email AS student_email, s.first_name, s.last_name
       FROM job_applications a
       JOIN job_postings j ON j.id = a.job_id
       JOIN companies c ON c.id = j.company_id
       JOIN student_profiles s ON s.user_id = a.student_user_id
       JOIN users u ON u.id = s.user_id
       ORDER BY a.applied_at DESC`
    );
    res.json({ applications: result.rows });
  } catch (error) {
    next(error);
  }
});

router.patch("/users/:userId/status", async (req, res, next) => {
  if (typeof req.body?.is_active !== "boolean") {
    return res.status(400).json({ error: "is_active must be true or false." });
  }
  if (String(req.user.id) === String(req.params.userId) && !req.body.is_active) {
    return res.status(400).json({ error: "You cannot deactivate your own account." });
  }
  try {
    const result = await pool.query(
      `UPDATE users SET is_active = $1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2 AND role IN ('student', 'recruiter')
       RETURNING id, email, role, is_active`,
      [req.body.is_active, req.params.userId]
    );
    if (!result.rows[0]) return res.status(404).json({ error: "Student or recruiter account not found." });
    res.json({ user: result.rows[0] });
  } catch (error) {
    next(error);
  }
});

router.patch("/companies/:companyId/verification", async (req, res, next) => {
  const allowed = ["pending", "verified", "rejected"];
  if (!allowed.includes(req.body?.verification_status)) {
    return res.status(400).json({ error: "Choose pending, verified, or rejected." });
  }
  try {
    const result = await pool.query(
      `UPDATE companies SET verification_status = $1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2 RETURNING id, name, verification_status`,
      [req.body.verification_status, req.params.companyId]
    );
    if (!result.rows[0]) return res.status(404).json({ error: "Company was not found." });
    res.json({ company: result.rows[0] });
  } catch (error) {
    next(error);
  }
});

router.patch("/jobs/:jobId/status", async (req, res, next) => {
  const allowed = ["draft", "open", "closed", "cancelled"];
  if (!allowed.includes(req.body?.status)) {
    return res.status(400).json({ error: "Choose a valid job status." });
  }
  try {
    const result = await pool.query(
      `UPDATE job_postings SET status = $1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2 RETURNING id, title, status`,
      [req.body.status, req.params.jobId]
    );
    if (!result.rows[0]) return res.status(404).json({ error: "Job was not found." });
    res.json({ job: result.rows[0] });
  } catch (error) {
    next(error);
  }
});

router.patch("/applications/:applicationId/status", async (req, res, next) => {
  const allowed = [
    "screening", "shortlisted", "interview_scheduled", "offered",
    "accepted", "rejected", "withdrawn",
  ];
  const body = req.body || {};
  const { status } = body;
  if (!allowed.includes(status)) return res.status(400).json({ error: "Choose a valid application status." });
  const salaryValue = body.offered_salary;
  const salary = salaryValue === "" || salaryValue == null
    ? null
    : typeof salaryValue === "string" || typeof salaryValue === "number"
      ? Number(salaryValue)
      : NaN;
  const currency = text(body.offer_currency || "INR").toUpperCase();
  const salaryPeriod = body.offer_salary_period || "annual";
  if (status === "offered" &&
      (!Number.isFinite(salary) || salary <= 0 || salary > 999999999999.99 ||
        !/^[A-Z]{3}$/.test(currency) ||
        !["annual", "monthly"].includes(salaryPeriod))) {
    return res.status(400).json({ error: "An offer requires a positive salary, currency, and period." });
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const current = await client.query(
      "SELECT id, status, offered_salary FROM job_applications WHERE id = $1 FOR UPDATE",
      [req.params.applicationId]
    );
    if (!current.rows[0]) {
      await client.query("ROLLBACK");
      return res.status(404).json({ error: "Application was not found." });
    }
    if (status === "accepted" && current.rows[0].offered_salary == null) {
      await client.query("ROLLBACK");
      return res.status(400).json({ error: "An offer must be made before it can be accepted." });
    }
    const updated = await client.query(
      `UPDATE job_applications SET status = $1,
         offered_salary = CASE WHEN $1 = 'offered' THEN $2 ELSE offered_salary END,
         offer_currency = CASE WHEN $1 = 'offered' THEN $3 ELSE offer_currency END,
         offer_salary_period = CASE WHEN $1 = 'offered' THEN $4 ELSE offer_salary_period END,
         offer_extended_at = CASE WHEN $1 = 'offered' THEN CURRENT_TIMESTAMP ELSE offer_extended_at END,
         updated_at = CURRENT_TIMESTAMP
       WHERE id = $5 RETURNING id, status, updated_at`,
      [status, salary, currency, salaryPeriod, req.params.applicationId]
    );
    await client.query(
      `INSERT INTO application_status_history
        (application_id, changed_by_user_id, previous_status, new_status)
       VALUES ($1, $2, $3, $4)`,
      [req.params.applicationId, req.user.id, current.rows[0].status, status]
    );
    await client.query("COMMIT");
    res.json({ application: updated.rows[0] });
  } catch (error) {
    await client.query("ROLLBACK");
    next(error);
  } finally {
    client.release();
  }
});

module.exports = router;
