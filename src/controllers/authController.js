const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const env = require("../config/env");
const User = require("../models/User");
const RevokedToken = require("../models/RevokedToken");
const ApiError = require("../utils/apiError");
const asyncHandler = require("../utils/asyncHandler");

function createAccessToken(userId) {
  const jwtid = crypto.randomUUID();

  const token = jwt.sign({}, env.JWT_SECRET, {
    subject: userId.toString(),
    expiresIn: env.JWT_EXPIRES_IN,
    jwtid
  });

  return token;
}

const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  const existingUser = await User.findOne({ email });

  if (existingUser) {
    throw new ApiError(409, "Email is already registered");
  }

  const hashedPassword = await bcrypt.hash(password, 12);

  const user = await User.create({
    name,
    email,
    password: hashedPassword
  });

  const token = createAccessToken(user._id);

  res.status(201).json({
    message: "Account created successfully",
    token,
    user: user.toSafeObject()
  });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select("+password");

  if (!user) {
    throw new ApiError(401, "Invalid email or password");
  }

  const passwordMatch = await bcrypt.compare(password, user.password);

  if (!passwordMatch) {
    throw new ApiError(401, "Invalid email or password");
  }

  const token = createAccessToken(user._id);

  user.password = undefined;

  res.status(200).json({
    message: "Login successful",
    token,
    user: user.toSafeObject()
  });
});

const logout = asyncHandler(async (req, res) => {
  const jti = req.tokenPayload?.jti;
  const expiresAt = req.tokenPayload?.exp ? new Date(req.tokenPayload.exp * 1000) : null;

  if (jti && expiresAt) {
    await RevokedToken.updateOne(
      { jti },
      { $set: { jti, expiresAt } },
      { upsert: true }
    );
  }

  res.status(200).json({
    message: "Logout successful"
  });
});

const getProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  res.status(200).json({
    user: user.toSafeObject()
  });
});

const updateProfile = asyncHandler(async (req, res) => {
  const allowedFields = ["name", "bio", "avatarUrl"];
  const updates = {};

  allowedFields.forEach((field) => {
    if (req.body[field] !== undefined) {
      updates[field] = req.body[field];
    }
  });

  const user = await User.findByIdAndUpdate(req.user._id, updates, {
    new: true,
    runValidators: true
  });

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  res.status(200).json({
    message: "Profile updated",
    user: user.toSafeObject()
  });
});

module.exports = {
  register,
  login,
  logout,
  getProfile,
  updateProfile
};
