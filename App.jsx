import { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import {
  checkHealth,
  createStudent,
  deleteStudent,
  fetchMeta,
  fetchStudents,
  updateStudent,
} from './api/studentsApi';
import DeleteConfirmModal from './components/DeleteConfirmModal';
import Header from './components/Header';
import SearchFilterBar from './components/SearchFilterBar';
import StatsOverview from './components/StatsOverview';
import StudentDetailModal from './components/StudentDetailModal';
import StudentFormModal from './components/StudentFormModal';
import StudentTable from './components/StudentTable';
import ToastContainer from './components/ToastContainer';
import { DEFAULT_META } from './utils/validation';

const INITIAL_FILTERS = {
  search: '',
  department: 'All',
  status: 'All',
  year: 'All',
  sortBy: 'newest',
  sortOrder: 'desc',
};

const EMPTY_STATS = {
  total: 0,
  active: 0,
  graduated: 0,
  onLeave: 0,
  probation: 0,
  averageGpa: 0,
  departmentCount: 0,
};

export default function App() {
  const [theme, setTheme] = useState(() => localStorage.getItem('scholaris-theme') || 'light');
  const [apiOnline, setApiOnline] = useState(true);
  const [meta, setMeta] = useState(DEFAULT_META);
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const [students, setStudents] = useState([]);
  const [stats, setStats] = useState(EMPTY_STATS);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  // Modal states
  const [formState, setFormState] = useState({ open: false, mode: 'create', student: null });
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((type, title, message = '') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, type, title, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('scholaris-theme', theme);
  }, [theme]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(filters.search);
    }, 220);
    return () => clearTimeout(timer);
  }, [filters.search]);

  useEffect(() => {
    let active = true;
    async function initMetaAndHealth() {
      try {
        await checkHealth();
        if (active) setApiOnline(true);
        const metaData = await fetchMeta();
        if (active && metaData) setMeta(metaData);
      } catch {
        if (active) setApiOnline(false);
      }
    }
    initMetaAndHealth();
    return () => {
      active = false;
    };
  }, []);

  const loadStudents = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const data = await fetchStudents({
        ...filters,
        search: debouncedSearch,
      });
      setStudents(data.students || []);
      setStats(data.stats || EMPTY_STATS);
      setApiOnline(true);
    } catch (error) {
      setApiOnline(false);
      setLoadError(
        error.message || 'Unable to connect to the Scholaris backend API. Please verify the server is running.'
      );
    } finally {
      setLoading(false);
    }
  }, [filters, debouncedSearch]);

  useEffect(() => {
    loadStudents();
  }, [loadStudents]);

  const handleFilterChange = (field, value) => {
    setFilters((prev) => ({ ...prev, [field]: value }));
  };

  const handleResetFilters = () => {
    setFilters(INITIAL_FILTERS);
  };

  const handleFormSubmit = async (payload) => {
    if (formState.mode === 'edit' && formState.student) {
      const res = await updateStudent(formState.student.id, payload);
      addToast('success', 'Student Updated', `${res.student.fullName}'s profile has been saved.`);
    } else {
      const res = await createStudent(payload);
      addToast(
        'success',
        'Student Registered',
        `${res.student.fullName} (${res.student.studentId}) was added.`
      );
    }
    setFormState({ open: false, mode: 'create', student: null });
    await loadStudents();
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteStudent(deleteTarget.id);
      addToast(
        'success',
        'Student Deleted',
        `${deleteTarget.fullName} (${deleteTarget.studentId}) was removed.`
      );
      setDeleteTarget(null);
      await loadStudents();
    } catch (error) {
      addToast('error', 'Deletion Failed', error.message || 'Could not delete student.');
    } finally {
      setDeleting(false);
    }
  };

  const hasActiveFilters =
    filters.search.trim() !== '' ||
    filters.department !== 'All' ||
    filters.status !== 'All' ||
    filters.year !== 'All';

  return (
    <div className="app-shell">
      <Header
        apiOnline={apiOnline}
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
        onOpenCreate={() => setFormState({ open: true, mode: 'create', student: null })}
        totalStudents={stats.total}
      />

      <main className="main-content">
        <div className="container">
          <div className="page-intro">
            <div>
              <h2 className="page-title">Student Directory &amp; Enrollment</h2>
              <p className="page-desc">
                Register students, validate academic records, search across cohorts, and manage
                enrollments in real time.
              </p>
            </div>
            <button type="button" className="btn btn-secondary" onClick={loadStudents}>
              <RefreshCw size={15} className={loading ? 'spin' : ''} />
              <span>Refresh</span>
            </button>
          </div>

          <StatsOverview stats={stats} />

          <SearchFilterBar
            filters={filters}
            meta={meta}
            totalFiltered={students.length}
            totalOverall={stats.total}
            onFilterChange={handleFilterChange}
            onResetFilters={handleResetFilters}
          />

          {loadError ? (
            <div className="table-card">
              <div className="state-panel">
                <h3 className="state-title">Backend Connection Error</h3>
                <p className="state-desc">{loadError}</p>
                <button type="button" className="btn btn-primary" onClick={loadStudents}>
                  <RefreshCw size={15} />
                  <span>Retry Connection</span>
                </button>
              </div>
            </div>
          ) : (
            <StudentTable
              students={students}
              loading={loading}
              onView={(student) => setSelectedStudent(student)}
              onEdit={(student) => setFormState({ open: true, mode: 'edit', student })}
              onDelete={(student) => setDeleteTarget(student)}
              onOpenCreate={() => setFormState({ open: true, mode: 'create', student: null })}
              hasFilters={hasActiveFilters}
              onResetFilters={handleResetFilters}
            />
          )}
        </div>
      </main>

      <footer className="app-footer">
        <div className="container footer-inner">
          <span>Scholaris Student Registration &amp; Management System · React + Express + SQLite</span>
          <span>Full-Stack REST Registry</span>
        </div>
      </footer>

      <StudentFormModal
        isOpen={formState.open}
        mode={formState.mode}
        initialStudent={formState.student}
        meta={meta}
        onClose={() => setFormState({ open: false, mode: 'create', student: null })}
        onSubmit={handleFormSubmit}
      />

      <StudentDetailModal
        student={selectedStudent}
        onClose={() => setSelectedStudent(null)}
        onEdit={(student) => setFormState({ open: true, mode: 'edit', student })}
        onDelete={(student) => setDeleteTarget(student)}
      />

      <DeleteConfirmModal
        student={deleteTarget}
        deleting={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
