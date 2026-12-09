import mongoose from "mongoose";

const activitySchema = new mongoose.Schema(
  {
    category: {
      type: String,
      enum: ["audit", "task"],
      default: "audit",
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    actorName: {
      type: String,
      required: true,
      trim: true,
    },
    actorEmail: {
      type: String,
      default: "",
      trim: true,
    },
    action: {
      type: String,
      required: true,
      enum: [
        "LOGIN",
        "LOGOUT",
        "REGISTER",
        "USER_CREATED",
        "USER_UPDATED",
        "USER_DELETED",
        "USER_ACTIVATED",
        "USER_DEACTIVATED",
        "EMPLOYEE_CREATED",
        "EMPLOYEE_UPDATED",
        "EMPLOYEE_DELETED",
        "TASK_CREATED",
        "TASK_UPDATED",
        "TASK_STATUS_UPDATED",
        "TASK_DELETED",
      ],
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    targetUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    targetUserName: {
      type: String,
      default: "",
    },
    targetUserEmail: {
      type: String,
      default: "",
    },
    device: {
      type: String,
      default: "",
    },
    location: {
      type: String,
      default: "",
    },
  },
  { timestamps: true }
);

export default mongoose.model("Activity", activitySchema);
