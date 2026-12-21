const express = require("express");
const path = require("node:path");
const cors = require("cors");
const createPortal = require("./portal");

const app = express();
app.use("/api", createPortal(path.join(__dirname, "jobs.sqlite")));
app.get("/test", cors(), (req, res) => res.send(" Hey whats going on "));
app.listen(5000, "127.0.0.1", () => {
  console.log("Server running at http://127.0.0.1:5000");
});
