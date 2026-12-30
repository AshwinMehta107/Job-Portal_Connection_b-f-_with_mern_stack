import { Account, Editor } from "./Forms";
import { useEffect, useState } from "react";
import "./App.css";

const icons = {
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  building:
    '<path d="M4 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16M2 21h20M8 7h1M8 11h1M8 15h1M12 7h1M12 11h1M12 15h1M17 8h3v13"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  briefcase:
    '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18M10 12v2h4v-2"/>',
  users:
    '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  search: '<circle cx="11" cy="11" r="6"/><path d="m20 20-4-4"/>',
  calendar:
    '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18M12 14v4M10 16h4"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="m8 12 2.5 2.5L16 9"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  moon: '<path d="M20.9 13.4A9 9 0 0 1 10.6 3.1a7 7 0 1 0 10.3 10.3Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6 19 19M5 19l1.4-1.4M17.6 6.4 19 5"/>',
};
function Icon({ name, size = 20 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox='0 0 24 24'
      fill='none'
      stroke='currentColor'
      strokeWidth='2'
      strokeLinecap='round'
      strokeLinejoin='round'
      dangerouslySetInnerHTML={{ __html: icons[name] }}
    />
  );
}

function ThemeToggle() {
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme);
  const next = theme === "dark" ? "light" : "dark";
  const label = `Switch to ${next} mode`;

  function toggle() {
    document.documentElement.dataset.theme = next;
    setTheme(next);
    try {
      localStorage.setItem("yuva-setu-theme", next);
    } catch {
      // The theme still works for this visit.
    }
  }

  return (
    <button type="button" className="theme-toggle" aria-label={label} title={label} onClick={toggle}>
      <Icon name={next === "dark" ? "moon" : "sun"} />
    </button>
  );
}

const sections = [
  ["Dashboard", "grid"], ["Company Profile", "building"], ["Active Jobs", "briefcase"],
  ["Drafts", "clock"], ["Closed Jobs", "check"], ["All Applicants", "users"],
  ["Shortlisted", "check"], ["Rejected", "user"], ["Interviews", "calendar"],
];
const jobPages = { Active: "Active Jobs", Draft: "Drafts", Closed: "Closed Jobs" };
const dateLabel = time => new Date(time).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });

