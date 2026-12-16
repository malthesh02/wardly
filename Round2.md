# Wardly interview practice

Walk the interviewer through one admission. In src/main.jsx, PatientDialog collects fields and validate checks them before fetch. In app.py, save validates the JSON again because someone can call the endpoint without using the form. SQL values are bound with placeholders. The transaction commits on success. React reloads the list, so the record comes back with its database ID.

## Changes to practise

1. Add a ward. Edit the ward array in options.json, rebuild with npm run build and restart Python. Both layers read this list. Test the new ward and verify that an unknown ward still returns 400.
2. Show five rows per page. Change pageSize in src/main.jsx to 5 and rebuild. Verify 12 records give three pages and search resets to page one.
3. Add a gender filter. Find the list of ward, department and doctor keys in the toolbar and add gender. Adjust the CSS grid for the extra control. The filter already compares values by key.

## Questions to expect

- Why is age zero valid? A newborn may be less than a year old. Check for an empty string before number conversion. Python rejects booleans with an exact integer type check.
- How is discharge different from delete? PATCH changes only status. DELETE removes the row after confirmation.
- Why SQLite? It persists in one file and is simple to deploy on a persistent disk. A larger service could use PostgreSQL with server-side filtering and pagination.
- What would real hospital use require? Authentication, role permissions, audit history, privacy controls, secure backups and review of applicable requirements. This demo has none of those guarantees.
