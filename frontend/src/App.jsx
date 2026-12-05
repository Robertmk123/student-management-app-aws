import { useEffect, useMemo, useState } from "react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5001/api";
const emptyForm = {
  firstName: "",
  lastName: "",
  email: "",
  course: "",
  enrollmentDate: new Date().toISOString().slice(0, 10)
};

export default function App() {
  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadStudents = async (term = search) => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`${API_URL}/students?search=${encodeURIComponent(term)}`);
      if (!response.ok) throw new Error("Could not load students. Is the backend running?");
      setStudents(await response.json());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadStudents(""); }, []);

  useEffect(() => {
    const timer = setTimeout(() => loadStudents(search), 250);
    return () => clearTimeout(timer);
  }, [search]);

  const stats = useMemo(() => ({
    total: students.length,
    courses: new Set(students.map((student) => student.course)).size
  }), [students]);

  const updateField = (event) => {
    setForm({ ...form, [event.target.name]: event.target.value });
  };

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
  };

  const submitForm = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch(
        editingId ? `${API_URL}/students/${editingId}` : `${API_URL}/students`,
        {
          method: editingId ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form)
        }
      );
      const result = response.status === 204 ? null : await response.json();
      if (!response.ok) {
        throw new Error(result?.errors?.join(" ") || result?.error || "Could not save student.");
      }
      setNotice(editingId ? "Student updated successfully." : "Student added successfully.");
      resetForm();
      await loadStudents(search);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (student) => {
    setEditingId(student.id);
    setForm({
      firstName: student.firstName,
      lastName: student.lastName,
      email: student.email,
      course: student.course,
      enrollmentDate: student.enrollmentDate
    });
    setNotice("");
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const deleteStudent = async (student) => {
    if (!window.confirm(`Delete ${student.firstName} ${student.lastName}?`)) return;
    setError("");
    setNotice("");
    try {
      const response = await fetch(`${API_URL}/students/${student.id}`, { method: "DELETE" });
      if (!response.ok) {
        const result = await response.json();
        throw new Error(result.error || "Could not delete student.");
      }
      setNotice("Student deleted.");
      await loadStudents(search);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <main className="page">
      <header className="topbar">
        <a className="brand" href="/">
          <span className="brand-mark">S</span>
          <span>Student<span className="brand-light">Desk</span></span>
        </a>
        <span className="topbar-label">STUDENT ADMINISTRATION</span>
      </header>

      <section className="hero">
        <div>
          <p className="eyebrow">OVERVIEW</p>
          <h1>Student management</h1>
          <p className="subtitle">Keep student records organized in one place.</p>
        </div>
        <div className="hero-chip"><span className="live-dot" /> Application dashboard</div>
      </section>

      {error && <div className="alert error" role="alert">{error}</div>}
      {notice && <div className="alert success" role="status">{notice}</div>}

      <section className="stats">
        <article className="stat-card">
          <span className="stat-icon purple">♙</span>
          <div><p>Total students</p><strong>{stats.total}</strong></div>
        </article>
        <article className="stat-card">
          <span className="stat-icon blue">▤</span>
          <div><p>Courses represented</p><strong>{stats.courses}</strong></div>
        </article>
        <article className="stat-card">
          <span className="stat-icon green">✓</span>
          <div><p>System status</p><strong className="status-text">Ready</strong></div>
        </article>
      </section>

      <section className="content-grid">
        <section className="panel form-panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">{editingId ? "EDIT RECORD" : "NEW RECORD"}</p>
              <h2>{editingId ? "Update student" : "Add a student"}</h2>
            </div>
            <span className="heading-icon">＋</span>
          </div>

          <form onSubmit={submitForm}>
            <div className="field-row">
              <label>First name<input name="firstName" value={form.firstName} onChange={updateField} placeholder="e.g. Ava" required maxLength="80" /></label>
              <label>Last name<input name="lastName" value={form.lastName} onChange={updateField} placeholder="e.g. Patel" required maxLength="80" /></label>
            </div>
            <label>Email address<input type="email" name="email" value={form.email} onChange={updateField} placeholder="student@example.com" required maxLength="255" /></label>
            <label>Course<input name="course" value={form.course} onChange={updateField} placeholder="e.g. Cloud Computing" required maxLength="120" /></label>
            <label>Enrollment date<input type="date" name="enrollmentDate" value={form.enrollmentDate} onChange={updateField} required /></label>
            <div className="form-actions">
              <button className="primary-button" type="submit" disabled={saving}>{saving ? "Saving..." : editingId ? "Save changes" : "Add student"}</button>
              {editingId && <button className="secondary-button" type="button" onClick={resetForm}>Cancel</button>}
            </div>
          </form>
        </section>

        <section className="panel list-panel">
          <div className="list-heading">
            <div><p className="eyebrow">DIRECTORY</p><h2>Student records</h2></div>
            <span className="count-pill">{students.length} records</span>
          </div>
          <div className="search-box">
            <span>⌕</span>
            <input aria-label="Search students" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search by name, email or course..." />
          </div>
          {loading ? <div className="empty-state">Loading student records...</div> :
            students.length === 0 ? <div className="empty-state">No students found. Add your first student using the form.</div> :
            <div className="table-wrap">
              <table>
                <thead><tr><th>STUDENT</th><th>COURSE</th><th>ENROLLED</th><th>ACTIONS</th></tr></thead>
                <tbody>
                  {students.map((student) => (
                    <tr key={student.id}>
                      <td>
                        <div className="student-cell">
                          <span className="avatar">{student.firstName[0]}{student.lastName[0]}</span>
                          <span><strong>{student.firstName} {student.lastName}</strong><small>{student.email}</small></span>
                        </div>
                      </td>
                      <td><span className="course-pill">{student.course}</span></td>
                      <td className="date-cell">{student.enrollmentDate}</td>
                      <td><div className="row-actions">
                        <button className="text-button" onClick={() => startEdit(student)} aria-label={`Edit ${student.firstName}`}>Edit</button>
                        <button className="text-button danger-text" onClick={() => deleteStudent(student)} aria-label={`Delete ${student.firstName}`}>Delete</button>
                      </div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          }
        </section>
      </section>
      <footer>StudentDesk · Learning project built with React, Express and MySQL</footer>
    </main>
  );
}
