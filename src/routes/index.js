const express = require("express");
const authRoutes = require("./authRoutes");
const teamRoutes = require("./teamRoutes");
const taskRoutes = require("./taskRoutes");

const router = express.Router();

router.get("/health", (_req, res) => {
  res.status(200).json({
    status: "ok",
    timestamp: new Date().toISOString()
  });
});

router.use("/auth", authRoutes);
router.use("/teams", teamRoutes);
router.use("/tasks", taskRoutes);

module.exports = router;
