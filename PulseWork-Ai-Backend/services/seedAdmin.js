import bcrypt from "bcryptjs";
import User from "../model/User.js";

export const ADMIN_EMAIL = "admindas@gmail.com";
const ADMIN_DEFAULT_PASSWORD = process.env.ADMIN_PASSWORD || "Admin123!@#";
const ADMIN_BCRYPT_ROUNDS = 10;

/** Ensure the single configured admin account exists and no extra admin accounts remain. */
export async function ensureSingleAdmin() {
  const existing = await User.findOne({ email: ADMIN_EMAIL }).select("+password");
  if (!existing) {
    const passwordHash = await bcrypt.hash(ADMIN_DEFAULT_PASSWORD, ADMIN_BCRYPT_ROUNDS);
    await User.create({
      name: "Admin Das",
      email: ADMIN_EMAIL,
      password: passwordHash,
      role: "admin",
      isActive: true,
    });
  } else if (existing.role !== "admin" || existing.isActive === false) {
    existing.role = "admin";
    existing.isActive = true;
    await existing.save();
  }

  // Enforce single-admin rule by keeping any other accounts as regular employees.
  await User.updateMany({ email: { $ne: ADMIN_EMAIL }, role: "admin" }, { $set: { role: "user" } });
}
