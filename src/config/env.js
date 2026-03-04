const dotenv = require("dotenv");

dotenv.config();

const env = {
  NODE_ENV: process.env.NODE_ENV || "development",
  PORT: Number(process.env.PORT) || 4000,
  MONGO_URI: process.env.MONGO_URI || "mongodb://127.0.0.1:27017/taskmaster",
  JWT_SECRET: process.env.JWT_SECRET || "replace-me-in-production",
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || "1d",
  CORS_ORIGIN: process.env.CORS_ORIGIN || "*"
};

if (env.NODE_ENV === "production" && env.JWT_SECRET === "replace-me-in-production") {
  throw new Error("JWT_SECRET must be set in production");
}

module.exports = env;
