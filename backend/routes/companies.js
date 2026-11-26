const express = require("express");
const pool = require("../config/db");

const router = express.Router();

router.get("/", async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT c.id, c.name, c.industry, c.website
       FROM companies c
       WHERE c.verification_status = 'verified'
         AND EXISTS (SELECT 1 FROM job_postings j WHERE j.company_id = c.id AND j.status = 'open')
       ORDER BY c.name`
    );
    res.json({ companies: result.rows });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
