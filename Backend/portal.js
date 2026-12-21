const express = require("express");
const { DatabaseSync } = require("node:sqlite");
const { randomBytes, scrypt, timingSafeEqual } = require("node:crypto");
const deriveKey = require("node:util").promisify(scrypt);

const token = () => randomBytes(32).toString("hex");
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const lifetime = 7 * 86400000;

function field(value, max = 100, required = true) {
  if (typeof value !== "string" || value.length > max || (required && !value.trim())) {
    throw Object.assign(new Error("Check required fields and field lengths."), { status: 400 });
  }
  return value.trim();
}

function createPortal(filename) {
  const db = filename instanceof DatabaseSync ? filename : new DatabaseSync(filename);
  db.exec(`
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS employers (
      id INTEGER PRIMARY KEY, email TEXT UNIQUE NOT NULL, company TEXT NOT NULL,
      website TEXT DEFAULT '', about TEXT DEFAULT '', salt TEXT NOT NULL, hash BLOB NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY, owner INTEGER REFERENCES employers, expires INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS jobs (
      id INTEGER PRIMARY KEY, owner INTEGER REFERENCES employers, title TEXT, location TEXT,
      type TEXT, description TEXT, status TEXT, updatedAt INTEGER
    );
    CREATE TABLE IF NOT EXISTS applicants (
      id INTEGER PRIMARY KEY, jobId INTEGER REFERENCES jobs, name TEXT, email TEXT,
      stage TEXT DEFAULT 'New', interview INTEGER, details TEXT DEFAULT '', createdAt INTEGER,
      UNIQUE(jobId, email)
    );
  `);
  // Older installations created jobs before employer accounts existed.
  // Leave any legacy jobs unassigned until their owner is known.
  if (!db.prepare("PRAGMA table_info(jobs)").all().some(column => column.name === "owner")) {
    db.exec("ALTER TABLE jobs ADD COLUMN owner INTEGER REFERENCES employers");
  }
  const api = express.Router();
  api.use((req, res, next) => {
    res.set("Cache-Control", "no-store");
    if (req.method !== "GET" && (!req.is("application/json") ||
        req.get("Sec-Fetch-Site") === "cross-site")) {
      return res.sendStatus(403);
    }
    next();
  });
  api.use(express.json({ limit: "48kb" }));

  api.post(["/register", "/login"], async (req, res) => {
    const email = field(req.body.email, 254).toLowerCase();
    const password = req.body.password;
    if (!emailPattern.test(email) || typeof password !== "string" ||
        password.length < 8 || password.length > 128) {
      return res.status(400).json({ error: "Enter a valid email and an 8–128 character password." });
    }
    let owner;
    if (req.path === "/register") {
      const company = field(req.body.company);
      const salt = token();
      const hash = await deriveKey(password, salt, 64);
      const result = db.prepare(`INSERT INTO employers (email, company, salt, hash)
        VALUES (?, ?, ?, ?) ON CONFLICT(email) DO NOTHING`).run(email, company, salt, hash);
      if (!result.changes) return res.status(409).json({ error: "Email already registered." });
      owner = result.lastInsertRowid;
    } else {
      const user = db.prepare("SELECT * FROM employers WHERE email=?").get(email);
      const hash = await deriveKey(password, user?.salt ?? token(), 64);
      if (!user || !timingSafeEqual(hash, user.hash)) {
        return res.status(401).json({ error: "Incorrect email or password." });
      }
      owner = user.id;
    }
    const session = token();
    db.prepare("DELETE FROM sessions WHERE expires<=?").run(Date.now());
    db.prepare("INSERT INTO sessions VALUES (?, ?, ?)").run(session, owner, Date.now() + lifetime);
    res.cookie("yuva", session, { httpOnly: true, sameSite: "strict", maxAge: lifetime });
    res.json({ ok: true });
  });

  api.use((req, res, next) => {
    const session = req.headers.cookie?.match(/(?:^|;\s*)yuva=([a-f0-9]{64})(?:;|$)/)?.[1];
    const user = session && db.prepare(`SELECT id, email, company, website, about FROM employers
      JOIN sessions ON owner=id WHERE token=? AND expires>?`).get(session, Date.now());
    if (!user) return res.status(401).json({ error: "Please sign in." });
    req.user = user;
    req.sessionToken = session;
    next();
  });
  api.post("/logout", (req, res) => {
    db.prepare("DELETE FROM sessions WHERE token=?").run(req.sessionToken);
    res.clearCookie("yuva").json({ ok: true });
  });
  api.get("/workspace", (req, res) => {
    const jobs = db.prepare("SELECT * FROM jobs WHERE owner=? ORDER BY updatedAt DESC, id DESC").all(req.user.id);
    const applicants = db.prepare(`SELECT a.* FROM applicants a JOIN jobs j ON a.jobId=j.id
      WHERE j.owner=? ORDER BY a.id DESC`).all(req.user.id);
    res.json({ user: req.user, jobs, applicants });
  });
  api.put("/profile", (req, res) => {
    const { company, website, about } = req.body;
    db.prepare("UPDATE employers SET company=?, website=?, about=? WHERE id=?")
      .run(field(company), field(website, 250, false), field(about, 2000, false), req.user.id);
    res.json({ ok: true });
  });

  function saveJob(req, res) {
    const { title, location, type, description, status } = req.body;
    if (!["Full-time", "Part-time", "Contract", "Internship"].includes(type) ||
        !["Draft", "Active", "Closed"].includes(status)) {
      return res.status(400).json({ error: "Invalid job type or status." });
    }
    const required = status !== "Draft";
    const values = [field(title), field(location, 100, required), type,
      field(description, 5000, required), status, Date.now(), req.user.id];
    if (req.params.id) {
      const result = db.prepare(`UPDATE jobs SET title=?, location=?, type=?, description=?,
        status=?, updatedAt=? WHERE owner=? AND id=?`).run(...values, req.params.id);
      if (!result.changes) return res.sendStatus(404);
    } else {
      db.prepare(`INSERT INTO jobs (title, location, type, description, status, updatedAt, owner)
        VALUES (?, ?, ?, ?, ?, ?, ?)`).run(...values);
    }
    res.json({ ok: true });
  }
  api.post("/jobs", saveJob);
  api.put("/jobs/:id", saveJob);

  api.post("/applicants", (req, res) => {
    const { jobId, name } = req.body;
    const email = field(req.body.email, 254).toLowerCase();
    const job = db.prepare("SELECT id FROM jobs WHERE id=? AND owner=? AND status='Active'")
      .get(Number(jobId), req.user.id);
    if (!job || !emailPattern.test(email)) {
      return res.status(400).json({ error: "Select an active job and enter a valid email." });
    }
    const result = db.prepare(`INSERT INTO applicants (jobId, name, email, createdAt)
      VALUES (?, ?, ?, ?) ON CONFLICT(jobId, email) DO NOTHING`).run(job.id, field(name), email, Date.now());
    if (!result.changes) return res.status(409).json({ error: "Applicant already added to this job." });
    res.json({ ok: true });
  });
  api.put("/applicants/:id", (req, res) => {
    const { stage, interview, details } = req.body;
    const scheduled = stage === "Interview";
    if (!["New", "Shortlisted", "Rejected", "Interview"].includes(stage) ||
        (scheduled && (!Number.isSafeInteger(interview) || interview <= Date.now() || interview > 8640000000000000))) {
      return res.status(400).json({ error: "Select a valid stage and future interview time." });
    }
    const result = db.prepare(`UPDATE applicants SET stage=?, interview=?, details=?
      WHERE id=? AND jobId IN (SELECT id FROM jobs WHERE owner=?)`)
      .run(stage, scheduled ? interview : null, scheduled ? field(details, 300) : "", req.params.id, req.user.id);
    if (!result.changes) return res.sendStatus(404);
    res.json({ ok: true });
  });
  api.use((err, req, res, next) => {
    const status = err.status || 500;
    res.status(status).json({ error: status === 400 && !err.type ? err.message : "Unable to process this request." });
  });
  return api;
}

module.exports = createPortal;
