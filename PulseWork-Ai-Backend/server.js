import http from "node:http";
import app from "./app.js";
import { connectDB } from "./config/dbConfig.js";
import initializeSocket from "./config/socketConfig.js";
import { ensureSingleAdmin } from "./services/seedAdmin.js";

const PORT = process.env.PORT || 5050;

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  console.error("JWT_SECRET in .env must be at least 32 characters long.");
  process.exit(1);
}

const server = http.createServer(app);
const io = initializeSocket(server);
app.set("io", io);

try {
  await connectDB();
  await ensureSingleAdmin();
  server.listen(PORT, () => console.log(`PulseWork API running on http://localhost:${PORT}`));
} catch (err) {
  console.error("Could not start:", err.message);
  process.exit(1);
}
