export const ALLOWED_GENDERS = ['Male', 'Female', 'Non-binary', 'Prefer not to say'];

export const ALLOWED_YEARS = ['1st Year', '2nd Year', '3rd Year', '4th Year', 'Graduate'];

export const ALLOWED_STATUSES = ['Active', 'On Leave', 'Probation', 'Graduated'];

export const DEPARTMENTS = [
  'Computer Science',
  'Data Science',
  'Electrical Engineering',
  'Mechanical Engineering',
  'Business Administration',
  'Biotechnology',
  'Design & HCI',
];

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const NAME_REGEX = /^[a-zA-Z\s.'-]+$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const STUDENT_ID_REGEX = /^[A-Za-z0-9-]{4,24}$/;

/**
 * Normalizes and validates a student registration or update payload.
 * Returns sanitized fields alongside per-field validation errors.
 */
export function validateStudentPayload(payload = {}) {
  const errors = {};

  const fullName = typeof payload.fullName === 'string' ? payload.fullName.trim() : '';
  const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';
  const phone = typeof payload.phone === 'string' ? payload.phone.trim() : '';
  const dateOfBirth = typeof payload.dateOfBirth === 'string' ? payload.dateOfBirth.trim() : '';
  const gender = typeof payload.gender === 'string' ? payload.gender.trim() : '';
  const department = typeof payload.department === 'string' ? payload.department.trim() : '';
  const year = typeof payload.year === 'string' ? payload.year.trim() : '';
  const status = typeof payload.status === 'string' ? payload.status.trim() : 'Active';
  const city = typeof payload.city === 'string' ? payload.city.trim() : '';
  const address = typeof payload.address === 'string' ? payload.address.trim() : '';
  const guardianName = typeof payload.guardianName === 'string' ? payload.guardianName.trim() : '';
  const guardianPhone = typeof payload.guardianPhone === 'string' ? payload.guardianPhone.trim() : '';
  const notes = typeof payload.notes === 'string' ? payload.notes.trim() : '';
  const studentId = typeof payload.studentId === 'string' ? payload.studentId.trim().toUpperCase() : '';
  const enrollmentDate =
    typeof payload.enrollmentDate === 'string' && payload.enrollmentDate.trim()
      ? payload.enrollmentDate.trim()
      : new Date().toISOString().slice(0, 10);

  if (!fullName) {
    errors.fullName = 'Full name is required.';
  } else if (fullName.length < 2 || fullName.length > 80) {
    errors.fullName = 'Full name must be between 2 and 80 characters.';
  } else if (!NAME_REGEX.test(fullName)) {
    errors.fullName = 'Full name can only contain letters, spaces, periods, hyphens, and apostrophes.';
  }

  if (!email) {
    errors.email = 'Email address is required.';
  } else if (!EMAIL_REGEX.test(email) || email.length > 120) {
    errors.email = 'Please enter a valid email address.';
  }

  const phoneDigits = phone.replace(/\D/g, '');
  if (!phone) {
    errors.phone = 'Phone number is required.';
  } else if (phoneDigits.length < 10 || phoneDigits.length > 15) {
    errors.phone = 'Phone number must contain between 10 and 15 digits.';
  }

  if (!dateOfBirth) {
    errors.dateOfBirth = 'Date of birth is required.';
  } else if (!DATE_REGEX.test(dateOfBirth) || Number.isNaN(Date.parse(dateOfBirth))) {
    errors.dateOfBirth = 'Date of birth must be a valid date (YYYY-MM-DD).';
  } else {
    const dob = new Date(dateOfBirth);
    const today = new Date();
    let age = today.getFullYear() - dob.getFullYear();
    const monthDiff = today.getMonth() - dob.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
      age -= 1;
    }
    if (age < 15 || age > 80) {
      errors.dateOfBirth = 'Student age must be between 15 and 80 years.';
    }
  }

  if (!gender || !ALLOWED_GENDERS.includes(gender)) {
    errors.gender = `Gender must be one of: ${ALLOWED_GENDERS.join(', ')}.`;
  }

  if (!department) {
    errors.department = 'Department / program is required.';
  } else if (department.length < 2 || department.length > 60) {
    errors.department = 'Department must be between 2 and 60 characters.';
  }

  if (!year || !ALLOWED_YEARS.includes(year)) {
    errors.year = `Academic year must be one of: ${ALLOWED_YEARS.join(', ')}.`;
  }

  if (!status || !ALLOWED_STATUSES.includes(status)) {
    errors.status = `Status must be one of: ${ALLOWED_STATUSES.join(', ')}.`;
  }

  let parsedGpa = 0.0;
  if (payload.gpa !== undefined && payload.gpa !== null && payload.gpa !== '') {
    parsedGpa = Number(payload.gpa);
    if (Number.isNaN(parsedGpa) || parsedGpa < 0 || parsedGpa > 4) {
      errors.gpa = 'GPA must be a number between 0.00 and 4.00.';
    } else {
      parsedGpa = Math.round(parsedGpa * 100) / 100;
    }
  }

  if (!city) {
    errors.city = 'City is required.';
  } else if (city.length < 2 || city.length > 60) {
    errors.city = 'City must be between 2 and 60 characters.';
  }

  if (studentId && !STUDENT_ID_REGEX.test(studentId)) {
    errors.studentId = 'Student ID must be 4–24 characters using letters, numbers, or hyphens.';
  }

  if (!DATE_REGEX.test(enrollmentDate) || Number.isNaN(Date.parse(enrollmentDate))) {
    errors.enrollmentDate = 'Enrollment date must be a valid date (YYYY-MM-DD).';
  }

  if (guardianPhone) {
    const guardianDigits = guardianPhone.replace(/\D/g, '');
    if (guardianDigits.length < 10 || guardianDigits.length > 15) {
      errors.guardianPhone = 'Emergency contact phone must contain between 10 and 15 digits.';
    }
  }

  if (address.length > 200) {
    errors.address = 'Address cannot exceed 200 characters.';
  }

  if (notes.length > 500) {
    errors.notes = 'Notes cannot exceed 500 characters.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    sanitized: {
      studentId,
      fullName,
      email,
      phone,
      dateOfBirth,
      gender,
      department,
      year,
      status,
      gpa: parsedGpa,
      city,
      address,
      guardianName,
      guardianPhone,
      enrollmentDate,
      notes,
    },
  };
}
