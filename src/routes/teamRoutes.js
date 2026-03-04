const express = require("express");
const { body, param } = require("express-validator");
const auth = require("../middleware/auth");
const validateRequest = require("../middleware/validateRequest");
const {
  createTeam,
  listTeams,
  getTeamById,
  joinTeam,
  regenerateInviteCode
} = require("../controllers/teamController");

const router = express.Router();

router.use(auth);

router.post(
  "/",
  [
    body("name").trim().notEmpty().withMessage("Team name is required"),
    body("description").optional().isString()
  ],
  validateRequest,
  createTeam
);

router.get("/", listTeams);

router.get(
  "/:teamId",
  [param("teamId").isMongoId().withMessage("Valid teamId is required")],
  validateRequest,
  getTeamById
);

router.post(
  "/join",
  [body("inviteCode").trim().notEmpty().withMessage("inviteCode is required")],
  validateRequest,
  joinTeam
);

router.post(
  "/:teamId/invite-code/regenerate",
  [param("teamId").isMongoId().withMessage("Valid teamId is required")],
  validateRequest,
  regenerateInviteCode
);

module.exports = router;
