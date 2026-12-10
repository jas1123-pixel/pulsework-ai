import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { randomBytes } from "node:crypto";
import Employee from "../model/employee.js";
import User from "../model/User.js";
import { recordActivity } from "./activityController.js";
import {
  deleteCloudinaryAsset,
  uploadToCloudinary,
} from "../services/cloudinaryStorage.js";
import {
  authCookieOptions,
  csrfCookieOptions,
} from "../services/authCookies.js";
import { logSecurityEvent } from "../services/securityLog.js";

const configuredBcryptCost = Number.parseInt(
  process.env.BCRYPT_COST || "10",
  10
);

const BCRYPT_COST = Number.isFinite(configuredBcryptCost)
  ? Math.min(31, Math.max(10, configuredBcryptCost))
  : 10;

// Create authentication cookies and return CSRF token
const setAuthCookies = (res, user) => {
  const token = jwt.sign(
    {
      sub: String(user.id),
      role: user.role,
    },
    process.env.JWT_SECRET,
    {
      algorithm: "HS256",
      expiresIn: "15m",
    }
  );

  const csrfToken = randomBytes(32).toString("hex");

  res.cookie("token", token, authCookieOptions);
  res.cookie("csrfToken", csrfToken, csrfCookieOptions);

  // Return CSRF token so the frontend can send it in request headers
  return csrfToken;
};

// Fake hash to prevent email enumeration through timing differences
const dummyHash = bcrypt.hashSync(
  "not-a-real-password",
  BCRYPT_COST
);

// POST /api/auth/register
export async function register(req, res) {
  const { name, email, password } = req.body;

  if (await User.exists({ email })) {
    return res.status(409).json({
      message: "An account with this email already exists",
      errors: {
        email: "Email already registered",
      },
    });
  }

  if (mongoose.connection.readyState === 1) {
    const existingUsers = await User.find().select("+password");

    for (const existing of existingUsers) {
      if (
        existing.password &&
        await bcrypt.compare(password, existing.password)
      ) {
        return res.status(409).json({
          message: "Choose a different password",
          errors: {
            password: "Password must be unique",
          },
        });
      }
    }
  }

  const user = await User.create({
    name,
    email,
    password: await bcrypt.hash(password, BCRYPT_COST),
    role: "user",
  });

  if (mongoose.connection.readyState === 1) {
    await Employee.findOneAndUpdate(
      { email: user.email },
      {
        $setOnInsert: {
          name: user.name,
          email: user.email,
          status: "active",
        },
        $set: {
          userId: user._id,
        },
      },
      {
        upsert: true,
        new: true,
        setDefaultsOnInsert: true,
      }
    ).catch(() => {});
  }

  await recordActivity(req, {
    category: "audit",
    userId: user._id,
    actorName: user.name,
    actorEmail: user.email,
    action: "REGISTER",
    description: `New employee registered (${user.email})`,
  });

  const csrfToken = setAuthCookies(res, user);

  res.status(201).json({
    user,
    csrfToken,
  });
}

// POST /api/auth/login
export async function login(req, res) {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select("+password");

  const ok = await bcrypt.compare(
    password,
    user ? user.password : dummyHash
  );

  if (!user || !ok || user.isActive === false) {
    logSecurityEvent("failed_login", req);

    return res.status(401).json({
      message: "Invalid email or password",
    });
  }

  await recordActivity(req, {
    category: "audit",
    userId: user._id,
    actorName: user.name,
    actorEmail: user.email,
    action: "LOGIN",
    description: `${
      user.role === "admin" ? "Admin" : "Employee"
    } logged in (${user.email})`,
  });

  const csrfToken = setAuthCookies(res, user);

  res.json({
    user,
    csrfToken,
  });
}

// POST /api/auth/logout
export async function logout(req, res) {
  const token = req.cookies?.token;

  if (token) {
    try {
      const payload = jwt.verify(
        token,
        process.env.JWT_SECRET,
        { algorithms: ["HS256"] }
      );

      if (
        payload?.sub &&
        mongoose.isValidObjectId(payload.sub)
      ) {
        const user =
          mongoose.connection.readyState === 1
            ? await User.findById(payload.sub).select(
                "name email role"
              )
            : null;

        await recordActivity(req, {
          category: "audit",
          userId: payload.sub,
          actorName: user?.name || "User",
          actorEmail: user?.email || "",
          action: "LOGOUT",
          description: `${
            user?.role === "admin" ? "Admin" : "Employee"
          } logged out${
            user?.email ? ` (${user.email})` : ""
          }`,
        });
      }
    } catch {
      // Ignore expired or invalid tokens and clear cookies anyway.
    }
  }

  res.clearCookie("token", authCookieOptions);
  res.clearCookie("csrfToken", csrfCookieOptions);

  res.json({
    message: "Logged out",
  });
}

// GET /api/auth/me
export async function me(req, res) {
  const user = await User.findById(req.user.id);

  if (!user) {
    logSecurityEvent("unauthorized", req);

    return res.status(401).json({
      message: "Account not found",
    });
  }

  res.json({ user });
}

// PUT /api/auth/profile-photo
export async function updateProfilePhoto(req, res) {
  if (!req.file) {
    return res.status(400).json({
      message: "Choose an image to upload",
    });
  }

  const user = await User.findById(req.user.id);

  if (!user) {
    logSecurityEvent("unauthorized", req);

    return res.status(401).json({
      message: "Account not found",
    });
  }

  const uploaded = await uploadToCloudinary(
    req.file.buffer,
    {
      folder: "pulsework/profiles",
      resourceType: "image",
    }
  );

  const previous = {
    publicId: user.avatarPublicId,
    resourceType: user.avatarResourceType || "image",
  };

  user.avatarUrl = uploaded.secure_url;
  user.avatarPublicId = uploaded.public_id;
  user.avatarResourceType = uploaded.resource_type;

  try {
    await user.save();
  } catch (error) {
    await deleteCloudinaryAsset(
      uploaded.public_id,
      uploaded.resource_type
    ).catch((cleanupError) =>
      console.error(
        "Could not remove unreferenced profile photo:",
        cleanupError.message
      )
    );

    throw error;
  }

  if (previous.publicId) {
    await deleteCloudinaryAsset(
      previous.publicId,
      previous.resourceType
    ).catch((cleanupError) =>
      console.error(
        "Could not remove replaced profile photo:",
        cleanupError.message
      )
    );
  }

  res.json({ user });
}
