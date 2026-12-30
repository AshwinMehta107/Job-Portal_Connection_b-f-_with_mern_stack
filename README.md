# Yuva Setu employer portal

Use Node.js 26.1 or newer for the full test suite and Vercel deployment. The app was tested with Node 26.15.1.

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

API tests use isolated in-memory databases and a mock private store.

## Vercel

The two projects were deployed from separate source folders. They are independent of GitHub pushes.

1. Deploy `Backend/` as the Express project `job-portal-backend` on Node.js 26.x. Keep the private Blob store connected to the backend. Vercel supplies `BLOB_READ_WRITE_TOKEN` there. Never expose it to the frontend.
2. Deploy `Frontend/` as the Vite project `job-portal-frontend`. Its `vercel.json` forwards `/api` to the backend's production domain. Update that destination if the backend domain changes.
3. Check the backend root for a JSON status response. On the frontend, create an employer account, save a draft, then sign out and sign back in to verify persistence.

Production data is separate from the local SQLite file. The backend loads a private SQLite snapshot per employer and conditionally replaces it on each save. If another request updated that workspace first, refresh and retry. This setup suits small workspaces. As data volume or concurrent editing grows, use a managed transactional database.
