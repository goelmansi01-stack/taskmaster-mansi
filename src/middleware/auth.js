const jwt = require("jsonwebtoken");
const env = require("../config/env");
const User = require("../models/User");
const RevokedToken = require("../models/RevokedToken");
const ApiError = require("../utils/apiError");
const asyncHandler = require("../utils/asyncHandler");

const auth = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization || "";

  if (!authHeader.startsWith("Bearer ")) {
    throw new ApiError(401, "Authorization token is required");
  }

  const token = authHeader.split(" ")[1];
  let payload;

  try {
    payload = jwt.verify(token, env.JWT_SECRET);
  } catch (_error) {
    throw new ApiError(401, "Invalid or expired token");
  }

  if (payload.jti) {
    const revokedToken = await RevokedToken.findOne({ jti: payload.jti });

    if (revokedToken) {
      throw new ApiError(401, "Token has been revoked");
    }
  }

  const user = await User.findById(payload.sub);

  if (!user) {
    throw new ApiError(401, "User account no longer exists");
  }

  req.user = user;
  req.token = token;
  req.tokenPayload = payload;

  return next();
});

module.exports = auth;
