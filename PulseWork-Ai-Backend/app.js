import "dotenv/config";
import express from "express";
import cookieParser from "cookie-parser";
import mongoose from "mongoose";
import cloudinary, { configureCloudinary } from "./config/cloudinaryConfig.js";
import corsConfig from "./config/corsConfig.js";
import helmetConfig from "./config/helmetConfig.js";
import authRouter from "./routes/authRouter.js";
import taskRouter from "./routes/taskRouter.js";
import employeeRouter from "./routes/employeeRouter.js";
import adminRouter from "./routes/adminRouter.js";
import uploadRouter from "./routes/uploadRouter.js";
import aiRouter from "./routes/aiRouter.js";
import notificationRouter from "./routes/notificationRouter.js";
import activityRouter from "./routes/activityRouter.js";
import filesRouter from "./routes/filesRouter.js";
import documentQaRouter from "./routes/documentQaRouter.js";
import { notFound, errorHandler } from "./middleware/errorMiddleware.js";
import { getAIProviderStatus } from "./services/aiProvider.js";

const app = express();

app.set("trust proxy", 1);
app.use(helmetConfig);
app.use(corsConfig);
app.use(express.json({ limit: "10kb" })); // reject huge request bodies
app.use(cookieParser());

app.get("/api/health", (_req, res) => res.json({ status: "ok", time: new Date().toISOString() }));

app.get("/api/health/dependencies", async (_req, res) => {
  let cloudinaryStatus = "not_configured";
  if (configureCloudinary()) {
    try {
      await cloudinary.api.ping();
      cloudinaryStatus = "connected";
    } catch {
      cloudinaryStatus = "unreachable";
    }
  }
  const mongodbStatus = mongoose.connection.readyState === 1 ? "connected" : "not_connected";
  const aiStatus = getAIProviderStatus();
  const ready = mongodbStatus === "connected" && cloudinaryStatus === "connected";
  res.status(ready ? 200 : 503).json({
    status: ready ? "ok" : "error",
    checks: { mongodb: mongodbStatus, cloudinary: cloudinaryStatus, ai: aiStatus.status, aiProvider: aiStatus.provider },
  });
});

app.use("/api/auth", authRouter);
app.use("/api/tasks", taskRouter);
app.use("/api/employees", employeeRouter);
app.use("/api/admin", adminRouter);
app.use("/api/uploads", uploadRouter);
app.use("/api/ai", aiRouter);
app.use("/api/notifications", notificationRouter);
app.use("/api/activity", activityRouter);
app.use("/api/files", filesRouter);
app.use("/api/document-qa", documentQaRouter);

app.use(notFound);
app.use(errorHandler);

export default app;
