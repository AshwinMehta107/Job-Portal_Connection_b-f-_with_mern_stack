const express = require("express");
const path = require("node:path");
const cors = require("cors");
const createPortal = require("./portal");
const { openWorkspace } = require("./storage");

const app = express();
app.get("/", (req, res) => res.json({ service: "Job Portal Backend", status: "ok" }));
app.use("/api", createPortal(process.env.VERCEL ? openWorkspace : path.join(__dirname, "jobs.sqlite")));
app.get("/test", cors(), (req, res) => res.send(" Hey whats going on "));
module.exports = app;
if (require.main === module && !process.env.VERCEL) {
  app.listen(5000, "127.0.0.1", () => {
    console.log("Server running at http://127.0.0.1:5000");
  });
}
