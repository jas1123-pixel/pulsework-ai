import http from "node:http";
import app from "./app.js";
import { connectDB } from "./config/dbConfig.js";
import initializeSocket from "./config/socketConfig.js";
import { ensureSingleAdmin } from "./services/seedAdmin.js";

const PORT = process.env.PORT || 5000;

app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
});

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
