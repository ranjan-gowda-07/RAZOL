const express = require("express");
const pool = require("../config/db");
const { authenticate, requireRole } = require("../middleware/authMiddleware");
const validateId = require("../middleware/validateId");

const router = express.Router();
router.param("applicationId", validateId("application id"));
router.use(authenticate, requireRole("recruiter"));

function text(value) {
  return typeof value === "string" ? value.trim() : "";
}

router.get("/profile", async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT rp.job_title, rp.phone, c.id AS company_id, c.name AS company_name,
              c.website, c.industry, c.description, c.headquarters, c.verification_status
       FROM recruiter_profiles rp JOIN companies c ON c.id = rp.company_id
       WHERE rp.user_id = $1`,
      [req.user.id]
    );
    if (!result.rows[0]) return res.status(404).json({ error: "Recruiter profile was not found." });
    res.json({ profile: result.rows[0] });
  } catch (error) {
    next(error);
  }
});

router.put("/profile", async (req, res, next) => {
  const body = req.body || {};
  const companyName = text(body.company_name);
  if (!companyName || companyName.length > 200) {
    return res.status(400).json({ error: "Company name is required and must be 200 characters or fewer." });
  }
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const current = await client.query(
      "SELECT company_id FROM recruiter_profiles WHERE user_id = $1",
      [req.user.id]
    );
    if (!current.rows[0]) {
      await client.query("ROLLBACK");
      return res.status(404).json({ error: "Recruiter profile was not found." });
    }
    await client.query(
      `UPDATE companies SET name = $1, website = $2, industry = $3, description = $4,
         headquarters = $5, updated_at = CURRENT_TIMESTAMP
       WHERE id = $6`,
      [
        companyName,
        text(body.website) || null,
        text(body.industry) || null,
        text(body.description) || null,
        text(body.headquarters) || null,
        current.rows[0].company_id,
      ]
    );
    await client.query(
      `UPDATE recruiter_profiles SET job_title = $1, phone = $2, updated_at = CURRENT_TIMESTAMP
       WHERE user_id = $3`,
      [text(body.job_title) || null, text(body.phone) || null, req.user.id]
    );
    await client.query("COMMIT");
    const result = await pool.query(
      `SELECT rp.job_title, rp.phone, c.id AS company_id, c.name AS company_name,
              c.website, c.industry, c.description, c.headquarters, c.verification_status
       FROM recruiter_profiles rp JOIN companies c ON c.id = rp.company_id
       WHERE rp.user_id = $1`,
      [req.user.id]
    );
    res.json({ profile: result.rows[0] });
  } catch (error) {
    await client.query("ROLLBACK");
    if (error.code === "23505") {
      return res.status(409).json({ error: "A company with that name already exists." });
    }
    next(error);
  } finally {
    client.release();
  }
});

router.get("/jobs", async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT j.id, j.title, j.description, j.location, j.employment_type, j.work_mode,
              j.salary_min, j.salary_max, j.salary_period, j.salary_currency,
              j.minimum_gpa, j.minimum_gpa_scale, j.graduation_year_min,
              j.graduation_year_max, j.application_deadline, j.status, j.created_at,
              COUNT(a.id)::INTEGER AS application_count
       FROM job_postings j
       JOIN recruiter_profiles rp ON rp.user_id = j.posted_by_user_id
       LEFT JOIN job_applications a ON a.job_id = j.id
       WHERE rp.user_id = $1
       GROUP BY j.id
       ORDER BY j.created_at DESC`,
      [req.user.id]
    );
    res.json({ jobs: result.rows });
  } catch (error) {
    next(error);
  }
});

router.get("/applications", async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT a.id, a.status, a.cover_letter, a.resume_url_snapshot, a.applied_at,
              j.id AS job_id, j.title, s.user_id AS student_id, u.email AS student_email,
              s.first_name, s.last_name, s.department, s.program, s.graduation_year,
              s.gpa, s.gpa_scale
       FROM job_applications a
       JOIN job_postings j ON j.id = a.job_id
       JOIN recruiter_profiles rp ON rp.user_id = j.posted_by_user_id
       JOIN student_profiles s ON s.user_id = a.student_user_id
       JOIN users u ON u.id = s.user_id
       WHERE rp.user_id = $1
       ORDER BY a.applied_at DESC`,
      [req.user.id]
    );
    res.json({ applications: result.rows });
  } catch (error) {
    next(error);
  }
});

router.patch("/applications/:applicationId/status", async (req, res, next) => {
  const allowedStatuses = [
    "screening",
    "shortlisted",
    "interview_scheduled",
    "offered",
    "accepted",
    "rejected",
    "withdrawn",
  ];
  const body = req.body || {};
  const { status } = body;
  if (!allowedStatuses.includes(status)) {
    return res.status(400).json({ error: "Choose a valid application status." });
  }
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
    const application = await client.query(
      `SELECT a.id, a.status, a.offered_salary
       FROM job_applications a
       JOIN job_postings j ON j.id = a.job_id
       JOIN recruiter_profiles rp ON rp.user_id = j.posted_by_user_id
       WHERE a.id = $1 AND rp.user_id = $2
       FOR UPDATE OF a`,
      [req.params.applicationId, req.user.id]
    );
    if (!application.rows[0]) {
      await client.query("ROLLBACK");
      return res.status(404).json({ error: "Application was not found for your company." });
    }
    const previousStatus = application.rows[0].status;
    if ((status === "accepted" || status === "offered") &&
        status === "accepted" && application.rows[0].offered_salary == null) {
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
      [req.params.applicationId, req.user.id, previousStatus, status]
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
