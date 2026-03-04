const app = require("./app");
const env = require("./config/env");
const connectDB = require("./config/db");

async function bootstrap() {
  await connectDB();

  app.listen(env.PORT, () => {
    console.log(`Taskmaster API running on port ${env.PORT}`);
  });
}

bootstrap().catch((error) => {
  console.error("Failed to start server", error);
  process.exit(1);
});
