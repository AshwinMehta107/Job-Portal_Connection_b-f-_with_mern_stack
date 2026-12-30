import { useEffect, useRef, useState } from "react";

export function Account({ submit, error, busy, setError, themeToggle }) {
  const [register, setRegister] = useState(false);
  function handleSubmit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    function invalid(name, message) {
      setError(message);
      form.elements.namedItem(name).focus();
    }
    if (register && !data.company.trim()) return invalid("company", "Enter your company name.");
    if (!form.elements.email.validity.valid || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
      return invalid("email", "Enter a valid work email, for example name@company.com.");
    }
    if (data.password.length < 8 || data.password.length > 128) {
      return invalid("password", "Enter a password with 8 to 128 characters.");
    }
    submit(register ? "register" : "login", data);
  }
  return (
    <main className="account">
      <section className="panel">
        <div className="account-header">
          <p className="eyebrow">Yuva Setu · Employer Panel</p>
          {themeToggle}
        </div>
        <h1>{register ? "Create your account" : "Welcome back"}</h1>
        <p>Manage job openings, applicants and interviews in one place.</p>
        <form className="fields" noValidate onSubmit={handleSubmit} onInput={() => setError("")}>
          {register && <label>Company name<input name="company" required maxLength={100} /></label>}
          <label>Work email<input type="email" autoComplete="username" name="email" required maxLength={254} /></label>
          <label>Password<input type="password" name="password" required minLength={8} maxLength={128}
            placeholder="At least 8 characters" autoComplete={register ? "new-password" : "current-password"} /></label>
          {error && <p role="alert">{error}</p>}
          <button type="submit" className="primary" disabled={busy}>
            {busy ? (register ? "Creating account…" : "Signing in…") : (register ? "Create account" : "Sign in")}
          </button>
          <button type="button" className="secondary" disabled={busy} onClick={() => {
            setError("");
            setRegister(!register);
          }}>
            {register ? "Already registered? Sign in" : "New employer? Create account"}
          </button>
        </form>
      </section>
    </main>
  );
}

function localTime(timestamp) {
  if (!timestamp) return "";
  const date = new Date(timestamp);
  return new Date(timestamp - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

export function Editor({ editor, close, submit, busy, error, jobs, applicants }) {
  const dialog = useRef(null);
  const { kind, record = {} } = editor;
  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);
  function save(e) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    if (kind === "Job") {
      data.status = e.nativeEvent.submitter.value;
      submit(record.id ? "jobs/" + record.id : "jobs", data, record.id ? "PUT" : "POST");
    } else if (kind === "Interview") {
      submit("applicants/" + data.id, {
        stage: "Interview", interview: new Date(data.time).getTime(), details: data.details,
      }, "PUT");
    } else if (kind === "Profile") {
      submit("profile", data, "PUT");
    } else {
      submit("applicants", data);
    }
  }
  return (
    <dialog ref={dialog} aria-labelledby="editor-heading" onCancel={e => {
      e.preventDefault();
      if (!busy) close();
    }}>
      <h2 id="editor-heading">{editor.title}</h2>
      <form className="fields" onSubmit={save}>
        {kind === "Job" && <>
          <label>Job title<input name="title" required maxLength={100} defaultValue={record.title} /></label>
          <label>Location<input name="location" placeholder="City or Remote" maxLength={100} defaultValue={record.location} /></label>
          <label>Employment type<select name="type" defaultValue={record.type}>
            {["Full-time", "Part-time", "Contract", "Internship"].map(type => <option key={type}>{type}</option>)}
          </select></label>
          <label>Description<textarea name="description" rows={5} maxLength={5000} defaultValue={record.description} /></label>
          <small>Publishing requires a title, location and description.</small>
        </>}
        {kind === "Profile" && <>
          <label>Company name<input name="company" required maxLength={100} defaultValue={record.company} /></label>
          <label>Website<input name="website" type="url" placeholder="https://example.com" maxLength={250} defaultValue={record.website} /></label>
          <label>About<textarea name="about" rows={5} maxLength={2000} defaultValue={record.about} /></label>
        </>}
        {kind === "Applicant" && <>
          <label>Active job<select name="jobId" required defaultValue={record.jobId}>
            {jobs.filter(j => j.status === "Active").map(j => <option key={j.id} value={j.id}>{j.title} · {j.location} (#{j.id})</option>)}
          </select></label>
          <label>Applicant name<input name="name" required maxLength={100} /></label>
          <label>Email<input name="email" type="email" required maxLength={254} /></label>
        </>}
        {kind === "Interview" && <>
          <label>Applicant<select name="id" required defaultValue={record.id}>
            {applicants.filter(a => record.id ? a.id === record.id : ["New", "Shortlisted"].includes(a.stage))
              .map(a => <option key={a.id} value={a.id}>{a.name} · {a.email} · {a.title}</option>)}
          </select></label>
          <label>Date and time (local)<input type="datetime-local" name="time" required defaultValue={localTime(record.interview)} /></label>
          <label>Meeting link or address<input name="details" required maxLength={300} defaultValue={record.details} /></label>
          <small>Saved to your calendar here. No email will be sent.</small>
        </>}
        {error && <p role="alert">{error}</p>}
        <div className="actions">
          {kind === "Job" ? <>
            <button disabled={busy} className="primary" value={record.status === "Closed" ? "Closed" : "Active"}>
              {record.id && record.status !== "Draft" ? "Save changes" : "Publish job"}
            </button>
            {(!record.id || record.status === "Draft") &&
              <button disabled={busy} className="secondary" value="Draft">Save draft</button>}
          </> : <button disabled={busy} className="primary">Save</button>}
          <button type="button" className="secondary" disabled={busy} onClick={close}>Cancel</button>
        </div>
      </form>
    </dialog>
  );
}
