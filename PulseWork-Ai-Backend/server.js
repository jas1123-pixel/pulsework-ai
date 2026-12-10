
import http from "node:http";
import app from "./app.js";
import { connectDB } from "./config/dbConfig.js";
import initializeSocket from "./config/socketConfig.js";
import { ensureSingleAdmin } from "./services/seedAdmin.js";

const PORT = process.env.PORT || 5050;

const server = http.createServer(app);

const io = initializeSocket(server);
app.set("io", io);

// Start the server only once
server.listen(PORT, "0.0.0.0", async () => {
  console.log(`PulseWork API running on port ${PORT}`);

  try {
    await connectDB();
    console.log("MongoDB connected successfully");

    await ensureSingleAdmin();
    console.log("Admin initialization completed");

  } catch (err) {
    console.error("Startup error:", err);
    process.exit(1);
  }
});

