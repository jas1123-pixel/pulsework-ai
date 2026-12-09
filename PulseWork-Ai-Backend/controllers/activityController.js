import mongoose from "mongoose";
import Activity from "../model/Activity.js";

/** List recent audit or task activity entries for admins. */
export async function getActivities(req, res) {
  const filter = {};
  if (req.query.category === "audit" || req.query.category === "task") {
    filter.category = req.query.category;
  }

  const activities = await Activity.find(filter)
    .sort({ createdAt: -1 })
    .limit(100)
    .populate("user", "name email role");

  res.json({
    success: true,
    count: activities.length,
    activities,
  });
}

/** Record an audit or task activity entry when the database is connected. */
export async function recordActivity(req, details) {
  if (mongoose.connection.readyState !== 1) return null;
  const userId = details.userId || req?.user?.id;
  if (!userId) return null;

  try {
    const entry = await Activity.create({
      category: details.category || "audit",
      user: userId,
      actorName: details.actorName || "User",
      actorEmail: details.actorEmail || "",
      action: details.action,
      description: details.description,
      targetUser: details.targetUser || null,
      targetUserName: details.targetUserName || "",
      targetUserEmail: details.targetUserEmail || "",
    });

    const io = req?.app?.get("io");
    if (io) {
      io.to("role:admin").emit("activity:created", entry);
    }
    return entry;
  } catch {
    return null;
  }
}
