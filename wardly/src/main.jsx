import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Plus,
  Users,
  BedDouble,
  CheckCircle2,
  Search,
  CalendarDays,
  Pencil,
  Trash2,
  LogOut,
  X,
  ChevronLeft,
  ChevronRight,
  Activity,
  RotateCw,
} from "lucide-react";
import "@fontsource-variable/inter";
import "./style.css";
import options from "../options.json";

const endpoint = "/api/patients";
const labels = {
  name: "Patient name",
  age: "Age",
  gender: "Gender",
  ward: "Ward",
  department: "Department",
  doctor: "Doctor",
  admissionDate: "Admission date",
  status: "Status",
};
const today = () =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Kolkata" }).format(
    new Date(),
  );
const formatDate = (value) =>
  new Date(value + "T00:00:00").toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
const blank = () => ({
  name: "",
  age: "",
  gender: "",
  ward: "",
  department: "",
  doctor: "",
  admissionDate: today(),
  status: "Admitted",
});
const pageSize = 8;

function validate(p) {
  const errors = {};
  if (
    !/^\p{L}[\p{L}\p{M}]*( +\p{L}[\p{L}\p{M}]*)*$/u.test(p.name) ||
    [...p.name].length > 100
  )
    errors.name = "Use letters and spaces only (1–100 characters).";
  if (p.age === "" || !Number.isInteger(+p.age) || +p.age < 0 || +p.age > 120)
    errors.age = "Enter a whole number from 0 to 120.";
  for (const key in options)
    if (!options[key].includes(p[key]))
      errors[key] = "Select a valid " + key + ".";
  if (!/^\d{4}-\d\d-\d\d$/.test(p.admissionDate) || p.admissionDate > today())
    errors.admissionDate = "Select today or an earlier date.";
  return errors;
}

function PatientDialog({ action, patient, close, done }) {
  const dialog = useRef(null);
  const [form, setForm] = useState(patient || blank);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const editing = ["Add", "Edit"].includes(action);
  const deleting = action === "Delete";
  useEffect(() => {
    dialog.current.showModal();
  }, []);
  async function submit(e) {
    e.preventDefault();
    const data = { ...form, name: form.name.trim().normalize() };
    if (editing) {
      const problems = validate(data);
      setErrors(problems);
      if (Object.keys(problems).length) return;
      data.age = Number(data.age);
    }
    setBusy(true);
    try {
      const path = patient
        ? "/" + patient.id + (action === "Discharge" ? "/discharge" : "")
        : "";
      const res = await fetch(endpoint + path, {
        method: {
          Add: "POST",
          Edit: "PUT",
          Discharge: "PATCH",
          Delete: "DELETE",
        }[action],
        headers: { "Content-Type": "application/json" },
        body: editing ? JSON.stringify(data) : undefined,
      });
      if (!res.ok) {
        const problem = await res.json();
        setErrors(problem.fields || { message: problem.error });
        return;
      }
      done(
        {
          Add: "Patient added",
          Edit: "Changes saved",
          Discharge: "Patient discharged",
          Delete: "Patient deleted",
        }[action],
      );
    } catch {
      setErrors({
        message:
          "Could not confirm the change. Refresh the list before retrying.",
      });
    } finally {
      setBusy(false);
    }
  }
  return (
    <dialog
      ref={dialog}
      aria-labelledby="title"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <form onSubmit={submit} noValidate>
        <div className="line">
          <h2 id="title">
            {action} patient{editing ? "" : "?"}
          </h2>
          <button
            type="button"
            disabled={busy}
            aria-label="Close"
            onClick={close}
          >
            <X />
          </button>
        </div>
        {editing ? (
          <div className="fields">
            {Object.entries(labels).map(([key, label]) => {
              const props = {
                value: form[key],
                required: true,
                name: key,
                "aria-invalid": !!errors[key],
                onChange: (e) => {
                  setForm({ ...form, [key]: e.target.value });
                  setErrors({ ...errors, [key]: null });
                },
              };
              return (
                <label key={key}>
                  {label}
                  {options[key] ? (
                    <select {...props}>
                      <option value="">Select {label.toLowerCase()}</option>
                      {options[key].map((o) => (
                        <option key={o}>{o}</option>
                      ))}
                    </select>
                  ) : key === "age" ? (
                    <input
                      {...props}
                      type="number"
                      min="0"
                      max="120"
                      placeholder="Years"
                    />
                  ) : key === "name" ? (
                    <input {...props} placeholder="Full name" />
                  ) : (
                    <input {...props} type="date" max={today()} />
                  )}
                  {errors[key] && <small role="alert">{errors[key]}</small>}
                </label>
              );
            })}
          </div>
        ) : (
          <p>
            {deleting ? "Permanently delete the record for " : "Mark "}
            <b>{patient.name}</b>
            {deleting
              ? "? This cannot be undone."
              : " as discharged? The record will stay in the register."}
          </p>
        )}
        {errors.message && <p role="alert">{errors.message}</p>}
        <footer>
          <button type="button" disabled={busy} onClick={close}>
            Cancel
          </button>
          <button className={deleting ? "danger" : "primary"} disabled={busy}>
            {busy
              ? "Saving…"
              : action === "Edit"
                ? "Save changes"
                : action + " patient"}
          </button>
        </footer>
      </form>
    </dialog>
  );
}

