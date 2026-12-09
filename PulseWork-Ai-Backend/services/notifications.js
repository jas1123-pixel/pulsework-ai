import Notification from "../model/Notification.js";

export async function createNotification({ userId, taskId, type, message, io }) {
  if (!userId || !taskId) return Promise.resolve();
  const result = await Notification.updateOne(
    { userId, taskId, type },
    { $setOnInsert: { userId, taskId, type }, $set: { message } },
    { upsert: true }
  );
  const notification = await Notification.findOne({ userId, taskId, type });
  if (io && notification) {
    io.to(`user:${userId}`).emit("notification:created", notification);
  }
  return result;
}
