const express = require("express");
const pool = require("../config/db");
const { authenticate, requireRole } = require("../middleware/authMiddleware");
const validateId = require("../middleware/validateId");

const router = express.Router();
router.param("jobId", validateId("job id"));
const employmentTypes = ["full_time", "internship", "contract"];
const workModes = ["onsite", "hybrid", "remote"];

function text(value) {
  return typeof value === "string" ? value.trim() : "";
}

function numberOrNull(value) {
  if (value === "" || value == null) return null;
  if (typeof value !== "string" && typeof value !== "number") return NaN;
  return Number(value);
}

function validateJob(body) {
  const title = text(body.title);
  const description = text(body.description);
  const employmentType = body.employment_type || "full_time";
  const workMode = body.work_mode || "onsite";
  const salaryMin = numberOrNull(body.salary_min);
  const salaryMax = numberOrNull(body.salary_max);

  if (!title || !description) return { error: "Job title and description are required." };
  if (title.length > 240) return { error: "Job title must be 240 characters or fewer." };
  if (!employmentTypes.includes(employmentType)) return { error: "Choose a valid employment type." };
  if (!workModes.includes(workMode)) return { error: "Choose a valid work mode." };
  if ([salaryMin, salaryMax].some((value) => value !== null && (!Number.isFinite(value) || value < 0))) {
    return { error: "Salary amounts must be valid non-negative numbers." };
  }
  if (salaryMin !== null && salaryMax !== null && salaryMin > salaryMax) {
    return { error: "Minimum salary cannot exceed maximum salary." };
  }
  const hasSalary = salaryMin !== null || salaryMax !== null;
  const salaryPeriod = hasSalary ? (body.salary_period || "annual") : null;
  const salaryCurrency = hasSalary ? text(body.salary_currency || "INR").toUpperCase() : null;
  if (hasSalary && (!["annual", "monthly"].includes(salaryPeriod) ||
      typeof salaryCurrency !== "string" || !/^[A-Z]{3}$/.test(salaryCurrency))) {
    return { error: "Provide a valid salary currency and period." };
  }

  const minimumGpa = numberOrNull(body.minimum_gpa);
  const minimumGpaScale = numberOrNull(body.minimum_gpa_scale);
  if ((minimumGpa === null) !== (minimumGpaScale === null) ||
      (minimumGpa !== null &&
        (!Number.isFinite(minimumGpa) || !Number.isFinite(minimumGpaScale) ||
          minimumGpa < 0 || minimumGpaScale <= 0 || minimumGpa > minimumGpaScale))) {
    return { error: "Provide a valid minimum GPA and scale together." };
  }

  const yearMin = numberOrNull(body.graduation_year_min);
  const yearMax = numberOrNull(body.graduation_year_max);
  if ([yearMin, yearMax].some((value) => value !== null &&
      (!Number.isInteger(value) || value < 1900 || value > 2200)) ||
      (yearMin !== null && yearMax !== null && yearMin > yearMax)) {
    return { error: "Provide a valid graduation year range." };
  }
  const deadline = text(body.application_deadline) || null;
  if (deadline) {
    const parsedDeadline = new Date(`${deadline}T00:00:00Z`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(deadline) ||
        Number.isNaN(parsedDeadline.getTime()) ||
        parsedDeadline.toISOString().slice(0, 10) !== deadline) {
      return { error: "Application deadline must be a valid date." };
    }
  }

  return {
    values: [
      title, description, text(body.location) || null, employmentType, workMode,
      salaryMin, salaryMax, salaryPeriod, salaryCurrency, minimumGpa, minimumGpaScale,
      yearMin, yearMax, deadline,
    ],
  };
}

const jobSelect = `
  SELECT j.id, j.title, j.description, j.location, j.employment_type, j.work_mode,
         j.salary_min, j.salary_max, j.salary_period, j.salary_currency,
         j.minimum_gpa, j.minimum_gpa_scale, j.graduation_year_min,
         j.graduation_year_max, j.application_deadline, j.status, j.created_at,
         c.id AS company_id, c.name AS company_name, c.industry AS company_industry
  FROM job_postings j JOIN companies c ON c.id = j.company_id`;

router.get("/", async (req, res, next) => {
  try {
    const result = await pool.query(
      `${jobSelect}
       WHERE j.status = 'open'
         AND (j.application_deadline IS NULL OR j.application_deadline >= CURRENT_DATE)
       ORDER BY j.created_at DESC`
    );
    res.json({ jobs: result.rows });
  } catch (error) {
    next(error);
  }
});

