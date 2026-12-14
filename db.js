import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_DB_PATH = path.resolve(__dirname, '../data/students.db');

const INITIAL_STUDENTS = [
  {
    studentId: 'STU-2026-0001',
    fullName: 'Aarav Sharma',
    email: 'aarav.sharma@scholaris.edu',
    phone: '+1 (415) 890-2341',
    dateOfBirth: '2004-03-14',
    gender: 'Male',
    department: 'Computer Science',
    year: '3rd Year',
    status: 'Active',
    gpa: 3.86,
    city: 'San Francisco',
    address: '420 Market St, Apt 6B',
    guardianName: 'Rajesh Sharma',
    guardianPhone: '+1 (415) 890-9910',
    enrollmentDate: '2024-08-20',
    notes: 'President of the ACM Student Chapter; specializing in distributed systems.',
  },
  {
    studentId: 'STU-2026-0002',
    fullName: 'Maya Lin',
    email: 'maya.lin@scholaris.edu',
    phone: '+1 (206) 541-7782',
    dateOfBirth: '2005-07-22',
    gender: 'Female',
    department: 'Data Science',
    year: '2nd Year',
    status: 'Active',
    gpa: 3.94,
    city: 'Seattle',
    address: '118 Pinewood Ave',
    guardianName: 'Wei Lin',
    guardianPhone: '+1 (206) 541-1020',
    enrollmentDate: '2025-08-18',
    notes: 'Undergraduate research assistant in Applied Machine Learning Lab.',
  },
  {
    studentId: 'STU-2026-0003',
    fullName: 'Liam OConnor',
    email: 'liam.oconnor@scholaris.edu',
    phone: '+1 (617) 334-9012',
    dateOfBirth: '2003-11-05',
    gender: 'Male',
    department: 'Electrical Engineering',
    year: '4th Year',
    status: 'Active',
    gpa: 3.62,
    city: 'Boston',
    address: '89 Commonwealth Ave',
    guardianName: 'Claire OConnor',
    guardianPhone: '+1 (617) 334-0044',
    enrollmentDate: '2023-08-22',
    notes: 'Capstone project focused on low-power RISC-V embedded controllers.',
  },
  {
    studentId: 'STU-2026-0004',
    fullName: 'Sofia Rodriguez',
    email: 'sofia.rodriguez@scholaris.edu',
    phone: '+1 (512) 774-6509',
    dateOfBirth: '2002-01-29',
    gender: 'Female',
    department: 'Design & HCI',
    year: 'Graduate',
    status: 'Graduated',
    gpa: 3.91,
    city: 'Austin',
    address: '204 Congress Ave',
    guardianName: 'Elena Rodriguez',
    guardianPhone: '+1 (512) 774-3301',
    enrollmentDate: '2022-08-19',
    notes: 'Graduated with Distinction; thesis on accessible multi-modal interfaces.',
  },
  {
    studentId: 'STU-2026-0005',
    fullName: 'Noah Patel',
    email: 'noah.patel@scholaris.edu',
    phone: '+1 (312) 608-4123',
    dateOfBirth: '2006-05-11',
    gender: 'Male',
    department: 'Computer Science',
    year: '1st Year',
    status: 'Active',
    gpa: 3.48,
    city: 'Chicago',
    address: '710 Lake Shore Dr',
    guardianName: 'Priya Patel',
    guardianPhone: '+1 (312) 608-8821',
    enrollmentDate: '2026-08-17',
    notes: 'Merit entrance scholarship recipient.',
  },
  {
    studentId: 'STU-2026-0006',
    fullName: 'Zoe Takahashi',
    email: 'zoe.takahashi@scholaris.edu',
    phone: '+1 (310) 922-1845',
    dateOfBirth: '2004-09-18',
    gender: 'Female',
    department: 'Biotechnology',
    year: '3rd Year',
    status: 'On Leave',
    gpa: 3.74,
    city: 'Los Angeles',
    address: '530 Westwood Blvd',
    guardianName: 'Kenji Takahashi',
    guardianPhone: '+1 (310) 922-4490',
    enrollmentDate: '2024-08-20',
    notes: 'Approved industry co-op semester at Genentech.',
  },
  {
    studentId: 'STU-2026-0007',
    fullName: 'Ethan Brooks',
    email: 'ethan.brooks@scholaris.edu',
    phone: '+1 (303) 419-5502',
    dateOfBirth: '2005-02-07',
    gender: 'Male',
    department: 'Mechanical Engineering',
    year: '2nd Year',
    status: 'Probation',
    gpa: 2.18,
    city: 'Denver',
    address: '1420 Blake St',
    guardianName: 'Marcus Brooks',
    guardianPhone: '+1 (303) 419-5500',
    enrollmentDate: '2025-08-18',
    notes: 'Scheduled for bi-weekly academic advising check-ins.',
  },
  {
    studentId: 'STU-2026-0008',
    fullName: 'Amara Okafor',
    email: 'amara.okafor@scholaris.edu',
    phone: '+1 (404) 812-3097',
    dateOfBirth: '2003-06-25',
    gender: 'Female',
    department: 'Business Administration',
    year: '4th Year',
    status: 'Active',
    gpa: 3.79,
    city: 'Atlanta',
    address: '305 Peachtree St NE',
    guardianName: 'Chidi Okafor',
    guardianPhone: '+1 (404) 812-7741',
    enrollmentDate: '2023-08-22',
    notes: 'Lead analyst for the Student Venture Fund.',
  },
];

