# Scholaris — Student Registration & Management System (Full-Stack)

A modern, responsive full-stack Student Registration & Management Application built with **React.js (Vite)**, **Express.js**, and **SQLite (`node:sqlite`)**.

## Key Features

- **Full-Stack Persistence**: Express REST API backed by a relational SQLite database (`server/data/students.db`), automatically seeded with initial sample student records on first launch.
- **Student Registration & Editing**: Multi-section modal form covering Personal Information, Academic Placement, and Contact & Emergency Details with both **client-side** and **server-side** validation (plus duplicate email & Student ID checks).
- **Display Student Details**: Interactive table on desktop/tablet, responsive card layout on mobile, and a detailed Academic Profile modal with calculated age, GPA progress bar, and clickable contact links.
- **Search, Filter & Sort**: Instant debounced search across Name, Student ID, Email, Department, Phone, and City, paired with Department, Academic Year, Status pills, and Sorting controls.
- **Delete with Safety Confirmation**: Dedicated confirmation modal before permanently removing a student record.
- **CSV Export & Light/Dark Theme**: One-click CSV export from the backend (`GET /api/students/export/csv`) and persistent Light/Dark mode toggle.

## Project Structure

```text
├── package.json                 # Root scripts (install:all, dev, build, start, test)
├── server/
│   ├── package.json
│   ├── src/
│   │   ├── index.js             # Express server entry point (port 5050)
│   │   ├── app.js               # REST API routes, stats aggregation, CSV export
│   │   ├── db.js                # SQLite schema initialization, seeding & ID generator
│   │   └── validation.js        # Server-side payload validation & domain constants
│   └── tests/
│       └── api.test.js          # Automated integration tests (node:test)
└── client/
    ├── package.json
    ├── vite.config.js           # Vite dev server + /api proxy to Express
    ├── index.html
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── api/studentsApi.js
        ├── utils/validation.js
        ├── styles/index.css
        └── components/
            ├── Header.jsx
            ├── StatsOverview.jsx
            ├── SearchFilterBar.jsx
            ├── StudentTable.jsx
            ├── StudentFormModal.jsx
            ├── StudentDetailModal.jsx
            ├── DeleteConfirmModal.jsx
            └── ToastContainer.jsx
```

## Getting Started

> **Prerequisite**: Node.js `v22.14+` (uses built-in `node:sqlite`).

1. **Install all dependencies** (root, server, and client):
   ```bash
   npm run install:all
   ```

2. **Run in development mode** (starts Express API on `http://localhost:5050` and React Vite app on `http://localhost:5173`):
   ```bash
   npm run dev
   ```

3. **Run backend API tests**:
   ```bash
   npm test
   ```

4. **Production build & single-server start**:
   ```bash
   npm run build
   npm start
   ```
   When built, Express automatically serves `client/dist` at `http://localhost:5050`.

## API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Check API & SQLite connection status |
| `GET` | `/api/meta` | Retrieve departments, years, statuses, and gender options |
| `GET` | `/api/students` | List students with `search`, `department`, `status`, `year`, `sortBy`, `sortOrder` + live stats |
| `GET` | `/api/students/:id` | Fetch single student profile |
| `POST` | `/api/students` | Validate and register a new student |
| `PUT` | `/api/students/:id` | Validate and update an existing student |
| `DELETE` | `/api/students/:id` | Permanently delete a student record |
| `GET` | `/api/students/export/csv` | Download all students as a CSV file |