router.get("/:jobId", async (req, res, next) => {
  try {
    const result = await pool.query(
      `${jobSelect} WHERE j.id = $1 AND j.status = 'open'
       AND (j.application_deadline IS NULL OR j.application_deadline >= CURRENT_DATE)`,
      [req.params.jobId]
    );
    if (!result.rows[0]) return res.status(404).json({ error: "Job was not found or is no longer open." });
    res.json({ job: result.rows[0] });
  } catch (error) {
    next(error);
  }
});

router.post("/", authenticate, requireRole("recruiter"), async (req, res, next) => {
  const validated = validateJob(req.body || {});
  if (validated.error) return res.status(400).json({ error: validated.error });
  try {
    const recruiter = await pool.query(
      "SELECT company_id FROM recruiter_profiles WHERE user_id = $1",
      [req.user.id]
    );
    if (!recruiter.rows[0]) return res.status(403).json({ error: "Recruiter profile is missing." });
    const result = await pool.query(
      `INSERT INTO job_postings
        (company_id, posted_by_user_id, title, description, location, employment_type,
         work_mode, salary_min, salary_max, salary_period, salary_currency,
         minimum_gpa, minimum_gpa_scale, graduation_year_min, graduation_year_max,
         application_deadline, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, 'open')
       RETURNING id, title, description, status, created_at`,
      [recruiter.rows[0].company_id, req.user.id, ...validated.values]
    );
    res.status(201).json({ job: result.rows[0] });
  } catch (error) {
    next(error);
  }
});

router.put("/:jobId", authenticate, requireRole("recruiter"), async (req, res, next) => {
  const validated = validateJob(req.body || {});
  if (validated.error) return res.status(400).json({ error: validated.error });
  try {
    const result = await pool.query(
      `UPDATE job_postings SET
         title = $1, description = $2, location = $3, employment_type = $4, work_mode = $5,
         salary_min = $6, salary_max = $7, salary_period = $8, salary_currency = $9,
         minimum_gpa = $10, minimum_gpa_scale = $11, graduation_year_min = $12,
         graduation_year_max = $13, application_deadline = $14, updated_at = CURRENT_TIMESTAMP
       WHERE id = $15 AND posted_by_user_id = $16 AND status <> 'cancelled'
       RETURNING id, title, description, status, updated_at`,
      [...validated.values, req.params.jobId, req.user.id]
    );
    if (!result.rows[0]) return res.status(404).json({ error: "Job was not found or cannot be edited." });
    res.json({ job: result.rows[0] });
  } catch (error) {
    next(error);
  }
});

router.delete("/:jobId", authenticate, requireRole("recruiter"), async (req, res, next) => {
  try {
    const result = await pool.query(
      `UPDATE job_postings SET status = 'cancelled', updated_at = CURRENT_TIMESTAMP
       WHERE id = $1 AND posted_by_user_id = $2 AND status <> 'cancelled'
       RETURNING id`,
      [req.params.jobId, req.user.id]
    );
    if (!result.rows[0]) return res.status(404).json({ error: "Job was not found or was already removed." });
    res.json({ message: "Job posting removed." });
  } catch (error) {
    next(error);
  }
});

router.post("/:jobId/applications", authenticate, requireRole("student"), async (req, res, next) => {
  const coverLetter = typeof req.body?.cover_letter === "string" ? req.body.cover_letter.trim() : null;
  if (coverLetter && coverLetter.length > 5000) {
    return res.status(400).json({ error: "Cover letter must be 5,000 characters or fewer." });
  }
  try {
    const result = await pool.query(
      `INSERT INTO job_applications (job_id, student_user_id, cover_letter, resume_url_snapshot)
       SELECT j.id, sp.user_id, $3, sp.resume_url
       FROM job_postings j
       JOIN student_profiles sp ON sp.user_id = $2
       WHERE j.id = $1 AND j.status = 'open'
         AND (j.application_deadline IS NULL OR j.application_deadline >= CURRENT_DATE)
       RETURNING id, job_id, status, applied_at`,
      [req.params.jobId, req.user.id, coverLetter || null]
    );
    if (!result.rows[0]) return res.status(404).json({ error: "Job is not available for applications." });
    res.status(201).json({ application: result.rows[0] });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({ error: "You have already applied for this job." });
    }
    next(error);
  }
});

module.exports = router;