function App() {
  const [rows, setRows] = useState([]);
  const [filters, setFilters] = useState({});
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState(null);
  const [state, setState] = useState("Loading patients…");
  const [toast, setToast] = useState("");
  const sequence = useRef(0);
  async function load() {
    const id = ++sequence.current;
    try {
      const response = await fetch(endpoint);
      if (!response.ok) throw Error();
      const list = await response.json();
      if (sequence.current === id) {
        setRows(list);
        setState("");
      }
    } catch {
      if (sequence.current === id)
        setState("Unable to load patients. Please refresh.");
    }
  }
  useEffect(() => {
    load();
  }, []);
  useEffect(() => {
    const timer = setTimeout(() => setToast(""), 3000);
    return () => clearTimeout(timer);
  }, [toast]);
  function filter(key, value) {
    setPage(1);
    setFilters(key ? { ...filters, [key]: value } : {});
  }
  const active = Object.values(filters).some(Boolean);
  const results = rows.filter((p) =>
    Object.entries(filters).every(
      ([key, v]) =>
        !v ||
        (key === "name"
          ? p.name.toLowerCase().includes(v.trim().toLowerCase())
          : p[key] === v),
    ),
  );
  const last = Math.max(1, Math.ceil(results.length / pageSize));
  const current = Math.min(page, last),
    start = (current - 1) * pageSize;
  return (
    <>
      <header>
        <div className="wrap line">
          <strong>
            <i>
              <Activity />
            </i>
            Wardly
          </strong>
          <span className="date">
            <CalendarDays />
            {formatDate(today())}
          </span>
          <span className="demo">Demo · Fictional data only</span>
        </div>
      </header>
      <main className="wrap">
        <div className="line heading">
          <h1>Patient admissions</h1>
          <button
            className="primary"
            onClick={() => setModal({ action: "Add" })}
          >
            <Plus />
            Add patient
          </button>
        </div>
        <section>
          {["All patients", ...options.status].map((title, i) => {
            const Icon = [Users, BedDouble, CheckCircle2][i];
            const value = i ? title : "";
            return (
              <button
                key={title}
                aria-pressed={(filters.status || "") === value}
                onClick={() => filter("status", value)}
              >
                <i>
                  <Icon />
                </i>
                <span>
                  {title}
                  <b>
                    {state
                      ? "–"
                      : i
                        ? rows.filter((p) => p.status === title).length
                        : rows.length}
                  </b>
                </span>
              </button>
            );
          })}
        </section>
        <article>
          <div className="tools">
            <div className="search">
              <Search />
              <input
                type="search"
                aria-label="Search patients"
                placeholder="Search by patient name"
                value={filters.name || ""}
                onChange={(e) => filter("name", e.target.value)}
              />
            </div>
            {["ward", "department", "doctor"].map((key) => (
              <select
                key={key}
                aria-label={labels[key]}
                value={filters[key] || ""}
                onChange={(e) => filter(key, e.target.value)}
              >
                <option value="">All {key}s</option>
                {options[key].map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            ))}
            <button
              title="Refresh patients"
              aria-label="Refresh patients"
              onClick={load}
            >
              <RotateCw />
            </button>
          </div>
          {active && (
            <div className="line reset">
              {results.length} matching records{" "}
              <button onClick={() => filter()}>Clear filters</button>
            </div>
          )}
          <table>
            <thead>
              <tr>
                {[
                  "Patient",
                  "Ward",
                  "Department",
                  "Doctor",
                  "Admitted on",
                  "Status",
                  "Actions",
                ].map((s) => (
                  <th key={s}>{s}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {!state &&
                results.slice(start, start + pageSize).map((p) => (
                  <tr key={p.id}>
                    <td>
                      <div className="patient">
                        <i className={"tone" + (p.id % 5)}>
                          {p.name
                            .split(/ +/)
                            .slice(0, 2)
                            .map((n) => Array.from(n)[0])
                            .join("")
                            .toUpperCase()}
                        </i>
                        <div>
                          <b>{p.name}</b>
                          <small>
                            {p.age} yrs · {p.gender}
                          </small>
                        </div>
                      </div>
                    </td>
                    <td data-label="Ward">{p.ward}</td>
                    <td data-label="Department">{p.department}</td>
                    <td data-label="Doctor">{p.doctor}</td>
                    <td data-label="Admitted on">
                      {formatDate(p.admissionDate)}
                    </td>
                    <td>
                      <span className={p.status}>{p.status}</span>
                    </td>
                    <td>
                      <div className="actions">
                        {[
                          ["Edit", Pencil],
                          ["Discharge", LogOut],
                          ["Delete", Trash2],
                        ].map(([action, Icon]) => (
                          <button
                            key={action}
                            disabled={
                              action === "Discharge" &&
                              p.status === "Discharged"
                            }
                            title={action}
                            aria-label={action + " " + p.name}
                            onClick={() => setModal({ action, patient: p })}
                          >
                            <Icon />
                            <span>{action}</span>
                          </button>
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
          {(state || !results.length) && (
            <p className="empty" role="status">
              {state ||
                (active
                  ? "No matches. Try clearing the filters."
                  : "No patients yet. Add a patient to begin.")}
            </p>
          )}
          <footer>
            {state
              ? ""
              : results.length
                ? start +
                  1 +
                  "–" +
                  Math.min(start + pageSize, results.length) +
                  " of " +
                  results.length +
                  " patients"
                : "0 patients"}
            <button
              aria-label="Previous page"
              disabled={current === 1}
              onClick={() => setPage(current - 1)}
            >
              <ChevronLeft />
            </button>
            {current} / {last}
            <button
              aria-label="Next page"
              disabled={current === last}
              onClick={() => setPage(current + 1)}
            >
              <ChevronRight />
            </button>
          </footer>
        </article>
      </main>
      {modal && (
        <PatientDialog
          {...modal}
          close={() => setModal(null)}
          done={(msg) => {
            setModal(null);
            setToast(msg);
            if (["Add", "Edit"].includes(modal.action)) filter();
            load();
          }}
        />
      )}
      {toast && <aside role="status">{toast}</aside>}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