/**
 * Opens or initializes the SQLite database and ensures schema + optional seed data exist.
 */
export function initializeDatabase(dbPath = DEFAULT_DB_PATH, { seed = true } = {}) {
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }

  const db = new DatabaseSync(dbPath);

  db.exec(`
    CREATE TABLE IF NOT EXISTS students (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id TEXT NOT NULL UNIQUE,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      phone TEXT NOT NULL,
      date_of_birth TEXT NOT NULL,
      gender TEXT NOT NULL,
      department TEXT NOT NULL,
      year TEXT NOT NULL,
      status TEXT NOT NULL,
      gpa REAL NOT NULL DEFAULT 0.0,
      city TEXT NOT NULL,
      address TEXT NOT NULL DEFAULT '',
      guardian_name TEXT NOT NULL DEFAULT '',
      guardian_phone TEXT NOT NULL DEFAULT '',
      enrollment_date TEXT NOT NULL,
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);

  if (seed) {
    const countRow = db.prepare('SELECT COUNT(*) AS count FROM students').get();
    if (countRow.count === 0) {
      const insertStmt = db.prepare(`
        INSERT INTO students (
          student_id, full_name, email, phone, date_of_birth, gender,
          department, year, status, gpa, city, address,
          guardian_name, guardian_phone, enrollment_date, notes,
          created_at, updated_at
        ) VALUES (
          ?, ?, ?, ?, ?, ?,
          ?, ?, ?, ?, ?, ?,
          ?, ?, ?, ?,
          ?, ?
        )
      `);

      const now = new Date().toISOString();
      for (const s of INITIAL_STUDENTS) {
        insertStmt.run(
          s.studentId,
          s.fullName,
          s.email,
          s.phone,
          s.dateOfBirth,
          s.gender,
          s.department,
          s.year,
          s.status,
          s.gpa,
          s.city,
          s.address,
          s.guardianName,
          s.guardianPhone,
          s.enrollmentDate,
          s.notes,
          now,
          now
        );
      }
    }
  }

  return db;
}

/**
 * Converts a SQLite snake_case student row into a camelCase API object.
 */
export function mapStudentRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    studentId: row.student_id,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone,
    dateOfBirth: row.date_of_birth,
    gender: row.gender,
    department: row.department,
    year: row.year,
    status: row.status,
    gpa: Number(row.gpa),
    city: row.city,
    address: row.address,
    guardianName: row.guardian_name,
    guardianPhone: row.guardian_phone,
    enrollmentDate: row.enrollment_date,
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Generates the next sequential student ID like STU-2026-0009.
 */
export function generateNextStudentId(db) {
  const year = new Date().getFullYear();
  const row = db.prepare('SELECT COALESCE(MAX(id), 0) + 1 AS nextSeq FROM students').get();
  let seq = Number(row.nextSeq);
  let candidate = `STU-${year}-${String(seq).padStart(4, '0')}`;

  while (db.prepare('SELECT 1 FROM students WHERE student_id = ?').get(candidate)) {
    seq += 1;
    candidate = `STU-${year}-${String(seq).padStart(4, '0')}`;
  }
  return candidate;
}
