const { test } = require("node:test");
const assert = require("node:assert/strict");
const express = require("express");
const { DatabaseSync } = require("node:sqlite");
const createPortal = require("./portal");

test("upgrades legacy jobs without assigning them to a new employer", (t) => {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  db.exec("CREATE TABLE jobs (id INTEGER PRIMARY KEY, title TEXT, updatedAt INTEGER)");
  db.exec("INSERT INTO jobs (title) VALUES ('Legacy job')");
  createPortal(db);
  createPortal(db);
  assert.equal(db.prepare("SELECT title FROM jobs WHERE owner IS NULL").get().title, "Legacy job");
  assert.equal(db.prepare("PRAGMA foreign_key_list(jobs)").get().table, "employers");
});

test("employer workflow and account isolation", async (t) => {
  const server = express().use("/api", createPortal(":memory:")).listen(0, "127.0.0.1");
  t.after(() => server.close());
  await require("node:events").once(server, "listening");
  let cookie = "";
  async function request(path, body, method = body ? "POST" : "GET", status = 200) {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/api/${path}`, {
      method, headers: { cookie, "Content-Type": "application/json" }, body: JSON.stringify(body),
    });
    const data = await response.text();
    assert.equal(response.status, status, path + " " + data);
    if (response.headers.has("set-cookie")) cookie = response.headers.get("set-cookie").split(";")[0];
    if (response.ok) return JSON.parse(data);
  }
  const account = { email: "a@example.org", password: "test-only123", company: "Alpha" };
  await request("workspace", undefined, "GET", 401);
  await request("register", account);
  await request("profile", { company: "Delta", website: "", about: "Hiring" }, "PUT");
  const job = { title: "Engineer", type: "Full-time", description: "", location: "", status: "Draft" };
  await request("jobs", job);
  const applicant = { jobId: 1, name: "Test", email: "test@example.org" };
  await request("applicants", applicant, "POST", 400);
  job.status = "Active";
  await request("jobs/1", job, "PUT", 400);
  Object.assign(job, { location: "Remote", description: "Build apps" });
  await request("jobs/1", job, "PUT");
  await request("applicants", applicant);
  await request("applicants", applicant, "POST", 409);
  await request("applicants/1", { stage: "Shortlisted" }, "PUT");
  const meeting = { stage: "Interview", interview: Date.now() + 3600000, details: "Office" };
  await request("applicants/1", { ...meeting, interview: 0 }, "PUT", 400);
  await request("applicants/1", meeting, "PUT");
  const previous = cookie;
  await request("logout", {});
  cookie = previous;
  await request("workspace", undefined, "GET", 401);
  await request("register", { ...account, email: "b@example.org" });
  const other = await request("workspace");
  assert.deepEqual(other.jobs, []);
  assert.deepEqual(other.applicants, []);
  await request("jobs/1", job, "PUT", 404);
  await request("applicants/1", { stage: "Rejected" }, "PUT", 404);
  await request("login", { ...account, password: "wrong-password" }, "POST", 401);
  await request("login", account);
  const data = await request("workspace");
  assert.equal(data.user.company, "Delta");
  assert.equal(data.applicants[0].interview, meeting.interview);
  await request("applicants/1", { stage: "Rejected" }, "PUT");
  await request("jobs/1", { ...job, status: "Closed" }, "PUT");
  const final = await request("workspace");
  assert.equal(final.jobs[0].status, "Closed");
  assert.equal(final.applicants[0].interview, null);
});
