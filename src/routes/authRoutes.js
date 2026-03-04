const express = require("express");
const { body } = require("express-validator");
const auth = require("../middleware/auth");
const validateRequest = require("../middleware/validateRequest");
const {
  register,
  login,
  logout,
  getProfile,
  updateProfile
} = require("../controllers/authController");

const router = express.Router();

router.post(
  "/register",
  [
    body("name").trim().notEmpty().withMessage("Name is required"),
    body("email").isEmail().withMessage("Valid email is required").normalizeEmail(),
    body("password")
      .isLength({ min: 8 })
      .withMessage("Password must be at least 8 characters long")
  ],
  validateRequest,
  register
);

router.post(
  "/login",
  [
    body("email").isEmail().withMessage("Valid email is required").normalizeEmail(),
    body("password").notEmpty().withMessage("Password is required")
  ],
  validateRequest,
  login
);

router.post("/logout", auth, logout);
router.get("/me", auth, getProfile);

router.patch(
  "/me",
  auth,
  [
    body("name").optional().trim().isLength({ min: 2, max: 100 }),
    body("bio").optional().isLength({ max: 500 }),
    body("avatarUrl").optional().isURL().withMessage("avatarUrl must be a valid URL")
  ],
  validateRequest,
  updateProfile
);

module.exports = router;
