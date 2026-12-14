import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { generateNextStudentId, mapStudentRow } from './db.js';
import {
  ALLOWED_GENDERS,
  ALLOWED_STATUSES,
  ALLOWED_YEARS,
  DEPARTMENTS,
  validateStudentPayload,
} from './validation.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const CLIENT_DIST_DIR = path.resolve(__dirname, '../../client/dist');

const SORT_COLUMNS = {
  newest: 'id',
  name: 'full_name',
  gpa: 'gpa',
  studentId: 'student_id',
  enrollmentDate: 'enrollment_date',
};

function computeStats(db) {
  const summary = db
    .prepare(
      `
      SELECT
        COUNT(*) AS total,
        SUM(CASE WHEN status = 'Active' THEN 1 ELSE 0 END) AS active,
        SUM(CASE WHEN status = 'Graduated' THEN 1 ELSE 0 END) AS graduated,
        SUM(CASE WHEN status = 'On Leave' THEN 1 ELSE 0 END) AS onLeave,
        SUM(CASE WHEN status = 'Probation' THEN 1 ELSE 0 END) AS probation,
        ROUND(AVG(gpa), 2) AS averageGpa,
        COUNT(DISTINCT department) AS departmentCount
      FROM students
    `
    )
    .get();

  return {
    total: Number(summary.total || 0),
    active: Number(summary.active || 0),
    graduated: Number(summary.graduated || 0),
    onLeave: Number(summary.onLeave || 0),
    probation: Number(summary.probation || 0),
    averageGpa: summary.averageGpa !== null ? Number(summary.averageGpa) : 0,
    departmentCount: Number(summary.departmentCount || 0),
  };
}

