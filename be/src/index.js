import { env } from "./config/env.js";
import { connectDB } from "./config/db.js";
import { app } from "./app.js";
import { startBookingHoursSync } from "./config/openingHours.js";

try {
  await connectDB();
  startBookingHoursSync(); // booking hours follow the opening hours set in the admin
  app.listen(env.port, () => {
    console.log(`API listening on http://localhost:${env.port} (${env.nodeEnv})`);
  });
} catch (error) {
  console.error("Failed to start server:", error.message);
  process.exit(1);
}
