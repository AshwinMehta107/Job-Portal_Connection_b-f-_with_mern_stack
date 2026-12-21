# Yuva Setu employer portal

Use Node.js 24 or 26 with built-in SQLite. The app was tested with Node 26.15.1.

From the repository root, install dependencies once.

```powershell
npm ci --prefix Backend
npm ci --prefix Frontend
```

Run the API in one terminal and the frontend in another.

```powershell
npm --prefix Backend run dev
```

```powershell
npm --prefix Frontend run dev
```

Open the local URL printed by Vite, usually http://localhost:5173. Vite forwards /api requests to 127.0.0.1 on port 5000.

1. Choose **New employer? Create account**. Edit your company details under **Company Profile**.
2. Choose **Post Job**. A title is enough for a draft. Add a location and description to publish.
3. Choose **Add applicant** for an active job. An email address can appear once per job.
4. Shortlist, reject or schedule an interview. Times display in the browser's local timezone. Cancelling an interview returns the applicant to the shortlist.
5. Search by role, location, applicant name or email. Clear the search to return to your previous page.

Each employer has a separate workspace. Data persists in Backend/jobs.sqlite, which Git ignores. The local app does not use MongoDB. Publishing makes a job active inside the employer portal. There is no public application form, email delivery or external calendar sync.

## Checks

```powershell
npm --prefix Backend test
npm --prefix Frontend run lint
npm --prefix Frontend run build
```

API tests use an isolated in-memory database. The frontend build needs a same-origin /api route when served outside Vite.
