import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import User from "../model/User.js";

function extractCookieToken(cookieHeader = "") {
  for (const part of cookieHeader.split(";")) {
    const trimmed = part.trim();
    if (trimmed.startsWith("token=")) {
      return decodeURIComponent(trimmed.slice("token=".length));
    }
  }
  return null;
}

/** Authenticate Socket.IO handshakes using the same HttpOnly JWT cookie as REST requests. */
export default async function socketAuth(socket, next) {
  try {
    const token = extractCookieToken(socket.handshake.headers?.cookie || "");
    if (!token) {
      return next(new Error("Authentication required"));
    }

    const payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });
    if (
      typeof payload !== "object"
      || typeof payload.sub !== "string"
      || !mongoose.isValidObjectId(payload.sub)
      || !["user", "admin"].includes(payload.role)
    ) {
      return next(new Error("Invalid or expired authentication token"));
    }

    const user = await User.findById(payload.sub).select("name email role isActive");
    if (!user || user.isActive === false || !["user", "admin"].includes(user.role)) {
      return next(new Error("Account is deactivated or unavailable"));
    }

    socket.user = {
      id: String(user._id),
      name: user.name,
      email: user.email,
      role: user.role,
    };

    return next();
  } catch {
    return next(new Error("Invalid or expired authentication token"));
  }
}
