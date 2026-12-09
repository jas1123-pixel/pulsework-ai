import User from "../model/User.js";
import { recordActivity } from "./activityController.js";

export async function listUsers(_req, res) {
  const users = await User.find().sort({ createdAt: -1 });
  res.json({ users });
}

export async function updateUserRole(req, res) {
  if (req.body.role === "admin") {
    return res.status(409).json({ message: "Only one admin account is allowed" });
  }
  if (req.params.id === req.user.id && req.body.role !== "admin") {
    return res.status(409).json({ message: "Ask another admin to change your role" });
  }

  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ message: "User not found" });

  if (user.role === "admin" && req.body.role === "user") {
    const adminCount = await User.countDocuments({ role: "admin", isActive: { $ne: false } });
    if (adminCount <= 1) {
      return res.status(409).json({ message: "At least one admin account must remain" });
    }
  }

  user.role = req.body.role;
  await user.save();
  await recordActivity(req, {
    action: "USER_UPDATED",
    description: `Updated role for ${user.email} to ${user.role}`,
    targetUser: user._id,
    targetUserName: user.name,
    targetUserEmail: user.email,
  });
  res.json({ user });
}

export async function updateUserStatus(req, res) {
  const { isActive } = req.body;
  if (req.params.id === req.user.id && !isActive) {
    return res.status(409).json({ message: "Ask another admin to deactivate your account" });
  }

  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ message: "User not found" });
  if (user.role === "admin" && !isActive) {
    const activeAdminCount = await User.countDocuments({ role: "admin", isActive: { $ne: false } });
    if (activeAdminCount <= 1) {
      return res.status(409).json({ message: "At least one active admin account must remain" });
    }
  }

  user.isActive = isActive;
  await user.save();
  await recordActivity(req, {
    action: isActive ? "USER_ACTIVATED" : "USER_DEACTIVATED",
    description: `${isActive ? "Activated" : "Deactivated"} account ${user.email}`,
    targetUser: user._id,
    targetUserName: user.name,
    targetUserEmail: user.email,
  });
  res.json({ user });
}
