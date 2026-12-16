# Wardly · Patient admission register

**Live demo** — Pending deployment

Wardly lets hospital staff record admissions, search by name, combine ward, department and doctor filters, edit details, discharge patients and confirm deletions. Click a summary card to filter by status. The counts always represent the whole register.

This is a public assessment demo. Use fictional records only. There is no authentication and anyone with access can modify the data.

![Desktop patient register](docs/desktop.png)

## Run locally

Use Python 3.11 or 3.12. Run commands from the folder containing app.py. The compiled React app is included in dist so Python alone can serve it.

```sh
python -m venv .venv
```

Activate with `.venv\Scripts\activate.bat` in Windows Command Prompt or `source .venv/bin/activate` in Bash.

```sh
python -m pip install -r requirements.txt
python -m flask --app app demo
python app.py
```

Open http://127.0.0.1:5000. The optional demo command inserts twelve fictional patients only when the table is empty. Stop with Ctrl+C. Run `python -m unittest -v` to test validation, CRUD, discharge and persistence using an isolated database.

## Implementation

- React 19, CSS, Inter and Lucide icons. Vite builds the frontend. Node is only needed for rebuilding. After editing src or options.json use Node 22.12+ and run `npm ci` then `npm run build`. Restart Python after changing options.
- Python Flask serves dist and the JSON API on one origin. SQLite stores records in patients.sqlite3 beside app.py. Set WARDLY_DB to an absolute path on persistent storage to override this. Keep the database outside dist.
- The server returns all records for a small register. React filters before pagination. Refresh retrieves changes from other browsers. Concurrent edits use last-write-wins.
- Both layers check names (Unicode letters with combining marks and spaces), age (integer 0 through 120), list membership, status and date (today in India or earlier). Choices are independent. Invalid submissions return HTTP 400 with field messages.

| Method | Path | Operation |
| --- | --- | --- |
| GET | /api/patients | List newest IDs first |
| POST | /api/patients | Create with all eight fields |
| PUT | /api/patients/{id} | Replace editable fields |
| PATCH | /api/patients/{id}/discharge | Change status only |
| DELETE | /api/patients/{id} | Remove record |

## Smaller screens

<img src="docs/mobile.png" alt="Phone view" width="270"> <img src="docs/tablet.png" alt="Tablet view" width="490">

## Hosting

See [Deployment](DEPLOY.md). Use a persistent filesystem for SQLite. Do not run the Flask development server on a public interface.
