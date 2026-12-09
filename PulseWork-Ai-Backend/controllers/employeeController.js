import mongoose from "mongoose";
import Employee from "../model/employee.js";
import Task from "../model/Task.js";
import Team from "../model/Team.js";
import User from "../model/User.js";
import { recordActivity } from "./activityController.js";

async function validateUserLink(userId, email, currentEmployeeId) {
  if (!userId) return null;
  const user = await User.findById(userId).select("email isActive");
  if (!user || user.isActive === false || user.email !== email.toLowerCase()) {
    return { error: "Select an active user account with the same email address" };
  }
  const existing = await Employee.findOne({ userId, ...(currentEmployeeId && { _id: { $ne: currentEmployeeId } }) });
  if (existing) return { error: "That account is already linked to an employee" };
  return { userId: user._id };
}

// GET /api/employees?q=&department=&status=
export async function listEmployees(req, res) {
  const filter = {};
  const search = typeof req.query.q === "string" ? req.query.q.trim() : "";
  const department = typeof req.query.department === "string" ? req.query.department.trim() : "";
  const status = typeof req.query.status === "string" ? req.query.status : "active";
  const searchPattern = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  if (searchPattern) filter.$or = [
    { name: { $regex: searchPattern, $options: "i" } },
    { email: { $regex: searchPattern, $options: "i" } },
    { designation: { $regex: searchPattern, $options: "i" } },
  ];
  if (department) filter.department = department;
  if (req.user.role === "admin" && status === "all") {
    filter.status = { $in: ["active", "inactive"] };
  } else if (req.user.role === "admin" && status === "inactive") {
    filter.status = "inactive";
  } else {
    filter.status = "active";
  }
  if (req.query.assignable === "true") {
    const activeUserIds = await User.distinct("_id", { isActive: { $ne: false } });
    if (req.user.role !== "admin") {
      const ownEmployee = await Employee.findOne({ userId: req.user.id, status: "active" });
      if (!ownEmployee) {
        const currentUser = await User.findById(req.user.id).select("name email isActive");
        if (currentUser && currentUser.isActive !== false) {
          await Employee.findOneAndUpdate(
            { email: currentUser.email },
            { $setOnInsert: { name: currentUser.name, email: currentUser.email, status: "active" }, $set: { userId: currentUser._id } },
            { upsert: true, new: true, setDefaultsOnInsert: true }
          ).catch(() => {});
        }
      }
      filter.userId = req.user.id;
    } else {
      filter.$or = [
        ...(filter.$or || []),
        { userId: { $in: activeUserIds } },
        { userId: null },
        { userId: { $exists: false } },
      ];
    }
  }
  const employees = await Employee.find(filter).sort({ name: 1 }).limit(200);
  res.json({ employees });
}

export async function getEmployee(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: "Employee not found" });
  const employee = await Employee.findById(req.params.id);
  if (!employee) return res.status(404).json({ message: "Employee not found" });
  await recordActivity(req, {
    category: "audit",
    action: "EMPLOYEE_UPDATED",
    actorName: "Admin",
    description: `Updated employee ${employee.name} (${employee.email})`,
    targetUser: employee.userId || null,
    targetUserName: employee.name,
    targetUserEmail: employee.email,
  });
  res.json({ employee });
}

// POST /api/employees
export async function createEmployee(req, res) {
  const { userId, ...fields } = req.body;
  let link = await validateUserLink(userId, fields.email);
  if (link?.error) return res.status(400).json({ message: link.error });
  if (!link?.userId && fields.email) {
    const matchingUser = await User.findOne({ email: fields.email.toLowerCase(), isActive: { $ne: false } }).select("_id");
    if (matchingUser) {
      const alreadyLinked = await Employee.findOne({ userId: matchingUser._id });
      if (!alreadyLinked) link = { userId: matchingUser._id };
    }
  }
  const employee = await Employee.create({
    ...fields,
    designation: fields.designation || fields.role || "Member",
    ...(link?.userId && { userId: link.userId }),
  });
  await recordActivity(req, {
    category: "audit",
    action: "EMPLOYEE_CREATED",
    actorName: "Admin",
    description: `Created employee ${employee.name} (${employee.email})`,
    targetUser: employee.userId || null,
    targetUserName: employee.name,
    targetUserEmail: employee.email,
  });
  res.status(201).json({ employee });
}

// PATCH /api/employees/:id
export async function updateEmployee(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: "Employee not found" });
  const employee = await Employee.findById(req.params.id);
  if (!employee) return res.status(404).json({ message: "Employee not found" });

  const updates = { ...req.body };
  const previousUserId = employee.userId;
  const changesUserLink = Object.hasOwn(updates, "userId");
  const targetUserId = changesUserLink ? updates.userId : employee.userId;
  if (targetUserId && (changesUserLink || Object.hasOwn(updates, "email"))) {
    const link = await validateUserLink(targetUserId, updates.email || employee.email, employee._id);
    if (link?.error) return res.status(400).json({ message: link.error });
    if (changesUserLink) updates.userId = link?.userId || undefined;
  } else if (changesUserLink) {
    updates.userId = undefined;
  }
  if (updates.designation) updates.role = updates.designation;
  Object.assign(employee, updates);
  await employee.save();
  if (String(previousUserId || "") !== String(employee.userId || "")) {
    const assignedTeams = await Task.distinct("teamId", { assignedTo: employee._id });
    if (previousUserId) {
      await Team.updateMany(
        { _id: { $in: assignedTeams }, createdBy: { $ne: previousUserId } },
        { $pull: { members: previousUserId } }
      );
    }
    if (employee.userId) {
      await Team.updateMany(
        { _id: { $in: assignedTeams } },
        { $addToSet: { members: employee.userId } }
      );
    }
  }
  await recordActivity(req, {
    category: "audit",
    action: "EMPLOYEE_UPDATED",
    actorName: "Admin",
    description: `Updated employee ${employee.name} (${employee.email})`,
    targetUser: employee.userId || null,
    targetUserName: employee.name,
    targetUserEmail: employee.email,
  });
  res.json({ employee });
}

// DELETE /api/employees/:id
export async function deleteEmployee(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: "Employee not found" });
  const employee = await Employee.findById(req.params.id);
  if (!employee) return res.status(404).json({ message: "Employee not found" });

  const hasTasks = await Task.collection.findOne({
    $or: [{ assignedTo: employee._id }, { assignedTo: employee.name }],
  });
  if (hasTasks) {
    employee.status = "inactive";
    await employee.save();
    await recordActivity(req, {
      category: "audit",
      action: "EMPLOYEE_DELETED",
      actorName: "Admin",
      description: `Deactivated employee ${employee.name} (${employee.email})`,
      targetUser: employee.userId || null,
      targetUserName: employee.name,
      targetUserEmail: employee.email,
    });
    return res.json({ message: "Employee has task history and was deactivated instead", employee });
  }

  await employee.deleteOne();
  await recordActivity(req, {
    category: "audit",
    action: "EMPLOYEE_DELETED",
    actorName: "Admin",
    description: `Deleted employee ${employee.name} (${employee.email})`,
    targetUser: employee.userId || null,
    targetUserName: employee.name,
    targetUserEmail: employee.email,
  });
  res.json({ message: "Employee deleted" });
}