function escapeCsvCell(value) {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Builds the Express application backed by the provided SQLite DatabaseSync instance.
 */
export function createApp(db) {
  const app = express();

  app.use(cors());
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    try {
      const row = db.prepare('SELECT COUNT(*) AS count FROM students').get();
      res.json({
        status: 'ok',
        database: 'sqlite',
        totalStudents: Number(row.count),
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      res.status(500).json({ status: 'error', message: error.message });
    }
  });

  app.get('/api/meta', (_req, res) => {
    const dbDepts = db
      .prepare('SELECT DISTINCT department FROM students ORDER BY department ASC')
      .all()
      .map((r) => r.department);
    const mergedDepartments = Array.from(new Set([...DEPARTMENTS, ...dbDepts])).sort();

    res.json({
      departments: mergedDepartments,
      years: ALLOWED_YEARS,
      statuses: ALLOWED_STATUSES,
      genders: ALLOWED_GENDERS,
    });
  });

  app.get('/api/students', (req, res) => {
    const {
      search = '',
      department = '',
      status = '',
      year = '',
      sortBy = 'newest',
      sortOrder = 'desc',
    } = req.query;

    const conditions = [];
    const params = [];

    if (typeof search === 'string' && search.trim()) {
      const term = `%${search.trim().toLowerCase()}%`;
      conditions.push(
        `(LOWER(full_name) LIKE ? OR LOWER(student_id) LIKE ? OR LOWER(email) LIKE ? OR LOWER(department) LIKE ? OR LOWER(city) LIKE ? OR LOWER(phone) LIKE ?)`
      );
      params.push(term, term, term, term, term, term);
    }

    if (typeof department === 'string' && department.trim() && department !== 'All') {
      conditions.push('department = ?');
      params.push(department.trim());
    }

    if (typeof status === 'string' && status.trim() && status !== 'All') {
      conditions.push('status = ?');
      params.push(status.trim());
    }

    if (typeof year === 'string' && year.trim() && year !== 'All') {
      conditions.push('year = ?');
      params.push(year.trim());
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const sortColumn = SORT_COLUMNS[sortBy] || 'id';
    const orderDir = String(sortOrder).toLowerCase() === 'asc' ? 'ASC' : 'DESC';

    const query = `SELECT * FROM students ${whereClause} ORDER BY ${sortColumn} ${orderDir}, id DESC`;
    const rows = db.prepare(query).all(...params);

    res.json({
      students: rows.map(mapStudentRow),
      stats: computeStats(db),
      totalFiltered: rows.length,
    });
  });

  app.get('/api/students/export/csv', (_req, res) => {
    const rows = db.prepare('SELECT * FROM students ORDER BY id ASC').all().map(mapStudentRow);
    const headers = [
      'Student ID',
      'Full Name',
      'Email',
      'Phone',
      'Date of Birth',
      'Gender',
      'Department',
      'Academic Year',
      'Status',
      'GPA',
      'City',
      'Address',
      'Guardian Name',
      'Guardian Phone',
      'Enrollment Date',
      'Notes',
    ];

    const lines = [
      headers.join(','),
      ...rows.map((s) =>
        [
          s.studentId,
          s.fullName,
          s.email,
          s.phone,
          s.dateOfBirth,
          s.gender,
          s.department,
          s.year,
          s.status,
          s.gpa.toFixed(2),
          s.city,
          s.address,
          s.guardianName,
          s.guardianPhone,
          s.enrollmentDate,
          s.notes,
        ]
          .map(escapeCsvCell)
          .join(',')
      ),
    ];

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="students-registry.csv"');
    res.send(lines.join('\n'));
  });

  app.get('/api/students/:id', (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid student record ID.' });
    }

    const row = db.prepare('SELECT * FROM students WHERE id = ?').get(id);
    if (!row) {
      return res.status(404).json({ error: 'Student not found.' });
    }

    return res.json({ student: mapStudentRow(row) });
  });

  app.post('/api/students', (req, res) => {
    const { isValid, errors, sanitized } = validateStudentPayload(req.body);
    if (!isValid) {
      return res.status(400).json({
        error: 'Validation failed. Please review the highlighted fields.',
        fieldErrors: errors,
      });
    }

    const existingEmail = db
      .prepare('SELECT id FROM students WHERE LOWER(email) = ?')
      .get(sanitized.email);
    if (existingEmail) {
      return res.status(409).json({
        error: 'A student with this email address is already registered.',
        fieldErrors: { email: 'This email address is already registered.' },
      });
    }

    const studentId = sanitized.studentId || generateNextStudentId(db);
    const existingStudentId = db
      .prepare('SELECT id FROM students WHERE UPPER(student_id) = ?')
      .get(studentId.toUpperCase());
    if (existingStudentId) {
      return res.status(409).json({
        error: 'This Student ID is already assigned.',
        fieldErrors: { studentId: 'This Student ID is already in use.' },
      });
    }

    const now = new Date().toISOString();
    const result = db
      .prepare(
        `
        INSERT INTO students (
          student_id, full_name, email, phone, date_of_birth, gender,
          department, year, status, gpa, city, address,
          guardian_name, guardian_phone, enrollment_date, notes,
          created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `
      )
      .run(
        studentId,
        sanitized.fullName,
        sanitized.email,
        sanitized.phone,
        sanitized.dateOfBirth,
        sanitized.gender,
        sanitized.department,
        sanitized.year,
        sanitized.status,
        sanitized.gpa,
        sanitized.city,
        sanitized.address,
        sanitized.guardianName,
        sanitized.guardianPhone,
        sanitized.enrollmentDate,
        sanitized.notes,
        now,
        now
      );

    const created = db.prepare('SELECT * FROM students WHERE id = ?').get(result.lastInsertRowid);
    return res.status(201).json({
      message: 'Student registered successfully.',
      student: mapStudentRow(created),
      stats: computeStats(db),
    });
  });

  app.put('/api/students/:id', (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid student record ID.' });
    }

    const existing = db.prepare('SELECT * FROM students WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ error: 'Student not found.' });
    }

    const { isValid, errors, sanitized } = validateStudentPayload(req.body);
    if (!isValid) {
      return res.status(400).json({
        error: 'Validation failed. Please review the highlighted fields.',
        fieldErrors: errors,
      });
    }

    const duplicateEmail = db
      .prepare('SELECT id FROM students WHERE LOWER(email) = ? AND id != ?')
      .get(sanitized.email, id);
    if (duplicateEmail) {
      return res.status(409).json({
        error: 'Another student is already using this email address.',
        fieldErrors: { email: 'This email address is already registered to another student.' },
      });
    }

    const studentId = sanitized.studentId || existing.student_id;
    const duplicateStudentId = db
      .prepare('SELECT id FROM students WHERE UPPER(student_id) = ? AND id != ?')
      .get(studentId.toUpperCase(), id);
    if (duplicateStudentId) {
      return res.status(409).json({
        error: 'Another student is already using this Student ID.',
        fieldErrors: { studentId: 'This Student ID is already assigned to another student.' },
      });
    }

    const now = new Date().toISOString();
    db.prepare(
      `
      UPDATE students SET
        student_id = ?,
        full_name = ?,
        email = ?,
        phone = ?,
        date_of_birth = ?,
        gender = ?,
        department = ?,
        year = ?,
        status = ?,
        gpa = ?,
        city = ?,
        address = ?,
        guardian_name = ?,
        guardian_phone = ?,
        enrollment_date = ?,
        notes = ?,
        updated_at = ?
      WHERE id = ?
    `
    ).run(
      studentId,
      sanitized.fullName,
      sanitized.email,
      sanitized.phone,
      sanitized.dateOfBirth,
      sanitized.gender,
      sanitized.department,
      sanitized.year,
      sanitized.status,
      sanitized.gpa,
      sanitized.city,
      sanitized.address,
      sanitized.guardianName,
      sanitized.guardianPhone,
      sanitized.enrollmentDate,
      sanitized.notes,
      now,
      id
    );

    const updated = db.prepare('SELECT * FROM students WHERE id = ?').get(id);
    return res.json({
      message: 'Student details updated successfully.',
      student: mapStudentRow(updated),
      stats: computeStats(db),
    });
  });

  app.delete('/api/students/:id', (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid student record ID.' });
    }

    const existing = db.prepare('SELECT * FROM students WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ error: 'Student not found.' });
    }

    db.prepare('DELETE FROM students WHERE id = ?').run(id);
    return res.json({
      message: 'Student record deleted successfully.',
      deletedId: id,
      stats: computeStats(db),
    });
  });

  if (fs.existsSync(CLIENT_DIST_DIR)) {
    app.use(express.static(CLIENT_DIST_DIR));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api')) {
        return next();
      }
      return res.sendFile(path.join(CLIENT_DIST_DIR, 'index.html'));
    });
  }

  return app;
}