async function request(path, body, method = "GET") {
  const res = await fetch("/api/" + path, {
    method,
    signal: AbortSignal.timeout(15000),
    headers: body ? { "Content-Type": "application/json" } : {},
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) {
    throw Object.assign(new Error(data?.error || "Could not reach the portal. Check the backend and retry."), { status: res.status });
  }
  return data;
}

export default function App() {
  const [workspace, setWorkspace] = useState(undefined);
  const [page, setPage] = useState("Dashboard");
  const [editor, setEditor] = useState(null);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let current = true;
    request("workspace").then(data => {
      if (current) setWorkspace(data);
    }).catch(err => {
      if (!current) return;
      if (err.status === 401) setWorkspace(null);
      else setError(err.message);
    });
    return () => { current = false; };
  }, []);

  function navigate(next) {
    setPage(next);
    setQuery("");
    setEditor(null);
    setError("");
    setNotice("");
  }
  function open(kind, title, record) {
    setError("");
    setNotice("");
    setEditor({ kind, title, record });
  }
  async function submit(path, body, method = "POST") {
    if (busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await request(path, body, method);
      if (path === "logout") {
        setWorkspace(null);
        navigate("Dashboard");
        return;
      }
      setWorkspace(await request("workspace"));
      if (path.startsWith("jobs")) navigate(jobPages[body.status]);
      else if (path.startsWith("applicants")) navigate(body.stage === "Interview" ? "Interviews" : "All Applicants");
      else navigate(path === "profile" ? "Company Profile" : "Dashboard");
      if (!["login", "register"].includes(path)) setNotice("Changes saved.");
    } catch (err) {
      if (err.status === 401) {
        setWorkspace(null);
        navigate("Dashboard");
      }
      setError(err.name === "TimeoutError" ? "The portal took too long to respond. Refresh to check your session." : err.message);
    } finally {
      setBusy(false);
    }
  }

  if (workspace === undefined) return <main className="account">
    <ThemeToggle />
    {error ? <div role="alert">{error} <button className="secondary" onClick={() => location.reload()}>Retry</button></div> : "Loading your workspace…"}
  </main>;
  if (!workspace) return <Account submit={submit} busy={busy} error={error} setError={setError} themeToggle={<ThemeToggle />} />;

  const { user, jobs } = workspace;
  const titles = new Map(jobs.map(j => [j.id, j.title]));
  const applicants = workspace.applicants.map(a => ({ ...a, title: titles.get(a.jobId) }));
  const interviews = applicants.filter(a => a.stage === "Interview").sort((a, b) => a.interview - b.interview);
  const active = jobs.filter(j => j.status === "Active");
  const stats = [
    ["Active Jobs", active.length, "briefcase"],
    ["Drafts", jobs.filter(j => j.status === "Draft").length, "clock"],
    ["All Applicants", applicants.length, "users"],
    ["Shortlisted", applicants.filter(a => a.stage === "Shortlisted").length, "check"],
    ["Interviews", interviews.length, "calendar"],
    ["Closed Jobs", jobs.filter(j => j.status === "Closed").length, "briefcase"],
  ];
  const term = query.trim().toLowerCase();
  const dashboard = !term && page === "Dashboard";
  const showJobs = term || Object.values(jobPages).includes(page) || dashboard;
  const showPeople = term || ["All Applicants", "Shortlisted", "Rejected", "Interviews"].includes(page) || dashboard;
  const filteredJobs = term ? jobs.filter(j => [j.title, j.location, j.type, j.description].join(" ").toLowerCase().includes(term))
    : dashboard ? jobs.slice(0, 4) : jobs.filter(j => jobPages[j.status] === page);
  const people = term ? applicants.filter(a => [a.name, a.email, a.title].join(" ").toLowerCase().includes(term))
    : dashboard ? applicants.slice(0, 4) : page === "Interviews" ? interviews
    : applicants.filter(a => page === "All Applicants" || a.stage === page);
  const post = () => open("Job", "Post Job");
  function changeStage(person, stage) {
    if (person.interview && !window.confirm("Cancel the scheduled interview and change this applicant’s stage?")) return;
    submit("applicants/" + person.id, { stage }, "PUT");
  }
  return (
    <div className="portal-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">◈</div><span>Yuva Setu</span>
          <ThemeToggle />
        </div>
        <nav className="side-scroll">
          <p className="panel-label">Employer Panel</p>
          {sections.map(([label, icon]) => (
            <button key={label} title={label} aria-label={label} className={"nav-link " + (page === label && !term ? "active" : "")}
              onClick={() => navigate(label)}>
              <Icon name={icon} /><span>{label}</span>
            </button>
          ))}
          <button className="nav-link" aria-label="Sign out" disabled={busy} onClick={() => submit("logout", {})}>
            <Icon name="user" /><span>Sign out</span>
          </button>
        </nav>
      </aside>
      <main className="content">
        <header className="topbar">
          <div className="welcome">
            <div className="avatar"><Icon name="building" size={34} /></div>
            <div><h1>{term ? "Search results" : dashboard ? "Welcome, " + user.company : page}</h1>
              <p>{dashboard ? "Your hiring overview" : user.company}</p>
            </div>
          </div>
          <div className="header-actions">
            <label className="search"><Icon name="search" />
              <input type="search" aria-label="Search jobs and applicants" value={query}
                onChange={e => setQuery(e.target.value)} placeholder="Search jobs and applicants" />
            </label>
            <button className="primary" onClick={post}><Icon name="plus" /> Post Job</button>
            <button className="secondary" onClick={() => active.length ? open("Applicant", "Add applicant") :
              setError("Publish a job before adding an applicant.")}>Add applicant</button>
          </div>
        </header>
        {!editor && error && <p role="alert">{error}</p>}
        {notice && <p role="status">{notice}</p>}
        {dashboard && <section className="stats-grid">
          {stats.map(([label, count, icon]) => <button className="stat-card" key={label} onClick={() => navigate(label)}>
            <span className="stat-top">{label}<Icon name={icon} /></span>
            <strong>{count}</strong><small>View details →</small>
          </button>)}
        </section>}
        {!term && page === "Company Profile" && <section className="panel">
          <h2>{user.company}</h2><p>{user.email}</p><p>{user.website}</p>
          <p className="description">{user.about || "Add a company description to complete your profile."}</p>
          <button className="primary" onClick={() => open("Profile", "Edit company profile", user)}>Edit profile</button>
        </section>}
        <div className={dashboard ? "dashboard-grid" : ""}>
          {showJobs && <section className="panel">
            <h2>{dashboard ? "Recently updated jobs" : "Jobs (" + filteredJobs.length + ")"}</h2>
            {!filteredJobs.length && <p>{term ? "No matching jobs." : "No jobs here yet. Use Post Job to get started."}</p>}
            {filteredJobs.map(j => <article className="entry" key={j.id}>
              <span className="tag">{j.status}</span>
              <h3>{j.title}</h3>
              <p>{j.location || "Location pending"} · {j.type} · #{j.id}</p>
              {j.description && <details><summary>Job description</summary><p className="description">{j.description}</p></details>}
              <div className="actions">
                <button className="secondary" onClick={() => open("Job", "Edit job", j)}>Edit</button>
                {j.status === "Active" && <button className="secondary" onClick={() => open("Applicant", "Add applicant", { jobId: j.id })}>Add applicant</button>}
                <button className="secondary" disabled={busy} onClick={() => j.status === "Draft" ?
                  open("Job", "Publish draft", j) : submit("jobs/" + j.id, { ...j, status: j.status === "Active" ? "Closed" : "Active" }, "PUT")}>
                  {j.status === "Active" ? "Close job" : j.status === "Draft" ? "Publish" : "Reopen"}
                </button>
              </div>
            </article>)}
          </section>}
          {showPeople && <section className="panel">
            <h2>{dashboard ? "Latest applicants" : (!term && page === "Interviews" ? "Interview schedule" : "Applicants") + " (" + people.length + ")"}</h2>
            {!term && page === "Interviews" && <button className="primary" onClick={() =>
              applicants.some(a => ["New", "Shortlisted"].includes(a.stage)) ? open("Interview", "Schedule interview")
                : setError("Add or shortlist an applicant to schedule an interview.")}>Schedule interview</button>}
            {!people.length && <p>{term ? "No matching applicants." : page === "Interviews" ? "No interviews scheduled." : "No applicants here yet."}</p>}
            {people.map(a => <article className="entry" key={a.id}>
              <span className="tag">{a.stage}</span>
              <h3>{a.name}</h3><p>{a.title} · #{a.jobId}</p><p>{a.email}</p>
              {a.interview && <p><b>{dateLabel(a.interview)}</b><br />{a.details}</p>}
              <div className="actions">
                {a.stage !== "Shortlisted" && <button className="secondary" disabled={busy} onClick={() => changeStage(a, "Shortlisted")}>
                  {a.interview ? "Cancel interview" : "Shortlist"}</button>}
                {a.stage !== "Rejected" && <>
                  <button className="secondary" onClick={() => open("Interview", "Schedule interview", a)}>{a.interview ? "Reschedule" : "Interview"}</button>
                  <button className="secondary reject" disabled={busy} onClick={() => changeStage(a, "Rejected")}>Reject</button>
                </>}
              </div>
            </article>)}
          </section>}
        </div>
        {editor && <Editor editor={editor} close={() => { setEditor(null); setError(""); }} submit={submit}
          busy={busy} error={error} jobs={jobs} applicants={applicants} />}
      </main>
    </div>
  );
}
