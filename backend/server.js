import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import pool from "./db.js";

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 5000);

app.use(cors({
  origin: process.env.FRONTEND_ORIGIN || "http://localhost:5173"
}));
app.use(express.json());

const asyncHandler = (handler) => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next);

const cleanStudent = (body) => ({
  firstName: String(body.firstName ?? "").trim(),
  lastName: String(body.lastName ?? "").trim(),
  email: String(body.email ?? "").trim().toLowerCase(),
  course: String(body.course ?? "").trim(),
  enrollmentDate: String(body.enrollmentDate ?? "").trim()
});

const validateStudent = (student) => {
  const errors = [];
  if (!student.firstName) errors.push("First name is required.");
  if (!student.lastName) errors.push("Last name is required.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(student.email)) {
    errors.push("A valid email address is required.");
  }
  if (!student.course) errors.push("Course is required.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(student.enrollmentDate)) {
    errors.push("Enrollment date must use YYYY-MM-DD.");
  }
  return errors;
};

const toApiStudent = (row) => ({
  id: row.id,
  firstName: row.first_name,
  lastName: row.last_name,
  email: row.email,
  course: row.course,
  enrollmentDate: row.enrollment_date instanceof Date
    ? row.enrollment_date.toISOString().slice(0, 10)
    : String(row.enrollment_date).slice(0, 10)
});

app.get("/api/health", asyncHandler(async (_req, res) => {
  await pool.query("SELECT 1");
  res.json({ status: "ok", database: "connected" });
}));

app.get("/api/students", asyncHandler(async (req, res) => {
  const search = String(req.query.search ?? "").trim();
  const like = `%${search}%`;
  const [rows] = await pool.execute(
    `SELECT id, first_name, last_name, email, course, enrollment_date
     FROM students
     WHERE first_name LIKE ? OR last_name LIKE ? OR email LIKE ? OR course LIKE ?
     ORDER BY id DESC`,
    [like, like, like, like]
  );
  res.json(rows.map(toApiStudent));
}));

app.get("/api/students/:id", asyncHandler(async (req, res) => {
  const [rows] = await pool.execute(
    `SELECT id, first_name, last_name, email, course, enrollment_date
     FROM students WHERE id = ?`,
    [req.params.id]
  );
  if (!rows.length) return res.status(404).json({ error: "Student not found." });
  res.json(toApiStudent(rows[0]));
}));

app.post("/api/students", asyncHandler(async (req, res) => {
  const student = cleanStudent(req.body);
  const errors = validateStudent(student);
  if (errors.length) return res.status(400).json({ errors });

  const [result] = await pool.execute(
    `INSERT INTO students
      (first_name, last_name, email, course, enrollment_date)
     VALUES (?, ?, ?, ?, ?)`,
    [student.firstName, student.lastName, student.email, student.course, student.enrollmentDate]
  );

  const [rows] = await pool.execute(
    `SELECT id, first_name, last_name, email, course, enrollment_date
     FROM students WHERE id = ?`,
    [result.insertId]
  );
  res.status(201).json(toApiStudent(rows[0]));
}));

app.put("/api/students/:id", asyncHandler(async (req, res) => {
  const student = cleanStudent(req.body);
  const errors = validateStudent(student);
  if (errors.length) return res.status(400).json({ errors });

  const [result] = await pool.execute(
    `UPDATE students
     SET first_name = ?, last_name = ?, email = ?, course = ?, enrollment_date = ?
     WHERE id = ?`,
    [student.firstName, student.lastName, student.email, student.course, student.enrollmentDate, req.params.id]
  );
  if (!result.affectedRows) return res.status(404).json({ error: "Student not found." });

  const [rows] = await pool.execute(
    `SELECT id, first_name, last_name, email, course, enrollment_date
     FROM students WHERE id = ?`,
    [req.params.id]
  );
  res.json(toApiStudent(rows[0]));
}));

app.delete("/api/students/:id", asyncHandler(async (req, res) => {
  const [result] = await pool.execute("DELETE FROM students WHERE id = ?", [req.params.id]);
  if (!result.affectedRows) return res.status(404).json({ error: "Student not found." });
  res.status(204).send();
}));

app.use((err, _req, res, _next) => {
  console.error(err);
  if (err.code === "ER_DUP_ENTRY") {
    return res.status(409).json({ error: "That email address is already registered." });
  }
  res.status(500).json({ error: "Something went wrong on the server." });
});

app.listen(PORT, () => {
  console.log(`Student API listening on http://localhost:${PORT}`);
});
