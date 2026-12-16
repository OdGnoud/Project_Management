const express = require("express");
const router = express.Router();

router.use((req, res, next) => {
  res.set("Access-Control-Allow-Origin", "*");
  res.set("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.set(
    "Access-Control-Allow-Methods",
    "GET, POST, PUT, PATCH, DELETE, OPTIONS",
  );
  if (req.method === "OPTIONS") {
    return res.sendStatus(204);
  }
  return next();
});

router.get("/health", (req, res) => {
  res.status(200).json({ status: "ok", message: "API is ready" });
});

router.use("/tasks", require("./task.routes"));
router.use("/auth", require("./auth.routes"));
router.use("/users", require("./user.routes"));
router.use("/projects", require("./project.routes"));
router.use("/comments", require("./comment.route"));
router.use("/activities", require("./activity.route"));
router.use("/dashboard", require("./dashboard.route"));

router.use((error, req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }

  if (error.name === "ValidationError" || error.name === "CastError") {
    return res.status(400).json({ error: error.message });
  }
  if (error.code === 11000) {
    return res.status(409).json({ error: "Dữ liệu đã tồn tại" });
  }

  console.error(error);
  return res.status(error.status || 500).json({
    error: error.status ? error.message : "Lỗi máy chủ",
  });
});

module.exports = router;
