import mongoose from "mongoose";
import Activity from "../model/Activity.js";

function parseDevice(userAgent = "") {
  if (!userAgent) return "Unknown device";
  const os = /Windows/i.test(userAgent)
    ? "Windows"
    : /Android/i.test(userAgent)
      ? "Android"
      : /iPhone|iPad|iOS/i.test(userAgent)
        ? "iOS"
        : /Mac OS X|Macintosh/i.test(userAgent)
          ? "macOS"
          : /Linux/i.test(userAgent)
            ? "Linux"
            : "Unknown OS";

  const browser = /Edg\//i.test(userAgent)
    ? "Edge"
    : /Chrome\//i.test(userAgent)
      ? "Chrome"
      : /Firefox\//i.test(userAgent)
        ? "Firefox"
        : /Safari\//i.test(userAgent)
          ? "Safari"
          : /curl|Postman/i.test(userAgent)
            ? "API Client"
            : "Browser";

  return `${browser} on ${os}`;
}

function parseLocation(req) {
  const headerLocation = req?.headers?.["x-client-location"]
    || req?.headers?.["cf-ipcountry"]
    || req?.headers?.["x-vercel-ip-city"];
  if (headerLocation) return String(headerLocation);

  const rawIp = req?.headers?.["x-forwarded-for"]?.split(",")[0]?.trim() || req?.ip || "";
  if (!rawIp) return "";
  if (rawIp === "::1" || rawIp === "127.0.0.1" || rawIp === "::ffff:127.0.0.1") {
    return "Localhost";
  }
  return rawIp;
}

/** List recent audit, auth (login/logout), or task activity entries for admins. */
export async function getActivities(req, res) {
  const filter = {};
  if (req.query.category === "auth") {
    filter.action = { $in: ["LOGIN", "LOGOUT"] };
  } else if (req.query.category === "audit" || req.query.category === "task") {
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
      device: details.device || parseDevice(req?.headers?.["user-agent"]),
      location: details.location ?? parseLocation(req),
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
