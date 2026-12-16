"""Wardly admission register. All dates follow the hospital's clock (IST)."""
import json
import os
import sqlite3
import unicodedata
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

from flask import Flask, g, request

ROOT = Path(__file__).resolve().parent
OPTIONS = json.loads((ROOT / "options.json").read_text())
FIELDS = ["name", "age", "gender", "ward", "department", "doctor", "admissionDate", "status"]
app = Flask(__name__, static_folder="dist", static_url_path="")
app.config["DATABASE"] = os.getenv("WARDLY_DB", str(ROOT / "patients.sqlite3"))
app.config["MAX_CONTENT_LENGTH"] = 16384


def today():
    return datetime.now(timezone(timedelta(hours=5, minutes=30))).date()


def db():
    if "conn" not in g:
        g.conn = sqlite3.connect(app.config["DATABASE"])
        g.conn.row_factory = sqlite3.Row
    return g.conn


@app.teardown_appcontext
def close(error):
    if "conn" in g:
        g.conn.close()


def init():
    with app.app_context(), db() as conn:
        conn.execute("""CREATE TABLE IF NOT EXISTS patients (
            id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL,
            age INTEGER NOT NULL CHECK(age BETWEEN 0 AND 120),
            gender TEXT NOT NULL, ward TEXT NOT NULL, department TEXT NOT NULL,
            doctor TEXT NOT NULL, admissionDate TEXT NOT NULL,
            status TEXT NOT NULL CHECK(status IN ('Admitted','Discharged')))""")


init()


def validate(data):
    errors = {}
    name = data.get("name")
    if isinstance(name, str):
        name = unicodedata.normalize("NFC", name.strip())
        data["name"] = name
    if (not isinstance(name, str) or not name or len(name) > 100
            or any(not word[0].isalpha() or any(
                unicodedata.category(c)[0] not in "LM" for c in word)
                for word in name.split(" ") if word)):
        errors["name"] = "Enter a name using letters and spaces only (1–100 characters)."
    if type(data.get("age")) is not int or not 0 <= data["age"] <= 120:
        errors["age"] = "Enter a whole number from 0 to 120."
    for key, choices in OPTIONS.items():
        if data.get(key) not in choices:
            errors[key] = f"Select a valid {key}."
    try:
        value = data.get("admissionDate")
        day = date.fromisoformat(value)
        if value != day.isoformat() or day > today():
            raise ValueError
    except (TypeError, ValueError):
        errors["admissionDate"] = "Enter a valid date on or before today (YYYY-MM-DD)."
    return errors


@app.get("/")
def index():
    return app.send_static_file("index.html")


@app.get("/api/patients")
def patients():
    rows = db().execute("SELECT * FROM patients ORDER BY id DESC")
    return [dict(row) for row in rows], 200, {"Cache-Control": "no-store"}


@app.post("/api/patients")
@app.put("/api/patients/<int:pid>")
def save(pid=None):
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return {"error": "Send a JSON object."}, 400
    if errors := validate(data):
        return {"error": "Check the highlighted fields.", "fields": errors}, 400
    values = [data[k] for k in FIELDS]
    with db() as conn:
        if pid is None:
            columns = ",".join(FIELDS)
            marks = ",".join("?" for _ in FIELDS)
            pid = conn.execute(f"INSERT INTO patients ({columns}) VALUES ({marks})", values).lastrowid
        else:
            changes = ",".join(k + "=?" for k in FIELDS)
            if not conn.execute(f"UPDATE patients SET {changes} WHERE id=?", [*values, pid]).rowcount:
                return {"error": "Patient no longer exists. Refresh the list."}, 404
        row = conn.execute("SELECT * FROM patients WHERE id=?", (pid,)).fetchone()
        return dict(row), 201 if request.method == "POST" else 200


@app.patch("/api/patients/<int:pid>/discharge")
@app.delete("/api/patients/<int:pid>")
def change_status_or_delete(pid):
    sql = ("DELETE FROM patients WHERE id=?" if request.method == "DELETE"
           else "UPDATE patients SET status='Discharged' WHERE id=?")
    with db() as conn:
        if not conn.execute(sql, (pid,)).rowcount:
            return {"error": "Patient no longer exists. Refresh the list."}, 404
    return "", 204


@app.cli.command("demo")
def demo():
    """Load synthetic records once, only into an empty database."""
    names = ["Ananya Rao", "Vikram Singh", "Priya Nair", "Rohan Joshi", "Fatima Ali",
             "Aditya Sharma", "Ishita Das", "Kiran Kumar", "Divya Shetty", "Rahul Jain",
             "Asha Menon", "Pranav Hegde"]
    with db() as conn:
        if conn.execute("SELECT count(*) FROM patients").fetchone()[0]:
            return
        for i in reversed(range(len(names))):
            d = [0, 2, 1, 4, 5, 3, 2, 1, 0, 4, 5, 0][i]
            conn.execute("INSERT INTO patients VALUES(NULL,?,?,?,?,?,?,?,?)",
                         (names[i], [34, 56, 42, 28, 61, 8, 39, 50, 31, 24, 47, 65][i],
                          OPTIONS["gender"][i % 2], OPTIONS["ward"][[1,0,2,0,4,3,1,2,0,0,4,1][i]],
                          OPTIONS["department"][d], OPTIONS["doctor"][d],
                          (today()-timedelta(days=i//2)).isoformat(),
                          OPTIONS["status"][i in (2,5,7,10)]))


if __name__ == "__main__":
    app.run()
